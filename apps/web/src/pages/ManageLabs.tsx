import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Pencil,
  FlaskConical,
  ArrowUpRight,
  BookOpen,
  Globe,
  Sparkles,
  LoaderCircle,
  Check,
  Link2,
  Save,
  MapPin,
  FileText,
} from "lucide-react";
import { useApp } from "../App";
import { api, json, errorMessage } from "../api";
import type { Lab, ImportPreview } from "../types";
import { Modal, Tags, Notice, Empty } from "../components/ui";

const emptyForm = {
  name: "",
  summary: "",
  description: "",
  topics: "",
  skills: "",
  min_gpa: "8.0",
  capacity: "5",
  location: "Phòng E5.2, Tòa nhà E · UIT",
  website: "",
  is_open: true,
};

const tags = (s: string) => [
  ...new Set(
    s
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
  ),
];

export function ManageLabs() {
  const { user, labs, applications, refresh, notify } = useApp();
  const owned = labs.filter((l) => l.owner_id === user.id);
  const [editing, setEditing] = useState<Lab | null | undefined>(undefined),
    [form, setForm] = useState(emptyForm),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [research, setResearch] = useState<Lab | null>(null),
    [researchTab, setResearchTab] = useState("manual"),
    [importUrl, setImportUrl] = useState(""),
    [preview, setPreview] = useState<ImportPreview | null>(null),
    [savedImports, setSavedImports] = useState<number[]>([]);

  useEffect(() => {
    if (editing === undefined) return;
    setError("");
    setForm(
      editing
        ? {
            name: editing.name,
            summary: editing.summary,
            description: editing.description,
            topics: editing.topics.join(", "),
            skills: editing.skills.join(", "),
            min_gpa: String(editing.min_gpa),
            capacity: String(editing.capacity),
            location: editing.location,
            website: editing.website || "",
            is_open: editing.is_open,
          }
        : emptyForm,
    );
  }, [editing]);

  const field = (key: keyof typeof form, value: string | boolean) =>
    setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await api(
        editing ? `/labs/${editing.id}` : "/labs",
        json(editing ? "PATCH" : "POST", {
          ...form,
          topics: tags(form.topics),
          skills: tags(form.skills),
          min_gpa: Number(form.min_gpa),
          capacity: Number(form.capacity),
        }),
      );
      await refresh();
      setEditing(undefined);
      notify(editing ? "Đã cập nhật phòng lab." : "Đã tạo phòng lab mới.");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const classify = async () => {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ topics: string[]; keywords: string[] }>(
        "/ai/classify",
        json("POST", {
          text: `${form.name} ${form.summary} ${form.description}`,
        }),
      );
      field("topics", data.topics.join(", "));
      notify("Đã gợi ý chủ đề. Hãy kiểm tra và chỉnh sửa trước khi lưu.");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const openResearch = (lab: Lab) => {
    setResearch(lab);
    setError("");
    setPreview(null);
    setImportUrl("");
    setSavedImports([]);
    setResearchTab("manual");
  };

  const addPublication = async (
    values: Record<string, FormDataEntryValue>,
    formElement: HTMLFormElement,
  ) => {
    if (!research) return;
    setBusy(true);
    setError("");
    try {
      await api(
        `/labs/${research.id}/publications`,
        json("POST", {
          title: values.title,
          abstract: values.abstract,
          url: values.url,
          year: values.year ? Number(values.year) : null,
        }),
      );
      await refresh();
      formElement.reset();
      notify("Đã thêm công trình nghiên cứu.");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const crawl = async () => {
    if (!research) return;
    setBusy(true);
    setError("");
    setPreview(null);
    setSavedImports([]);
    try {
      setPreview(
        await api<ImportPreview>(
          "/ai/import",
          json("POST", { lab_id: research.id, url: importUrl }),
        ),
      );
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const confirmImport = async (index: number) => {
    if (!research || !preview) return;
    const p = preview.publications[index];
    setBusy(true);
    setError("");
    try {
      await api(
        "/ai/import/confirm",
        json("POST", {
          lab_id: research.id,
          source_url: preview.source_url,
          title: p.title,
          abstract: p.abstract || preview.summary || "",
          year: p.year || null,
        }),
      );
      setSavedImports((v) => [...v, index]);
      await refresh();
      notify("Đã xác nhận và lưu công trình từ nguồn tham chiếu.");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page manage-page">
      <div className="page-heading">
        <div>
          <h1>Phòng lab của tôi</h1>
          <p>
            Quản lý thông tin nhóm nghiên cứu, tiêu chuẩn tuyển chọn và danh mục
            công bố khoa học.
          </p>
        </div>
        <button
          type="button"
          className="button primary"
          onClick={() => setEditing(null)}
        >
          <Plus size={16} aria-hidden="true" />
          Tạo phòng lab mới
        </button>
      </div>

      {owned.length ? (
        <div className="manage-grid">
          {owned.map((l) => (
            <article key={l.id} className="panel manage-card">
              <div className="manage-card-top">
                <div className="manage-lab-icon" aria-hidden="true">
                  <FlaskConical size={18} aria-hidden="true" />
                </div>
                <span
                  className={`manage-status-pill ${l.is_open ? "is-open" : "is-closed"}`}
                >
                  <i aria-hidden="true" />
                  {l.is_open ? "Đang mở tuyển" : "Tạm ngừng tuyển"}
                </span>
              </div>

              <div className="manage-card-body">
                <h2>{l.name}</h2>
                <p className="manage-card-summary">{l.summary}</p>
              </div>

              {l.topics.length > 0 && (
                <div className="manage-card-topics">
                  <Tags values={l.topics} variant="topic" />
                </div>
              )}

              <div className="manage-lab-meta">
                <span>
                  <MapPin size={14} aria-hidden="true" />
                  {l.location || "UIT · TP. Thủ Đức"}
                </span>
                <span className="tabular-num">
                  <FileText size={14} aria-hidden="true" />
                  {applications.filter((a) => a.lab_id === l.id).length} hồ sơ ứng tuyển
                </span>
              </div>

              <div className="manage-numbers">
                <div className="manage-metric">
                  <strong className="tabular-num">{l.capacity}</strong>
                  <span>Vị trí tuyển</span>
                </div>
                <div className="manage-metric">
                  <strong className="tabular-num">{l.min_gpa.toFixed(2)}</strong>
                  <span>GPA tối thiểu</span>
                </div>
                <div className="manage-metric">
                  <strong className="tabular-num">{l.publication_count}</strong>
                  <span>Công bố KH</span>
                </div>
              </div>

              <div className="manage-actions">
                <div className="manage-actions-primary">
                  <button
                    type="button"
                    className="button secondary small"
                    onClick={() => setEditing(l)}
                  >
                    <Pencil size={14} aria-hidden="true" />
                    Chỉnh sửa
                  </button>
                  <button
                    type="button"
                    className="button manage-btn-carbon small"
                    onClick={() => openResearch(l)}
                  >
                    <BookOpen size={14} aria-hidden="true" />
                    Thêm công bố
                  </button>
                </div>
                <Link
                  className="icon-button manage-view-link"
                  to={`/explore?lab=${l.id}`}
                  aria-label={`Xem ${l.name}`}
                  title="Xem dưới góc nhìn sinh viên"
                >
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          title="Chưa có phòng lab nào"
          text="Thêm thông tin nhóm nghiên cứu, kỹ năng mong đợi và công trình để sinh viên tìm thấy bạn."
          action={
            <button
              type="button"
              className="button primary"
              onClick={() => setEditing(null)}
            >
              <Plus size={16} aria-hidden="true" />
              Tạo phòng lab
            </button>
          }
        />
      )}

      {editing !== undefined && (
        <Modal
          title={editing ? "Chỉnh sửa phòng lab" : "Tạo phòng lab mới"}
          subtitle="Thông tin này hiển thị công khai trên hệ thống LabLink."
          wide
          onClose={() => setEditing(undefined)}
        >
          <form
            className="manage-modal-form"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <label>
              <span>Tên phòng lab *</span>
              <input
                required
                minLength={3}
                maxLength={160}
                value={form.name}
                onChange={(e) => field("name", e.target.value)}
                placeholder="Human-Centered AI & NLP Lab"
              />
            </label>

            <label>
              <span>Giới thiệu ngắn *</span>
              <textarea
                required
                maxLength={500}
                rows={2}
                value={form.summary}
                onChange={(e) => field("summary", e.target.value)}
                placeholder="Tóm tắt ngắn gọn định hướng nghiên cứu chính của phòng lab."
              />
            </label>

            <label>
              <span>Mô tả chi tiết & đề tài trọng điểm</span>
              <textarea
                rows={4}
                maxLength={12000}
                value={form.description}
                onChange={(e) => field("description", e.target.value)}
                placeholder="Các hướng nghiên cứu, quyền lợi sinh viên và thiết bị hỗ trợ…"
              />
            </label>

            <div className="manage-field-group">
              <div className="manage-label-action">
                <span>Chủ đề nghiên cứu (phân cách bằng dấu phẩy)</span>
                <button
                  type="button"
                  className="text-button"
                  disabled={busy || !form.summary}
                  onClick={() => void classify()}
                >
                  <Sparkles size={13} aria-hidden="true" />
                  Gợi ý tự động bằng AI
                </button>
              </div>
              <input
                aria-label="Chủ đề nghiên cứu"
                value={form.topics}
                onChange={(e) => field("topics", e.target.value)}
                placeholder="Trí tuệ nhân tạo, LLM Alignment, NLP tiếng Việt"
              />
            </div>

            <label>
              <span>Kỹ năng tìm kiếm ở ứng viên</span>
              <input
                value={form.skills}
                onChange={(e) => field("skills", e.target.value)}
                placeholder="Python, PyTorch, Transformers"
              />
            </label>

            <div className="manage-form-grid">
              <label>
                <span>GPA tối thiểu (Thang 10)</span>
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  required
                  value={form.min_gpa}
                  onChange={(e) => field("min_gpa", e.target.value)}
                  className="tabular-num"
                />
              </label>
              <label>
                <span>Số vị trí tuyển</span>
                <input
                  type="number"
                  min="1"
                  max="100"
                  required
                  value={form.capacity}
                  onChange={(e) => field("capacity", e.target.value)}
                  className="tabular-num"
                />
              </label>
              <label>
                <span>Địa điểm làm việc tại UIT</span>
                <input
                  maxLength={200}
                  value={form.location}
                  onChange={(e) => field("location", e.target.value)}
                />
              </label>
              <label>
                <span>Website / Chuyên trang</span>
                <input
                  type="url"
                  spellCheck={false}
                  maxLength={500}
                  value={form.website}
                  onChange={(e) => field("website", e.target.value)}
                  placeholder="https://…"
                />
              </label>
            </div>

            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.is_open}
                onChange={(e) => field("is_open", e.target.checked)}
              />
              <span>Đang mở nhận hồ sơ ứng tuyển học kỳ này</span>
            </label>

            {error && <Notice error>{error}</Notice>}

            <div className="form-actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => setEditing(undefined)}
              >
                Hủy bỏ
              </button>
              <button type="submit" disabled={busy} className="button primary">
                {busy ? (
                  <LoaderCircle size={15} className="spin" aria-hidden="true" />
                ) : (
                  <Save size={15} aria-hidden="true" />
                )}
                Lưu thay đổi phòng lab
              </button>
            </div>
          </form>
        </Modal>
      )}

      {research && (
        <Modal
          title="Bổ sung công trình nghiên cứu"
          subtitle={research.name}
          wide
          onClose={() => setResearch(null)}
        >
          <div className="manage-modal-form">
            <div className="segmented" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={researchTab === "manual"}
                className={researchTab === "manual" ? "active" : ""}
                onClick={() => {
                  setResearchTab("manual");
                  setError("");
                }}
              >
                <Pencil size={14} aria-hidden="true" />
                Nhập thủ công
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={researchTab === "import"}
                className={researchTab === "import" ? "active" : ""}
                onClick={() => {
                  setResearchTab("import");
                  setError("");
                }}
              >
                <Globe size={14} aria-hidden="true" />
                Đồng bộ từ website UIT
              </button>
            </div>

            {researchTab === "manual" ? (
              <form
                className="manage-modal-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const el = e.currentTarget;
                  void addPublication(Object.fromEntries(new FormData(el)), el);
                }}
              >
                <label>
                  <span>Tên bài báo / công trình khoa học *</span>
                  <input name="title" required minLength={3} maxLength={500} />
                </label>
                <label>
                  <span>Tóm tắt (Abstract)</span>
                  <textarea name="abstract" rows={4} maxLength={12000} />
                </label>
                <div className="manage-form-grid">
                  <label>
                    <span>Liên kết DOI / Nguồn tham chiếu</span>
                    <input
                      type="url"
                      name="url"
                      spellCheck={false}
                      maxLength={1000}
                      placeholder="https://…"
                    />
                  </label>
                  <label>
                    <span>Năm công bố</span>
                    <input
                      name="year"
                      type="number"
                      min="1950"
                      max="2100"
                      defaultValue="2026"
                      className="tabular-num"
                    />
                  </label>
                </div>
                <div className="form-actions">
                  <button type="submit" className="button primary" disabled={busy}>
                    {busy ? (
                      <LoaderCircle
                        size={15}
                        className="spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Plus size={15} aria-hidden="true" />
                    )}
                    Thêm công trình
                  </button>
                </div>
              </form>
            ) : (
              <div className="manage-modal-form">
                <Notice>
                  Nhập trang HTTPS công khai thuộc tên miền được cho phép (mặc
                  định uit.edu.vn). Hệ thống kiểm tra robots.txt. Với Google
                  Scholar, hãy nhập thủ công tên bài và đường dẫn nguồn.
                </Notice>
                <form
                  className="manage-modal-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void crawl();
                  }}
                >
                  <label>
                    <span>URL trang giảng viên / công trình tại UIT</span>
                    <div className="manage-input-with-icon">
                      <Link2 size={15} aria-hidden="true" />
                      <input
                        type="url"
                        required
                        spellCheck={false}
                        value={importUrl}
                        onChange={(e) => setImportUrl(e.target.value)}
                        placeholder="https://…uit.edu.vn/…"
                      />
                    </div>
                  </label>
                  <div className="form-actions">
                    <button
                      type="submit"
                      className="button primary"
                      disabled={busy}
                    >
                      {busy ? (
                        <LoaderCircle
                          size={15}
                          className="spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Globe size={15} aria-hidden="true" />
                      )}
                      Đọc & xem trước
                    </button>
                  </div>
                </form>

                {preview && (
                  <div className="manage-import-preview">
                    <div className="import-preview-head">
                      <span className="import-preview-label">
                        Kiểm tra trước khi lưu
                      </span>
                      <h3>{preview.title}</h3>
                      {preview.summary && <p>{preview.summary}</p>}
                    </div>
                    {preview.topics.length > 0 && (
                      <Tags values={preview.topics} variant="topic" />
                    )}
                    {preview.warning && <Notice>{preview.warning}</Notice>}
                    <div className="manage-publications-list">
                      {preview.publications.map((p, i) => (
                        <article key={i} className="manage-pub-item">
                          <div className="manage-pub-text">
                            <h4>{p.title}</h4>
                            {p.abstract && <p>{p.abstract}</p>}
                          </div>
                          <button
                            type="button"
                            className={`button small ${savedImports.includes(i) ? "secondary" : "primary"}`}
                            disabled={busy || savedImports.includes(i)}
                            onClick={() => void confirmImport(i)}
                          >
                            {savedImports.includes(i) ? (
                              <>
                                <Check size={14} aria-hidden="true" />
                                Đã lưu
                              </>
                            ) : (
                              <>
                                <Plus size={14} aria-hidden="true" />
                                Xác nhận & lưu
                              </>
                            )}
                          </button>
                        </article>
                      ))}
                    </div>
                    {!preview.publications.length && (
                      <Notice>
                        Chưa trích xuất được công trình riêng. Bạn có thể chuyển
                        sang nhập thủ công và giữ đường dẫn nguồn.
                      </Notice>
                    )}
                  </div>
                )}
              </div>
            )}
            {error && <Notice error>{error}</Notice>}
          </div>
        </Modal>
      )}
    </div>
  );
}
