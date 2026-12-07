# Kiểm chứng LabLink

## Bộ kiểm thử

| Phạm vi | Lệnh | Những gì được kiểm tra |
| --- | --- | --- |
| Backend | `python -m pytest tests -q` từ `apps/api` với Python trong `.venv` | Xác thực, phân quyền, tài liệu đính kèm, điều kiện ứng tuyển, pipeline, truy xuất và fallback AI |
| Frontend | `npm run typecheck` và `npm run build` | Kiểm tra kiểu TypeScript và tạo bản build Vite |
| Trình duyệt | `npm run test:e2e` từ gốc repo | Luồng sinh viên nộp hồ sơ, giảng viên chuyển trạng thái, sinh viên xem kết quả và đăng xuất ở cả hai vai |

Xem [các lệnh cài đặt và kiểm thử theo hệ điều hành](../README.md#kiểm-thử-và-đóng-góp). CI chạy pytest, typecheck và build. [Cấu hình CI](../.github/workflows/ci.yml)

## Kiểm thử trình duyệt

Runner tạo database SQLite và thư mục upload mới, dùng dữ liệu giả lập và bind loopback trên cổng **8001** và **5174**. Đảm bảo hai cổng này còn trống. Bạn có thể giữ phiên development trên 8000/5173 trong lúc chạy test. Báo cáo, log và ảnh chụp được lưu trong `tmp/e2e/<run-id>/`.

Trên Windows, runner dùng Microsoft Edge đã cài. Trên macOS và Linux, cài trình duyệt bằng `npx playwright install chromium`. Nếu Playwright báo thiếu thư viện Chromium trên Linux, cài thêm các thư viện hệ thống bằng `npx playwright install --with-deps chromium`.

Nếu Windows báo lỗi quyền truy cập thư mục tạm mặc định của pytest, dùng một thư mục mới riêng cho lần chạy.

```powershell
$lablinkTestTemp = Join-Path $env:TEMP "lablink-pytest-$([guid]::NewGuid())"
Push-Location apps/api
..\..\.venv\Scripts\python.exe -m pytest tests -q --basetemp $lablinkTestTemp
Pop-Location
```

E2E từ xa dùng biến `E2E_BASE_URL`. Chọn deployment thử nghiệm riêng có bật đăng ký và upload để runner tạo dữ liệu. Tránh chạy chế độ này trên database dùng chung hoặc database thật.

```bash
E2E_BASE_URL=https://your-lablink-preview.example npm run test:e2e
```

```powershell
$env:E2E_BASE_URL = "https://your-lablink-preview.example"
npm run test:e2e
Remove-Item Env:E2E_BASE_URL
```

## Phạm vi bằng chứng

Các bài kiểm thử AI dùng chế độ truy xuất nội bộ và mô phỏng phản hồi của nhà cung cấp ngoài để kiểm tra payload, quyền truy cập và fallback. Đánh giá chất lượng gợi ý với người dùng thật, gọi Gemini/OpenAI bằng khóa thật, chạy PostgreSQL/pgvector và kiểm tra nguồn crawl trực tiếp cần các lần kiểm chứng riêng.
