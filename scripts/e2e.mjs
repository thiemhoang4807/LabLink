import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { existsSync, createWriteStream } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';

// Only fictitious records in a fresh SQLite database. Existing dev services stay untouched.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runId = randomUUID();
const artifactDir = path.join(root, 'tmp', 'e2e', runId);
const dbPath = path.join(artifactDir, 'lablink.db');
const python = process.env.PYTHON_PATH || path.join(root, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const apiUrl = 'http://127.0.0.1:8001';
const remoteBaseUrl = (process.env.E2E_BASE_URL || '').trim().replace(/\/+$/, '');
const isRemote = Boolean(remoteBaseUrl);
const webUrl = isRemote ? remoteBaseUrl : 'http://127.0.0.1:5174';
const allowedOrigin = new URL(webUrl).origin;
const csrf = { 'X-Requested-With': 'LabLink', ...(isRemote ? { Origin: allowedOrigin } : {}) };
const password = 'E2E-Fictional-2026!';
const checks = [];
const pageErrors = [];
const externalRequests = [];
const children = [];
const contexts = [];
const cleanupErrors = [];
let browser;
let stopTask;
let failure;

function checked(message) {
  checks.push(message);
  console.log(`PASS ${message}`);
}

async function assertFreePort(port) {
  await new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', error => reject(new Error(error.code === 'EADDRINUSE'
      ? `Test port ${port} is occupied. Stop that test service or free the port; existing services will not be reused.`
      : `Cannot reserve test port ${port}: ${error.code || error.message}`)));
    server.listen({ host: '127.0.0.1', port, exclusive: true }, () => server.close(resolve));
  });
}

function launch(name, command, args, cwd, env) {
  const log = createWriteStream(path.join(artifactDir, `${name}.log`));
  const child = spawn(command, args, {
    cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32', windowsHide: true,
  });
  const entry = { name, child, log, error: null };
  children.push(entry);
  console.log(`Started ${name}: PID ${child.pid ?? 'unavailable'}`);
  log.write(`LabLink E2E ${name} PID ${child.pid ?? 'unavailable'}\n`);
  child.stdout.pipe(log, { end: false });
  child.stderr.pipe(log, { end: false });
  child.once('error', error => { entry.error = error; });
  child.once('close', () => log.end());
  return entry;
}

async function waitReady(entry, url) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (entry.error) throw entry.error;
    if (entry.child.exitCode !== null) throw new Error(`${entry.name} exited (${entry.child.exitCode}). See ${entry.name}.log.`);
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
      if (response.ok) return;
    } catch { /* The child is still starting. */ }
    await delay(250);
  }
  throw new Error(`${entry.name} did not become ready within 60 seconds. See ${entry.name}.log.`);
}

const execFileAsync = promisify(execFile);
async function stopChildren() {
  if (stopTask) return stopTask;
  stopTask = (async () => {
    const errors = [];
    for (const { name, child, log } of [...children].reverse()) {
      const alive = () => child.pid && child.exitCode === null && child.signalCode === null;
      try {
        if (!alive()) continue;
        console.log(`Stopping ${name}: PID ${child.pid}`);
        if (process.platform === 'win32') {
          // Own subprocess tree only; ask for termination before forcing remaining children.
          await execFileAsync('taskkill', ['/PID', String(child.pid), '/T'], { windowsHide: true, timeout: 5000 }).catch(() => {});
          if (alive()) {
            await delay(250);
            try {
              await execFileAsync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, timeout: 5000 });
            } catch (error) {
              if (alive()) {
                errors.push(new Error(`Cannot stop ${name} process tree PID ${child.pid}: ${(error.stderr || error.message).trim()}`));
                // Try the direct child too; preserve the tree-cleanup error for operator action.
                try { child.kill('SIGTERM'); } catch { /* The error above identifies the owned PID. */ }
              }
            }
          }
        } else {
          try { process.kill(-child.pid, 'SIGTERM'); } catch (error) {
            if (error.code !== 'ESRCH') errors.push(error);
          }
          const deadline = Date.now() + 2000;
          while (alive() && Date.now() < deadline) await delay(50);
          if (alive()) {
            try { process.kill(-child.pid, 'SIGKILL'); } catch (error) {
              if (error.code !== 'ESRCH') errors.push(error);
            }
          }
        }
        const deadline = Date.now() + 1500;
        while (alive() && Date.now() < deadline) await delay(50);
        if (alive()) errors.push(new Error(`${name} PID ${child.pid} is still running after cleanup; terminate this test-owned process tree before retrying.`));
      } finally {
        // Failed OS cleanup must produce a failed report, never an indefinitely hanging runner.
        child.stdout?.unpipe(log);
        child.stderr?.unpipe(log);
        child.stdout?.destroy();
        child.stderr?.destroy();
        log.end();
        child.unref();
      }
    }
    if (errors.length) throw new AggregateError(errors, errors.map(error => error.message).join('\n'));
  })();
  return stopTask;
}

async function cleanup() {
  await Promise.allSettled(contexts.map(context => context.close()));
  await browser?.close().catch(() => {});
  await stopChildren();
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => { void cleanup().catch(error => console.error(error.message)).finally(() => process.exit(signal === 'SIGINT' ? 130 : 143)); });
}

function pdfFixture() {
  const content = 'BT /F1 12 Tf 50 740 Td (Fictitious candidate CV: ReactJS Python NLP and RAG research.) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const [index, object] of objects.entries()) {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xref = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'ascii');
}

async function api(context, method, endpoint, data) {
  const response = await context.request.fetch(`${webUrl}/api${endpoint}`, { method, data, headers: csrf });
  assert.ok(response.ok(), `${method} ${endpoint}: ${response.status()} ${await response.text()}`);
  return response.json();
}

async function newContext() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1040 }, locale: 'vi-VN', reducedMotion: 'reduce' });
  contexts.push(context);
  // No fonts, trackers, LLMs, crawlers or other external services are used by this suite.
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    const allowed = isRemote
      ? url.origin === allowedOrigin
      : (url.hostname === '127.0.0.1' && ['5174', '8001'].includes(url.port));
    if (allowed) return route.continue();
    externalRequests.push(url.origin);
    return route.abort();
  });
  context.on('page', page => {
    page.setDefaultTimeout(isRemote ? 30_000 : 15_000);
    page.on('pageerror', error => pageErrors.push(error.message));
  });
  return context;
}

const nameLabel = /^Họ và tên/;
const saveProfile = 'Lưu thay đổi hồ sơ';

// Skills and interests are chip editors: open the inline input, type comma-separated values, confirm with Enter.
async function addChips(page, trigger, placeholder, values) {
  await page.getByRole('button', { name: trigger, exact: true }).click();
  const input = page.getByPlaceholder(placeholder, { exact: true });
  await input.fill(values);
  await input.press('Enter');
  await input.waitFor({ state: 'detached' });
}

async function chips(page, className) {
  return page.locator(`.${className} > span`).allInnerTexts();
}

async function expectMutation(page, suffix, method, action) {
  const pending = page.waitForResponse(response => response.url().endsWith(suffix) && response.request().method() === method);
  await action();
  const response = await pending;
  assert.ok(response.ok(), `${method} ${suffix}: ${response.status()} ${await response.text()}`);
  return response.json();
}

try {
  await mkdir(artifactDir, { recursive: true });
  console.log(`LabLink E2E artifacts: ${artifactDir}`);
  if (isRemote) {
    const healthRes = await fetch(`${webUrl}/api/health`, { signal: AbortSignal.timeout(15_000) });
    assert.equal(healthRes.status, 200, `Remote health failed: ${healthRes.status}`);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    checked(`Remote target ${webUrl} healthy (database: ${health.database})`);
  } else {
    assert.ok(existsSync(python), `Python virtual environment missing: ${python}. Follow README setup first.`);
    assert.ok(existsSync(vite), 'Vite is missing. Run npm ci first.');
    await Promise.all([assertFreePort(8001), assertFreePort(5174)]);
    const apiServer = launch('api', python, ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '8001'], path.join(root, 'apps', 'api'), {
      APP_ENV: 'development', SEED_DEMO: 'false', COOKIE_SECURE: 'false',
      DATABASE_URL: `sqlite:///${dbPath.replaceAll('\\', '/')}`,
      STORAGE_DIR: path.join(artifactDir, 'uploads'), FRONTEND_ORIGINS: webUrl,
      AI_MODE: 'local', OPENAI_API_KEY: '', PYTHONUNBUFFERED: '1',
    });
    await waitReady(apiServer, `${apiUrl}/api/health`);
    const webServer = launch('web', process.execPath, [vite, '--host', '127.0.0.1', '--port', '5174', '--strictPort'], path.join(root, 'apps', 'web'), { API_PROXY_TARGET: apiUrl });
    await waitReady(webServer, webUrl);
    checked('Isolated API and Vite started; existing ports 8000/5173 untouched');
  }

  const channel = process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium');
  browser = await chromium.launch({ headless: true, ...(channel === 'chromium' ? {} : { channel }) });
  const lecturerContext = await newContext();
  const studentContext = await newContext();
  const shortId = runId.slice(0, 8);
  const studentName = 'E2E Student Researcher';
  const labName = `E2E Language Research ${shortId}`;
  await api(lecturerContext, 'POST', '/auth/register', { name: 'E2E Lecturer', email: `lecturer-${shortId}@example.test`, password, role: 'lecturer' });
  const lab = await api(lecturerContext, 'POST', '/labs', {
    name: labName, summary: 'Fictitious NLP lab for automated end-to-end verification.',
    description: 'Research natural language processing and retrieval augmented generation using Python and ReactJS.',
    topics: ['NLP', 'AI'], skills: ['Python', 'ReactJS'], min_gpa: 8.0, capacity: 2, location: 'Fictitious test room',
  });
  const paper = await api(lecturerContext, 'POST', `/labs/${lab.id}/publications`, {
    title: 'Fictitious RAG evaluation paper', abstract: 'NLP and Python evaluation of retrieval augmented generation.', year: 2026,
  });
  assert.ok(paper.topics.includes('NLP'), 'Manual research publications should be automatically classified.');
  const lowScoreLab = await api(lecturerContext, 'POST', '/labs', {
    name: `E2E One Percent Match ${shortId}`, summary: 'Synthetic score boundary fixture.',
    topics: ['Robotics'], skills: ['Python', ...Array.from({ length: 29 }, (_, index) => `CustomSkill${index}`)],
    min_gpa: 10, capacity: 2,
  });
  const registration = await api(studentContext, 'POST', '/auth/register', {
    name: 'E2E Student', email: `student-${shortId}@example.test`, password, role: 'student',
  });
  checked('Separate fictitious lecturer/student accounts and classified lab research created');

  await studentContext.addInitScript(({ id, origin }) => {
    if (location.origin === origin) localStorage.setItem(`lablink-saved-${id}`, 'null');
  }, { id: registration.user.id, origin: webUrl });
  const studentPage = await studentContext.newPage();
  const initialProfile = studentPage.waitForResponse(response => response.url().endsWith('/api/profile') && response.request().method() === 'GET');
  await studentPage.goto(`${webUrl}/profile`);
  assert.equal((await initialProfile).status(), 200);
  await studentPage.getByLabel(nameLabel).waitFor();
  await studentPage.waitForFunction(() => document.querySelector('.profile-right-column input')?.value === 'E2E Student');
  await studentPage.getByLabel(nameLabel).fill(studentName);
  await studentPage.getByLabel('Trường / Đơn vị đào tạo').fill('Fictitious Test University');
  await studentPage.getByLabel('Ngành học & Chương trình').fill('Computer Science');
  await studentPage.getByRole('combobox', { name: /^Năm học/ }).selectOption('3');
  await studentPage.getByLabel(/GPA/i).fill('8.5');
  await studentPage.getByLabel('Giới thiệu bản thân', { exact: true }).fill('Fictitious student interested in reproducible NLP research.');
  await addChips(studentPage, 'Thêm kỹ năng', 'Nhập kỹ năng...', 'Python, ReactJS, SQL');
  await addChips(studentPage, 'Thêm chủ đề', 'Nhập chủ đề...', 'NLP, AI');
  assert.deepEqual(await chips(studentPage, 'profile-skill-chip'), ['Python', 'ReactJS', 'SQL']);
  assert.deepEqual(await chips(studentPage, 'profile-interest-chip'), ['NLP', 'AI']);
  await studentPage.locator('.profile-save-bar.is-dirty').getByText('Có thay đổi chưa lưu.', { exact: true }).waitFor();
  const saved = await expectMutation(studentPage, '/api/profile', 'PATCH', () => studentPage.getByRole('button', { name: saveProfile, exact: true }).click());
  assert.equal(saved.name, studentName);
  assert.equal(saved.gpa, 8.5);
  assert.deepEqual(saved.skills, ['Python', 'ReactJS', 'SQL']);
  assert.deepEqual(saved.interests, ['NLP', 'AI']);
  assert.equal(saved.consent_ai, false);
  await studentPage.getByRole('status').filter({ hasText: 'Đã lưu hồ sơ' }).waitFor();
  await studentPage.locator('.profile-save-bar:not(.is-dirty)').getByText('Hồ sơ đã đồng bộ.', { exact: true }).waitFor();
  checked('Student profile saved through UI with dirty-state sticky bar, GPA, skills and local-only consent');

  const pdfPath = path.join(artifactDir, 'fictitious-cv.pdf');
  await writeFile(pdfPath, pdfFixture());
  const draftSkills = ['Python', 'ReactJS', 'DraftTag'];
  await studentPage.getByLabel(/GPA/i).fill('9.0');
  await studentPage.getByRole('button', { name: 'Xóa SQL', exact: true }).click();
  await addChips(studentPage, 'Thêm kỹ năng', 'Nhập kỹ năng...', 'DraftTag');
  assert.deepEqual(await chips(studentPage, 'profile-skill-chip'), draftSkills);
  const firstDocument = await expectMutation(studentPage, '/api/documents', 'POST', () => studentPage.locator('input[type="file"]').setInputFiles(pdfPath));
  assert.equal(firstDocument.kind, 'cv');
  const firstDocumentRow = studentPage.locator('.saved-doc-item').filter({ hasText: 'fictitious-cv.pdf' });
  await firstDocumentRow.waitFor();
  assert.equal(await studentPage.getByLabel(/GPA/i).inputValue(), '9.0');
  assert.deepEqual(await chips(studentPage, 'profile-skill-chip'), draftSkills);
  await expectMutation(studentPage, `/api/documents/${firstDocument.id}`, 'DELETE', () => firstDocumentRow.getByRole('button', { name: 'Xóa tài liệu', exact: true }).click());
  await firstDocumentRow.waitFor({ state: 'detached' });
  assert.equal(await studentPage.getByLabel(/GPA/i).inputValue(), '9.0');
  assert.deepEqual(await chips(studentPage, 'profile-skill-chip'), draftSkills);
  const document = await expectMutation(studentPage, '/api/documents', 'POST', () => studentPage.locator('input[type="file"]').setInputFiles(pdfPath));
  assert.equal(document.kind, 'cv');
  await studentPage.locator('.saved-doc-item').filter({ hasText: 'fictitious-cv.pdf' }).waitFor();
  await studentPage.getByLabel(/GPA/i).fill('8.5');
  await studentPage.getByRole('button', { name: 'Xóa DraftTag', exact: true }).click();
  await addChips(studentPage, 'Thêm kỹ năng', 'Nhập kỹ năng...', 'SQL');
  const restored = await expectMutation(studentPage, '/api/profile', 'PATCH', () => studentPage.getByRole('button', { name: saveProfile, exact: true }).click());
  assert.deepEqual(restored.skills, ['Python', 'ReactJS', 'SQL']);
  assert.equal(restored.gpa, 8.5);
  await studentPage.screenshot({ path: path.join(artifactDir, 'student-profile.png'), fullPage: true });
  checked('PDF upload and deletion preserve unsaved profile drafts; draft can be saved afterward');

  await studentPage.locator('nav a[href="/explore"]').click();
  await studentPage.locator('.card-title').filter({ hasText: labName }).waitFor();
  const labCardCount = await studentPage.locator('.explore-grid .lab-card').count();
  if (isRemote) {
    assert.ok(labCardCount >= 2, `Expected at least 2 labs on remote, got ${labCardCount}`);
  } else {
    assert.equal(labCardCount, 2);
  }
  const lowScoreCard = studentPage.locator('.explore-grid .lab-card').filter({ hasText: lowScoreLab.name });
  await lowScoreCard.getByText('1% phù hợp', { exact: true }).waitFor();
  assert.deepEqual(pageErrors, [], 'Corrupted saved favorites must not crash lab cards.');
  checked('Corrupted favorites JSON recovers safely and explorer renders');
  await studentPage.locator('.catalogue-note-details summary').click();
  await studentPage.locator('.catalogue-note-details[open]').waitFor();
  await studentPage.locator('.explore-page h1').click();
  await studentPage.keyboard.press('/');
  const topSearch = studentPage.locator('.top-search input');
  assert.equal(await topSearch.evaluate(el => document.activeElement === el), true, 'Pressing / should focus topbar search');
  await topSearch.fill('NLP');
  await studentPage.locator('.active-filters-bar').getByRole('button', { name: 'Đặt lại', exact: true }).waitFor();
  await topSearch.press('Escape');
  assert.equal(await topSearch.inputValue(), '', 'First Escape should clear topbar search');
  await topSearch.press('Escape');
  assert.equal(await topSearch.evaluate(el => document.activeElement === el), false, 'Second Escape should blur empty topbar search');
  checked('Explore catalogue notice, / quick-search shortcut, Escape clear/blur, and active filter bar work');
  await studentPage.locator('.card-title').filter({ hasText: labName }).click();
  const labDialog = studentPage.getByRole('dialog', { name: labName, exact: true });
  await labDialog.getByText('Fictitious RAG evaluation paper', { exact: true }).waitFor();
  await labDialog.getByRole('button', { name: 'Ứng tuyển vào lab', exact: true }).click();
  await labDialog.getByLabel('Lời giới thiệu với giảng viên', { exact: true }).fill('Em mong muốn nghiên cứu NLP, xây dựng hệ thống RAG và đánh giá khả năng truy xuất có kiểm chứng.');
  const application = await expectMutation(studentPage, '/api/applications', 'POST', () => labDialog.getByRole('button', { name: 'Gửi hồ sơ', exact: true }).click());
  assert.equal(application.status, 'submitted');
  assert.equal(application.documents[0].id, document.id);
  await studentPage.getByRole('status').filter({ hasText: 'Đã gửi hồ sơ' }).waitFor();
  await labDialog.getByRole('button', { name: 'Đóng', exact: true }).click();
  checked('Lab details and research rendered; student applied with CV snapshot through UI');

  await studentPage.locator('nav a[href="/assistant"]').click();
  const ragQuery = isRemote ? `Tìm lab ${shortId} nghiên cứu NLP với kỹ năng Python` : 'Tìm lab nghiên cứu NLP với kỹ năng Python';
  await studentPage.getByRole('textbox', { name: 'Nhập câu hỏi cho trợ lý nghiên cứu' }).fill(ragQuery);
  const reply = await expectMutation(studentPage, '/api/ai/chat', 'POST', () => studentPage.getByRole('button', { name: 'Gửi câu hỏi', exact: true }).click());
  assert.equal(reply.mode, 'local');
  assert.ok(reply.sources.some(source => source.type === 'lab' && source.entity_id === lab.id));
  await studentPage.locator(`.chat-sources a[href="/explore?lab=${lab.id}"]`).waitFor();
  await studentPage.locator('.filter-chip').first().waitFor();
  await studentPage.getByRole('button', { name: 'Sao chép', exact: true }).click();
  await studentPage.getByRole('button', { name: 'Đã sao chép', exact: true }).waitFor();
  await studentPage.screenshot({ path: path.join(artifactDir, 'student-rag.png'), fullPage: true });
  checked('Local RAG returns grounded sources, structured filters, and working copy feedback');

  const lecturerPage = await lecturerContext.newPage();
  await lecturerPage.goto(`${webUrl}/`);
  await lecturerPage.locator('.profile-widget-head').getByText('Tiến độ tuyển chọn', { exact: true }).waitFor();
  assert.equal(await lecturerPage.getByText('Hoàn thiện hồ sơ').count(), 0, 'Lecturer dashboard must not show student profile checklist');
  await lecturerPage.locator('.activity-panel tbody tr').filter({ hasText: studentName }).getByRole('link', { name: 'Chi tiết', exact: true }).click();
  const deepLinkedDialog = lecturerPage.getByRole('dialog', { name: studentName, exact: true });
  await deepLinkedDialog.waitFor();
  await deepLinkedDialog.getByRole('button', { name: 'Đóng', exact: true }).click();
  checked('Lecturer dashboard shows pipeline progress widget and deep-links directly to candidate modal');

  const interviewStageBtn = lecturerPage.locator('.app-pipeline-bar button').filter({ hasText: 'Phỏng vấn' });
  await interviewStageBtn.click();
  assert.equal(await interviewStageBtn.getAttribute('aria-pressed'), 'true');
  assert.equal(await lecturerPage.locator('.app-kanban-box').filter({ hasText: studentName }).count(), 0);
  await interviewStageBtn.click();
  assert.equal(await interviewStageBtn.getAttribute('aria-pressed'), 'false');
  const candidate = lecturerPage.locator('.app-kanban-box').filter({ hasText: studentName });
  await candidate.waitFor();
  checked('Applications pipeline bar filters Kanban cards interactively');
  await lecturerPage.screenshot({ path: path.join(artifactDir, 'lecturer-kanban.png'), fullPage: true });
  await candidate.getByRole('button', { name: 'Chi tiết', exact: true }).click();
  const candidateDialog = lecturerPage.getByRole('dialog', { name: studentName, exact: true });
  await candidateDialog.locator(`a[href="/api/documents/${document.id}/download"]`).waitFor();
  const download = await lecturerContext.request.get(`${webUrl}/api/documents/${document.id}/download`);
  assert.equal(download.status(), 200);
  assert.ok((await download.body()).subarray(0, 5).equals(Buffer.from('%PDF-')));
  for (const [status, label] of [['reviewing', 'Đang duyệt CV'], ['interview', 'Phỏng vấn'], ['accepted', 'Đã chấp nhận']]) {
    await candidateDialog.getByLabel('Ghi chú cho bước xử lý', { exact: true }).fill(`E2E: verified ${status}`);
    const changed = await expectMutation(lecturerPage, `/api/applications/${application.id}/status`, 'PATCH', () => candidateDialog.getByRole('button', { name: `Chuyển: ${label}`, exact: true }).click());
    assert.equal(changed.status, status);
    await candidateDialog.locator('.application-detail-top .status').filter({ hasText: label }).waitFor();
  }
  checked('Lecturer Kanban opens candidate/CV and advances reviewing → interview → accepted with notes');
  await candidateDialog.getByRole('button', { name: 'Đóng', exact: true }).click();

  await studentPage.goto(`${webUrl}/applications`);
  await studentPage.getByRole('button', { name: 'Danh sách chi tiết', exact: true }).click();
  await studentPage.locator('.application-card .status-accepted').waitFor();
  await studentPage.locator('.application-card').getByRole('button', { name: 'Xem hồ sơ', exact: true }).click();
  const resultDialog = studentPage.getByRole('dialog', { name: labName, exact: true });
  await resultDialog.getByText('E2E: verified accepted', { exact: true }).waitFor();
  assert.equal(await resultDialog.locator('.timeline > div').count(), 4);
  assert.equal(await resultDialog.getByRole('button', { name: 'Rút hồ sơ ứng tuyển', exact: true }).count(), 0);
  await studentPage.screenshot({ path: path.join(artifactDir, 'student-accepted-history.png'), fullPage: true });
  await resultDialog.getByRole('button', { name: 'Đóng', exact: true }).click();
  checked('Student sees acceptance and full audit history; completed application cannot be withdrawn');

  if (isRemote) {
    await api(lecturerContext, 'PATCH', `/labs/${lab.id}`, { is_open: false });
    await api(lecturerContext, 'PATCH', `/labs/${lowScoreLab.id}`, { is_open: false });
  }
  await lecturerPage.setViewportSize({ width: 390, height: 620 });
  await lecturerPage.locator('.header-logout').click();
  await lecturerPage.getByRole('heading', { name: 'Chào bạn trở lại.', exact: true }).waitFor();
  assert.equal((await lecturerContext.request.get(`${webUrl}/api/auth/me`)).status(), 401);
  checked('Lecturer can sign out from the always-visible mobile header and revoke the server session');

  await lecturerPage.setViewportSize({ width: 1440, height: 900 });
  await lecturerPage.goto(`${webUrl}/`);
  await lecturerPage.locator('.landing-ledger-grid').waitFor();
  await lecturerPage.locator('.landing-weight-bar').waitFor();
  await lecturerPage.locator('.landing-carousel').waitFor();
  await lecturerPage.locator('.landing-carousel-bar-btn').nth(1).click();
  assert.equal(await lecturerPage.locator('.landing-carousel-bar-btn').nth(1).getAttribute('aria-current'), 'true');
  assert.equal(await lecturerPage.locator('.landing-carousel-slide').nth(1).evaluate(el => el.classList.contains('is-active')), true);
  checked('Landing workflow ledger renders and interactive carousel switches slides');

  // Invalidate the browser session, then exercise the live shell's 401 handling.
  if (isRemote) {
    await studentContext.clearCookies();
  } else {
    await execFileAsync(python, ['-c', "import sqlite3,sys; db=sqlite3.connect(sys.argv[1]); db.execute(\"UPDATE sessions SET expires_at='2000-01-01 00:00:00.000000' WHERE user_id=?\", (int(sys.argv[2]),)); db.commit(); db.close()", dbPath, String(registration.user.id)], { windowsHide: true });
  }
  await studentPage.locator('nav a[href="/profile"]').click();
  await studentPage.getByLabel(nameLabel).waitFor();
  const expired = studentPage.waitForResponse(response => response.url().endsWith('/api/profile') && response.request().method() === 'PATCH');
  await studentPage.getByRole('button', { name: saveProfile, exact: true }).click();
  assert.equal((await expired).status(), 401);
  await studentPage.getByRole('heading', { name: 'Chào bạn trở lại.', exact: true }).waitFor();
  assert.equal(await studentPage.locator('.app-shell').count(), 0);
  await studentPage.screenshot({ path: path.join(artifactDir, 'expired-session-login.png'), fullPage: true });
  checked('Expired server session returns the current UI to sign-in and clears private shell');
  await studentPage.getByLabel('Email', { exact: true }).fill(`student-${shortId}@example.test`);
  await studentPage.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await studentPage.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await studentPage.locator('.app-shell').waitFor();
  await studentPage.locator('.header-logout').click();
  await studentPage.getByRole('heading', { name: 'Chào bạn trở lại.', exact: true }).waitFor();
  assert.equal((await studentContext.request.get(`${webUrl}/api/auth/me`)).status(), 401);
  checked('Student can sign out from the shared header and revoke the server session');
  assert.deepEqual(pageErrors, [], 'Browser must have no uncaught JavaScript errors.');
  assert.deepEqual(externalRequests, [], 'The workflow must make no external network requests.');
  checked('No uncaught browser errors or external network calls');
} catch (error) {
  failure = error;
  console.error(error.stack || error.message || String(error));
  if (existsSync(artifactDir)) {
    for (const [index, context] of contexts.entries()) {
      for (const [pageIndex, page] of context.pages().entries()) {
        await page.screenshot({ path: path.join(artifactDir, `failure-${index}-${pageIndex}.png`), fullPage: true }).catch(() => {});
      }
    }
  }
} finally {
  try {
    await cleanup();
  } catch (error) {
    cleanupErrors.push(error.message);
    failure ||= error;
    console.error(`Cleanup failed: ${error.message}`);
  }
  if (existsSync(artifactDir)) {
    await writeFile(path.join(artifactDir, 'report.json'), JSON.stringify({ passed: !failure, checks, pageErrors, externalRequests, cleanupErrors, processes: children.map(({ name, child }) => ({ name, pid: child.pid, exitCode: child.exitCode, signalCode: child.signalCode })), error: failure?.message }, null, 2));
    console.log(`Artifacts retained: ${artifactDir}`);
  }
  process.exitCode = failure ? 1 : 0;
}
