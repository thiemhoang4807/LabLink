"""Bound PDF parsing in a disposable process; never trust uploaded PDF contents."""
import io
import multiprocessing
import os


def _parse_pdf_bytes(data: bytes) -> str:
    try:
        from pypdf import PdfReader

        reader = PdfReader(io.BytesIO(data), strict=False)
        if reader.is_encrypted:
            raise ValueError("Vui lòng tải PDF không có mật khẩu")
        if len(reader.pages) > 40:
            raise ValueError("Tài liệu tối đa 40 trang")
        parts = []
        remaining = 50000
        for page in reader.pages:
            if remaining <= 0:
                break
            part = (page.extract_text() or "")[:remaining]
            parts.append(part)
            remaining -= len(part)
        return "\n".join(parts)
    except ValueError:
        raise
    except Exception as error:
        raise ValueError("Không thể đọc PDF. Vui lòng kiểm tra tài liệu.") from error


def _parse_pdf(data: bytes, connection):
    try:
        try:
            import resource
            resource.setrlimit(resource.RLIMIT_AS, (384 * 1024 * 1024, 384 * 1024 * 1024))
        except (ImportError, ValueError, OSError):
            pass  # Windows uses the process timeout; Linux also has a memory cap.
        connection.send((True, _parse_pdf_bytes(data)))
    except ValueError as error:
        connection.send((False, str(error)))
    except Exception:
        connection.send((False, "Không thể đọc PDF. Vui lòng kiểm tra tài liệu."))
    finally:
        connection.close()


def extract_pdf_text(data: bytes) -> str:
    if os.getenv("VERCEL", "").strip().lower() in {"1", "true", "yes"}:
        return _parse_pdf_bytes(data)
    try:
        context = multiprocessing.get_context("spawn")
        receiver, sender = context.Pipe(duplex=False)
        process = context.Process(target=_parse_pdf, args=(data, sender), daemon=True)
        process.start()
    except (OSError, PermissionError, RuntimeError):
        return _parse_pdf_bytes(data)
    sender.close()
    try:
        if not receiver.poll(8):
            raise ValueError("PDF xử lý quá lâu. Vui lòng dùng tài liệu đơn giản hơn.")
        try:
            success, result = receiver.recv()
        except EOFError:
            raise ValueError("Không thể xử lý PDF trong giới hạn tài nguyên")
        if not success:
            raise ValueError(result)
        return result
    finally:
        receiver.close()
        if process.is_alive():
            process.terminate()
        process.join(timeout=1)
