# Chạy, bảo trì và chuẩn bị pilot

## Hai cách chạy

**Local:** SQLite, Python `.venv`, Vite. Không cần PostgreSQL, Docker hay API key; phù hợp chuẩn bị và backup demo. `npm run dev` tìm Python trong `.venv` tại gốc repository, không dùng Python ngẫu nhiên trên PATH.

**Compose:** PostgreSQL/pgvector, API không đặc quyền root trong container và Nginx. `docker compose up --build` chạy hệ thống, healthcheck database trước API và API trước web. PostgreSQL không publish port. Web/API chỉ bind `127.0.0.1`, dùng `localhost:8080` trên máy chạy Docker.

Trong Compose, Nginx có IP `172.28.240.2`; Uvicorn chỉ tin forwarded headers từ IP đó. Mạng nội bộ dùng subnet `172.28.240.0/24`; nếu subnet này xung đột với mạng có sẵn, hãy đổi subnet và đồng bộ địa chỉ tĩnh của web/API/database cùng `--forwarded-allow-ips` trong `compose.yaml`. Nginx ghi đè `X-Forwarded-For` bằng địa chỉ kết nối mà chính Nginx nhận được.

Tất cả cấu hình trong Compose hiện là **local demo**. `APP_ENV=development`, `SEED_DEMO=true`, cookie không Secure và mật khẩu development là lựa chọn phục vụ demo HTTP, không phải mặc định public.

## Demo SEApp trên Render Free

`render.yaml` tạo một Docker Web Service ở Singapore. Container phục vụ React và FastAPI trên cùng địa chỉ HTTPS và khởi tạo SQLite với 24 lab cùng hồ sơ giả lập. Chế độ AI mặc định chạy tại máy chủ. Giảng viên trong luồng demo sử dụng tài khoản thử nghiệm dùng chung. Tài khoản này mang tên `Giảng viên demo · <MÃ NHÓM>`, còn thẻ lab và trang chi tiết (`lecturer_name`) hiển thị trưởng nhóm theo danh bạ KHCN UIT khi lab vẫn do tài khoản seed tương ứng quản lý.

1. Đăng nhập Render bằng GitHub và kết nối repo LabLink. Trong Render Dashboard, chọn **New → Blueprint** và chọn nhánh có `render.yaml`.
2. Kiểm tra cấu hình chỉ có một Web Service gói **Free**, lấy mã từ nhánh `main`.
3. Tạo Blueprint. Khi lần deploy đầu báo **Live**, mở URL HTTPS do Render cấp và chọn **Sinh viên** hoặc **Giảng viên**. Ai có URL đều mở được trang. Đăng ký tài khoản và truy cập CV/bảng điểm đã tắt.
4. Kiểm tra danh sách lab, GPA thang 10, tiến trình đơn và đăng xuất. Endpoint `/api/health` trả trạng thái cho Render.

Các commit mới trên `main` được triển khai qua **Manual Deploy → Deploy latest commit** trong trang dịch vụ Render.

Render Free có thể ngủ sau 15 phút không hoạt động và thường cần khoảng một phút để mở lại. Phiên đăng nhập và đơn thử có thể mất sau khi dịch vụ ngủ, khởi động lại hoặc triển khai lại. Bản công khai khởi tạo dữ liệu mẫu trên SQLite riêng. Người xem dùng chung tài khoản, nên chỉ nhập thông tin giả lập. Xem [giới hạn Render Free](https://render.com/docs/free).

## Trước khi mở pilot với dữ liệu thật

Đây là phần việc triển khai cần làm, không phải các tích hợp đã có:

1. Có sự đồng ý của đơn vị phụ trách dữ liệu, chính sách mục đích sử dụng/retention, và quy trình hỗ trợ xuất/xóa. Chỉ thu dữ liệu cần cho tuyển lab.
2. Xác minh tư cách giảng viên, ngăn tự đăng ký lecturer không kiểm soát; thêm SSO/email verification và quy trình quản trị nếu trường chấp thuận.
3. Cấu hình domain, TLS, `COOKIE_SECURE=true`, đúng `FRONTEND_ORIGINS`, `APP_ENV=production`, `SEED_DEMO=false`. Không đưa tài khoản demo vào database pilot.
4. Dùng secret store/biến môi trường an toàn, khóa DB quyền tối thiểu; provision `CREATE EXTENSION vector` bằng tài khoản vận hành trước khi giảm quyền tài khoản ứng dụng.
5. Dùng migration Alembic đã review thay vì tự đổi bảng đang chạy. Backup và diễn tập restore trước khi nâng cấp.
6. Thêm object storage riêng, quét mã độc/giới hạn tài nguyên PDF parser, retention và kiểm tra quyền mỗi lần tải; không mở volume upload thành static URL.
7. Đặt reverse proxy có giới hạn request, timeout, rate limit; auth limiter trong tiến trình không thay thế cơ chế nhiều instance.
8. Theo dõi lỗi và độ trễ bằng metadata, không log prompt/CV/bảng điểm/email/token. Thiết kế công cụ audit và thu hồi truy cập cho người vận hành.
9. Nếu bật provider AI, xác nhận chính sách xử lý dữ liệu của provider, consent đúng đối tượng và chi phí. Gắn cảnh báo mode rõ trong UI và thử fallback khi hết quota/mất mạng.

Blueprint Render chỉ dành cho bản demo SEApp. Triển khai pilot cần cấu hình và quy trình ở trên.

## Demo SEApp trên Vercel + Neon Postgres

Repository đã có sẵn [`vercel.json`](../vercel.json) (dùng mô hình Vercel Services kết nối `apps/web` + `apps/api`) và [`apps/api/vercel_index.py`](../apps/api/vercel_index.py) để deploy đồng thời frontend tĩnh React (trên CDN) và API FastAPI Serverless (`/api/*`) trên cùng domain `*.vercel.app` nhằm giữ nguyên cookie same-origin.

1. Đăng nhập Vercel bằng GitHub và chọn **Add New… → Project → Import** repository LabLink (giữ nguyên cài đặt tự nhận diện từ `vercel.json`) rồi bấm **Deploy**.
2. Kết nối **Storage → Neon Serverless Postgres** (`DATABASE_URL` / `POSTGRES_URL` có hỗ trợ `pgvector`) để lưu bền vững tài khoản, đơn ứng tuyển, session và `document_blobs` (PDF CV/bảng điểm).
3. Đặt biến môi trường `ENABLE_PUBLIC_E2E=true` trên Vercel khi muốn bật đầy đủ luồng E2E công khai (đăng ký tài khoản mới, upload/tải PDF CV và bảng điểm); khi `ENABLE_PUBLIC_E2E` không bật, API giữ chế độ hạn chế tắt `/api/auth/register` và `/api/documents`.
4. Để bật Gemini trên Vercel, đặt `AI_MODE=gemini` và `GEMINI_API_KEY` cho backend. Với bản demo hạn chế, giữ `ENABLE_PUBLIC_E2E=false` để tắt đăng ký và CV/bảng điểm. Người dùng bật đồng ý AI ở Hồ sơ. Mặc định dùng `gemini-3.5-flash-lite` và `gemini-embedding-001`. Khi Gemini không khả dụng, trợ lý trả lời bằng chế độ nội bộ.
5. Kiểm tra trang chủ, đăng nhập demo và `/api/health` sau khi triển khai. Dùng E2E từ xa trên deployment thử nghiệm riêng bật `ENABLE_PUBLIC_E2E=true`. Runner tạo tài khoản, lab, tệp và đơn thử trên database đích. [Cách chạy E2E](VALIDATION.md#kiểm-thử-trình-duyệt)

Entrypoint Vercel dùng `create_vercel_demo`, mặc định `AI_MODE=local`, bật `COOKIE_SECURE=true` và gắn `X-Robots-Tag: noindex, nofollow`. Chế độ `openai` cần `ENABLE_PUBLIC_E2E=true`. Nếu chưa nối Postgres, API dùng SQLite tạm tại `/tmp/lablink-vercel-demo.db`.

## Backup dữ liệu local

Dừng API bằng Ctrl+C để bản copy SQLite nhất quán. Backup **cả** `apps/api/data/lablink.db` và thư mục upload, giữ quyền truy cập chặt; không commit bản backup. Nếu `DATABASE_URL`/`STORAGE_DIR` đã đổi thì dùng đúng đường dẫn thực tế. Không reset DB để sửa một lỗi migration của dữ liệu thật.

Với Compose, named volume `postgres_data` chứa database và `api_data` chứa file. `docker compose down` giữ dữ liệu. Lệnh có `down -v` sẽ xóa volume; chỉ dùng khi đã chủ động quyết định bỏ toàn bộ dữ liệu và có backup cần thiết.

Backup PostgreSQL nên dùng `pg_dump` định kỳ bởi công cụ vận hành, lưu ngoài máy/container, mã hóa và kiểm tra restore sang database khác. Backup file phải đồng bộ được với metadata document trong DB. Mật khẩu không đưa thẳng vào command có thể lưu trong shell history.

## Chẩn đoán nhanh

| Triệu chứng | Kiểm tra và xử lý |
|---|---|
| `npm run dev` báo chưa có `.venv` | Tạo đúng `.venv` tại gốc theo README; cài requirements bằng Python trong môi trường đó |
| Vite không khởi động | Kiểm tra Node.js từ 22.12, chạy `npm ci` và kiểm tra cổng 5173 |
| API không khởi động | Cài requirements, kiểm tra cổng 8000 và URL DB; xem traceback terminal |
| Đăng nhập 403 | Header `X-Requested-With: LabLink`; origin có trong allowlist; gọi cùng host đã mở frontend |
| Đăng nhập được nhưng request sau 401 | Client cần `credentials: include`; không trộn localhost/127.0.0.1; cookie Secure chỉ dùng với HTTPS |
| Upload lỗi | File PDF thật, <=5 MiB/40 trang, không mã hóa; không vượt 10 tệp; multipart có boundary đúng |
| Không nộp được hồ sơ | Kiểm tra GPA, lab mở, capacity, đơn active hiện có và thư ngỏ >=20 ký tự |
| Crawler từ chối | Host HTTPS thuộc allowlist, DNS IP public, robots cho phép; dùng nhập thủ công nếu nguồn không cho đọc |
| Trợ lý trả lời bằng chế độ nội bộ khi đã bật AI bên ngoài | Kiểm tra khóa, model, kết nối và quyền đồng ý. Tìm ứng viên cần sự đồng ý của người hỏi và các sinh viên trong phạm vi truy xuất |
| Schema cũ thiếu cột | `create_all()` không migration bảng cũ; tạo migration. Chỉ với dữ liệu demo có thể tạo database mới sau khi chủ động lưu lại dữ liệu cần giữ |
| Compose api unhealthy | `docker compose logs api db`; chờ DB sẵn sàng, kiểm tra mật khẩu và extension vector |

Xem trạng thái Compose:

```powershell
docker compose ps
docker compose logs --tail 100 api
```

Log có thể chứa URL và thông tin lỗi nội bộ; không công bố nguyên log nếu chưa kiểm tra dữ liệu cá nhân hoặc secret.

## Ngân sách và hiệu năng

Baseline local chạy không phát sinh phí provider. Chi phí AI ngoài phụ thuộc số token/embedding và số truy vấn; repository không gắn một mức giá giả định. Trước pilot đặt giới hạn ngân sách phía nhà cung cấp, đo p50/p95, tỷ lệ fallback và số chunk trên mỗi câu hỏi.

SQLite phù hợp demo nhỏ và ít ghi đồng thời; PostgreSQL là lựa chọn cho nhiều người dùng. Crawler/index đồng bộ có giới hạn; nếu crawl nhiều nguồn cần worker và queue. Không có benchmark công bố nên không suy ra khả năng phục vụ hàng nghìn tài khoản từ việc build chạy thành công.
