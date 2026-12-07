# LabLink — SEApp 2026

Nền tảng kết nối sinh viên với giảng viên/phòng lab: hồ sơ nghiên cứu, CV và bảng điểm, tìm kiếm có giải thích, chatbot truy xuất dữ liệu và pipeline tuyển chọn. Monorepo dành cho nhóm 3 người, có thể chạy local với danh bạ nhóm nghiên cứu UIT và hồ sơ tuyển dụng giả lập.

## Công nghệ và phạm vi

| Lớp | Lựa chọn | Lý do |
|---|---|---|
| Giao diện | React 19, TypeScript, Vite 8 | Một giao diện web responsive dùng trên máy tính và điện thoại |
| API | Python 3.12, FastAPI, Pydantic, SQLAlchemy | Dễ chia sẻ code với phần xử lý văn bản/AI; API có tài liệu tương tác |
| Dữ liệu local | SQLite + file trên đĩa | Khởi động nhanh, không bắt buộc Docker |
| Dữ liệu Docker | PostgreSQL 17 + pgvector | Dữ liệu quan hệ và vector trong cùng database |
| AI mặc định | Vector từ khóa băm, phân loại theo từ điển và matching có giải thích | Chạy không cần khóa API; đây là baseline từ khóa, không phải mô hình hiểu ngữ nghĩa |
| AI tùy chọn | Embedding và reranking qua API tương thích OpenAI | Cần khóa và kiểm tra sự đồng ý; xem giới hạn dữ liệu trong tài liệu kiến trúc |
| Triển khai demo | Docker Compose, Nginx | Web và API cùng origin, dữ liệu được lưu qua volume |

Không cần ứng dụng mobile riêng ở giai đoạn thi; đầu tư vào web responsive và một luồng tuyển hoàn chỉnh. Kiến trúc, ranh giới quyền truy cập và đường nâng cấp nằm ở [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

## Chạy nhanh trên Windows

Cần **Python 3.12** và **Node.js 22.12 trở lên**. Mở PowerShell tại thư mục repository:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r apps/api/requirements.txt
npm install
npm run dev
```

Lệnh `npm run dev` chạy API và web cùng nhau. Dừng bằng `Ctrl+C`.

- Giao diện: [http://localhost:5173](http://localhost:5173).
- API/Swagger: [http://localhost:8000/docs](http://localhost:8000/docs).
- Health: [http://localhost:8000/api/health](http://localhost:8000/api/health).

Database SQLite và file upload được tạo trong `apps/api/data/`, đã được loại khỏi Git. Lần đầu chạy môi trường development sẽ tự tạo dữ liệu demo.

Linux/macOS:

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install -r apps/api/requirements.txt
npm install
npm run dev
```

Nếu muốn chạy riêng hai terminal:

```powershell
# Terminal 1, từ thư mục repository
Set-Location apps/api
..\..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

```powershell
# Terminal 2, từ thư mục repository
npm run dev:web
```

## Tài khoản và hành trình demo

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Sinh viên | `student@lablink.demo` | `Demo@2026!` |
| Giảng viên | `lecturer@lablink.demo` | `Demo@2026!` |

Danh sách tên nhóm, lĩnh vực nghiên cứu, trưởng nhóm và website được lấy từ [danh bạ KHCN UIT](https://khcn.uit.edu.vn/node/917), truy xuất ngày 15/11/2026. Kỹ năng, chủ đề phân loại, trạng thái đang mở, GPA và chỉ tiêu là cấu hình minh họa của LabLink, không phải thông báo tuyển chính thức. Hồ sơ sinh viên, tài khoản giảng viên và đơn ứng tuyển trong seed đều giả lập; tài khoản giảng viên demo không phải tài khoản của người được nêu trong danh bạ. Không dùng tài khoản demo cho hệ thống public.

Các nhóm seed được mở dưới tài khoản demo cùng mật khẩu; email dùng `lecturer@lablink.demo`, `lecturer2@lablink.demo` hoặc `<slug>@lablink.demo` (slug nhóm), mật khẩu `Demo@2026!`.

Nếu đang có đúng database demo cũ gồm 6 lab giả lập, hãy dừng API và chạy lệnh sau để tạo bản sao lưu rồi thay seed cũ bằng danh bạ 24 nhóm UIT cùng hồ sơ giả lập:

```powershell
.venv\Scripts\python.exe scripts/seed_uit_labs.py --replace-legacy-demo
```

Lệnh chỉ chạy trong `APP_ENV=development`, SQLite và xác nhận đúng cấu trúc seed cũ; mọi database khác được giữ nguyên. Bản sao lưu đặt cạnh file database với hậu tố `.before-uit-<timestamp>.db`.

1. Đăng nhập sinh viên, xem/sửa hồ sơ, bổ sung kỹ năng và hướng nghiên cứu.
2. Tìm lab, xem tiêu chí, đọc lý do phù hợp; tải CV/bảng điểm PDF của dữ liệu giả lập.
3. Nộp hồ sơ có thư ngỏ và theo dõi trạng thái.
4. Đăng xuất, đăng nhập giảng viên; xem hồ sơ lab, tìm ứng viên, chuyển đơn qua các bước tuyển.
5. Hỏi chatbot: “Tìm sinh viên có ReactJS, GPA > 3.2 và quan tâm AI”; kiểm tra điều kiện lọc và nguồn trả về. Truy xuất CV local chỉ dùng tệp đã đính kèm đơn thuộc lab được quyền xem, không dùng bảng điểm hoặc CV tải sau khi nộp.
6. Vào “Phòng lab của tôi” → “Thêm nghiên cứu”: nhập công trình thủ công hoặc xem trước website trường được phép. Chỉ có nút xác nhận lưu bài báo khi trang có citation metadata; trang giảng viên thông thường có thể chỉ cho preview và cần nhập thủ công.

Kịch bản trình bày 5–7 phút, trường hợp lỗi và checklist trước buổi thi: [docs/DEMO.md](./docs/DEMO.md).

## Chạy bằng Docker

Cần Docker Engine/Desktop với Compose v2:

```powershell
Copy-Item .env.example .env
docker compose up --build
```

Mở [http://localhost:8080](http://localhost:8080). Database PostgreSQL chỉ mở trong mạng Compose. Cổng web/API chỉ bind loopback. Dữ liệu nằm trong các named volume; `docker compose down` dừng container và giữ dữ liệu.

Đây là cấu hình demo local có tài khoản seed, cookie HTTP và mật khẩu development. Các bước trước khi mở public, backup và xử lý sự cố nằm ở [docs/OPERATIONS.md](./docs/OPERATIONS.md).

## Cấu hình

API đọc biến môi trường và `apps/api/.env`. Thông thường không cần sửa cấu hình để chạy local. Sao chép `apps/api/.env.example` sang `apps/api/.env` khi cần thay đổi. Tệp `.env` ở gốc phục vụ Compose; hai tệp có mục đích khác nhau.

| Biến | Mặc định/ý nghĩa |
|---|---|
| `APP_ENV` | `development`; production phải cấu hình bảo mật phù hợp |
| `DATABASE_URL` | SQLite local; PostgreSQL dùng `postgresql+psycopg://...` |
| `STORAGE_DIR` | Thư mục lưu file upload, mặc định `apps/api/data/uploads` |
| `COOKIE_SECURE` | `false` cho HTTP local; `true` khi HTTPS public |
| `SESSION_HOURS` | `24`; session được lưu phía máy chủ |
| `SEED_DEMO` | Bật mặc định chỉ khi development; tắt trên môi trường thật |
| `FRONTEND_ORIGINS` | Các origin frontend phân cách bởi dấu phẩy |
| `AI_MODE` | `local` mặc định. Dùng `gemini` hoặc `openai` để bật nhà cung cấp tùy chọn |
| `GEMINI_API_KEY` | Khóa Gemini chỉ cấu hình ở backend khi dùng `AI_MODE=gemini` |
| `OPENAI_API_KEY` | Khóa riêng, không đưa vào frontend hoặc Git |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` |
| `EMBEDDING_MODEL` | `text-embedding-3-small`, vector 256 chiều |
| `CHAT_MODEL` | `gpt-4.1-mini`, dùng trong chế độ tùy chọn |
| `CRAWL_ALLOWED_HOSTS` | `uit.edu.vn` và subdomain; mở rộng có chủ đích |

Trợ lý đáp lời chào, giải thích các khái niệm phổ biến và tra cứu thông tin lab từ danh mục hiện tại, kể cả lab đã đóng tuyển. Gợi ý ứng tuyển sử dụng các lab đang tuyển. Để bật Gemini, đặt `AI_MODE=gemini` và `GEMINI_API_KEY` ở backend, sau đó bật đồng ý sử dụng AI bên ngoài tại Hồ sơ. Chế độ local vẫn trả lời khi thiếu khóa, chưa có đồng ý hoặc dịch vụ ngoài lỗi.

Hội thoại chỉ gửi tác vụ có sẵn ở máy chủ. Truy xuất có thể gửi bộ lọc chuẩn hóa, dữ liệu lab/công trình công khai và GPA, kỹ năng, chủ đề của hồ sơ có consent phù hợp. Tên, email, bio cá nhân, nội dung chat nguyên văn, CV và bảng điểm được giữ trong LabLink. [Chi tiết kiến trúc](./docs/ARCHITECTURE.md)

## Kiểm tra trước khi tích hợp

```powershell
npm run typecheck
npm run build
Push-Location apps/api
..\..\.venv\Scripts\python.exe -m pytest tests -q
Pop-Location
```

Đã chạy **46 kiểm thử backend**, typecheck và build frontend thành công. E2E độc lập bằng Edge headless trên Windows kiểm tra luồng ứng tuyển, bảo toàn nháp khi upload/xóa CV, điểm matching 1%, pipeline, hết hạn session và đăng xuất cho cả hai vai; runner thoát exit 0, không có lỗi JavaScript hoặc request ra ngoài. Phạm vi, giới hạn và cách tái lập: [docs/VALIDATION.md](./docs/VALIDATION.md). CI được cấu hình chạy lại build/typecheck và pytest, không cần secret.

Chạy E2E bằng Playwright sau khi đã cài dependencies và `.venv`:

```powershell
npm run test:e2e
```

Windows mặc định dùng Microsoft Edge đã cài. Linux/macOS dùng Chromium của Playwright; trước lần đầu chạy:

```bash
npx playwright install chromium
npm run test:e2e
```

Script tạo database/upload giả lập riêng, chạy cổng **8001/5174**, không sửa dịch vụ development 8000/5173. Hai cổng test phải đang trống. Báo cáo, ảnh và log giữ trong `tmp/e2e/<run-id>/`, đã bỏ khỏi Git và Docker context; không dùng chúng như fixture dữ liệu thật.

## Cấu trúc repository

```text
SEApp/
├─ apps/
│  ├─ web/                 # React: pages, components, API client, styles
│  └─ api/
│     ├─ app/
│     │  ├─ main.py        # FastAPI app, middleware, startup
│     │  ├─ config.py      # Cấu hình môi trường
│     │  ├─ database.py    # Engine và session SQLAlchemy
│     │  ├─ models.py      # Database models/constraints
│     │  ├─ routers/       # Endpoint theo nghiệp vụ
│     │  └─ services/      # Matching, retrieval, nhập nguồn
│     ├─ tests/            # Hành vi API và ranh giới bảo mật
│     └─ requirements.txt
├─ docs/                   # Kiến trúc, database, API, vận hành, kế hoạch
├─ scripts/dev.mjs         # Chạy hai dịch vụ trong development
├─ .github/workflows/ci.yml
├─ compose.yaml
├─ AGENTS.md               # Hướng dẫn coding agent
└─ README.md
```

- [Thiết kế database, ERD và ràng buộc](./docs/DATABASE.md)
- [API và ví dụ tích hợp](./docs/API.md)
- [Kế hoạch nhóm 3 người, tiêu chí SEApp và lộ trình](./docs/PRODUCT.md)
- [Vận hành và giới hạn hiện tại](./docs/OPERATIONS.md)

Không đính kèm lại PDF cuộc thi vào repository. Tài liệu gốc là nguồn tham khảo; lịch và quy định cần đối chiếu thông báo mới của ban tổ chức trước khi đăng ký.
