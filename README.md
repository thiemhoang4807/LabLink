<p align="center">
  <img src="apps/web/public/favicon.svg" alt="Biểu trưng LabLink" width="64">
</p>

# LabLink

**Nền tảng tìm phòng lab và quản lý hồ sơ ứng tuyển nghiên cứu tại UIT.**

LabLink giúp sinh viên UIT tìm nhóm nghiên cứu theo định hướng, hiểu vì sao một lab phù hợp và ứng tuyển trực tuyến. Giảng viên quản lý hồ sơ trên bảng Kanban và dùng Trợ lý nghiên cứu để tìm ứng viên theo kỹ năng, GPA và hướng nghiên cứu.

**Dùng thử LabLink tại [lablink-demo.vercel.app](https://lablink-demo.vercel.app/)**

[Chạy local](#chạy-local) · [Hướng dẫn sử dụng](#hướng-dẫn-sử-dụng) · [Kiến trúc](docs/ARCHITECTURE.md)

Dự án web của nhóm ba thành viên tại **SEApp 2026**. Danh mục nhóm lấy từ [Phòng Khoa học Công nghệ UIT](https://khcn.uit.edu.vn/node/917). Tài khoản, hồ sơ ứng tuyển, GPA tối thiểu, chỉ tiêu và trạng thái tuyển trong bản demo là dữ liệu minh họa. Vui lòng chỉ dùng dữ liệu giả lập khi trải nghiệm.

## Tính năng

| Sinh viên | Giảng viên |
| --- | --- |
| Tạo hồ sơ với GPA thang 10, kỹ năng, định hướng và tệp PDF | Quản lý thông tin lab, điều kiện tuyển và công trình nghiên cứu |
| Khám phá lab, xem lý do phù hợp và kỹ năng cần bổ sung | Tìm ứng viên theo bộ lọc trong các hồ sơ thuộc lab mình quản lý |
| Nộp đơn và theo dõi lịch sử xử lý | Duyệt CV, chuyển sang phỏng vấn và cập nhật kết quả trên Kanban |

Trợ lý nghiên cứu trả lời các câu hội thoại phổ biến, tra cứu thông tin lab có nguồn và hỗ trợ tìm kiếm. Điểm phù hợp là gợi ý dựa trên chủ đề, kỹ năng và GPA. Giảng viên quyết định kết quả tuyển chọn.

## Chạy local

Cần **Git**, **Python 3.12** và **Node.js từ 22.12** kèm npm. Mở terminal ở thư mục bạn muốn lưu mã nguồn rồi chạy các lệnh sau.

```text
git clone https://github.com/thiemhoang4807/LabLink.git
cd LabLink
```

### Windows PowerShell

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r apps/api/requirements.txt
npm ci
npm run dev
```

Nếu PowerShell chặn `npm.ps1`, dùng `npm.cmd ci` và `npm.cmd run dev`.

### macOS và Linux

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install -r apps/api/requirements.txt
npm ci
npm run dev
```

| Địa chỉ | Mục đích |
| --- | --- |
| [http://localhost:5173](http://localhost:5173) | Giao diện LabLink |
| [http://localhost:8000/docs](http://localhost:8000/docs) | Tài liệu API tương tác |
| [http://localhost:8000/api/health](http://localhost:8000/api/health) | Kiểm tra API và kết nối cơ sở dữ liệu |

`npm run dev` chạy Vite và FastAPI cùng lúc. Giữ terminal mở trong lúc dùng và nhấn `Ctrl+C` để dừng. API tạo SQLite và dữ liệu demo ở lần chạy đầu. Database và tệp tải lên mặc định nằm trong `apps/api/data/`.

Bản local mặc định dùng truy xuất từ khóa nội bộ. Bạn có thể chạy toàn bộ luồng demo với các công cụ ở trên.

### Docker Compose

Nếu máy đã có Docker và Compose v2, chạy lệnh sau từ gốc repo.

```bash
docker compose up --build
```

Mở [http://localhost:8080](http://localhost:8080). Compose dùng PostgreSQL 17 và pgvector, cần cổng **8080** và **8000** còn trống. Nếu vừa dùng `npm run dev`, hãy dừng phiên đó trước. `docker compose down` dừng dịch vụ và giữ các volume dữ liệu. Khi cần tùy chỉnh Compose, khai báo biến ghi đè trong `.env` tại gốc repo.

## Hướng dẫn sử dụng

### Thử hai vai trò trên cùng một hồ sơ

1. Mở LabLink, vào **Đăng nhập** và chọn **Sinh viên** trong phần tài khoản demo. Mở **Hồ sơ của tôi** để xem GPA, kỹ năng và hướng nghiên cứu.
2. Vào **Khám phá phòng lab**, tìm `NLP@UIT`, mở chi tiết lab và xem mục **Vì sao lab này phù hợp?**. Tài khoản sinh viên mẫu có sẵn đơn vào lab này. Mở **Hồ sơ ứng tuyển** để xem trạng thái ban đầu.
3. Đăng xuất rồi chọn **Giảng viên**. Trong **Quản lý ứng tuyển**, mở hồ sơ sinh viên demo của `NLP@UIT` và chuyển hồ sơ từ **Đang duyệt CV** sang **Phỏng vấn**.
4. Đăng nhập lại vai sinh viên, mở cùng đơn để xem trạng thái mới và lịch sử xử lý.

Để trải nghiệm từ lúc nộp đơn, đăng ký một tài khoản **sinh viên thử nghiệm trên local**, điền GPA và kỹ năng giả lập, mở `NLP@UIT`, chọn **Ứng tuyển vào lab** và gửi lời giới thiệu. Đăng nhập lại tài khoản giảng viên demo để xem đơn mới. Tùy cấu hình, bản demo trực tuyến có thể giới hạn đăng ký và thao tác CV/bảng điểm.

### Thử Trợ lý nghiên cứu

| Câu hỏi mẫu | Nội dung trả về |
| --- | --- |
| `Xin chào` hoặc `RAG là gì?` | Hội thoại ngắn hoặc giải thích khái niệm |
| `Giới thiệu NLP@UIT` | Hướng nghiên cứu của lab và nguồn trong danh mục |
| `Tìm lab nghiên cứu NLP với kỹ năng Python` | Lab đang tuyển và bộ lọc được nhận diện |
| `Tìm ứng viên có kỹ năng Python và PyTorch, GPA >= 8.0` | Ứng viên phù hợp trong phạm vi tài khoản giảng viên |

Để thêm công trình, vào **Phòng lab của tôi**. Giảng viên có thể nhập tiêu đề và URL nguồn hoặc xem trước nội dung từ website thuộc danh sách cho phép trước khi lưu.

## Cấu hình tùy chọn

LabLink dùng cấu hình mặc định khi chạy lần đầu. Nếu cần tùy chỉnh API, đặt biến trong môi trường chạy hoặc tạo `apps/api/.env` với các dòng `BIẾN=giá_trị` cần thiết. Tệp `.env` ở gốc dành cho Compose. Cả hai tệp được giữ ngoài Git.

| Cấu hình | Khi nào cần đặt |
| --- | --- |
| `DATABASE_URL` | Đổi vị trí SQLite hoặc kết nối PostgreSQL có pgvector |
| `STORAGE_DIR` | Đổi nơi lưu tệp tải lên |
| `AI_MODE=gemini` và `GEMINI_API_KEY` | Bật Gemini ở backend |
| `AI_MODE=openai` và `OPENAI_API_KEY` | Bật OpenAI ở backend |
| `CHAT_MODEL`, `EMBEDDING_MODEL`, `OPENAI_BASE_URL` | Ghi đè cấu hình mặc định của nhà cung cấp đã chọn |

Sau khi bật nhà cung cấp AI, khởi động lại API và bật đồng ý dùng AI bên ngoài tại **Hồ sơ của tôi → Quyền riêng tư & AI**. Tìm ứng viên bằng AI bên ngoài cần thêm sự đồng ý của các sinh viên trong phạm vi truy xuất. Nội dung chat nguyên văn, CV và bảng điểm được giữ trong LabLink. Chế độ nội bộ vẫn phục vụ khi thiếu khóa, thiếu đồng ý hoặc API AI không khả dụng. [Cấu hình triển khai và xử lý lỗi](docs/OPERATIONS.md)

## Kiểm thử và đóng góp

Sau khi cài đặt, chạy hai lệnh frontend từ gốc repo trên mọi hệ điều hành.

```bash
npm run typecheck
npm run build
```

Trên PowerShell, kiểm thử API bằng Python trong môi trường `.venv`.

```powershell
Push-Location apps/api
..\..\.venv\Scripts\python.exe -m pytest tests -q
Pop-Location
```

Trên macOS hoặc Linux, dùng lệnh sau.

```bash
(cd apps/api && ../../.venv/bin/python -m pytest tests -q)
```

Chạy `npm run test:e2e` từ gốc để kiểm thử hai vai trò trong trình duyệt. Trên Windows runner dùng Edge mặc định. Trên macOS/Linux, cài Chromium bằng `npx playwright install chromium` trước lần chạy đầu. Runner dùng cổng **8001/5174** và lưu kết quả trong `tmp/e2e/`. [Phạm vi kiểm chứng](docs/VALIDATION.md)

Khi mở issue hoặc gửi pull request, mô tả vai trò, các bước tái hiện và hành vi mong đợi. Dùng hồ sơ giả lập trong ảnh chụp, log và dữ liệu kiểm thử.

## Cấu trúc và tài liệu

```text
LabLink/
├── apps/api/      # FastAPI, SQLAlchemy, truy xuất, matching và kiểm thử API
├── apps/web/      # React, TypeScript và Vite
├── docs/          # Tài liệu kiến trúc, API, vận hành và demo
├── scripts/       # Khởi động local, kiểm thử E2E và nhập danh mục UIT
└── compose.yaml   # Docker Compose với PostgreSQL và pgvector
```

- [Kiến trúc, phân quyền và truy xuất dữ liệu](docs/ARCHITECTURE.md)
- [Mô hình dữ liệu và ràng buộc](docs/DATABASE.md)
- [Triển khai, sao lưu và khắc phục sự cố](docs/OPERATIONS.md)
- [Kịch bản demo SEApp](docs/DEMO.md)
