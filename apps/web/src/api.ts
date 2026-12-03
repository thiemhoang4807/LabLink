export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export interface ApiOptions extends RequestInit {
  retries?: number;
  retryDelayMs?: number;
  timeoutMs?: number;
}

const DEFAULT_BASE_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_BASE_URL) ||
  "/api";

const RETRYABLE_STATUS_CODES = new Set([502, 503, 504]);

async function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function api<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const retrySafe = ["GET", "HEAD", "OPTIONS"].includes(method);
  const maxRetries = retrySafe ? (options.retries ?? 2) : 0;
  const baseDelay = options.retryDelayMs ?? 400;
  const timeoutMs = options.timeoutMs ?? 30000;

  const headers = new Headers(options.headers);
  headers.set("X-Requested-With", "LabLink");
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const normalizedBase = DEFAULT_BASE_URL.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${normalizedBase}${normalizedPath}`;

  let attempt = 0;
  while (true) {
    attempt++;
    let response: Response;
    const controller = new AbortController();
    let didTimeout = false;
    const timer = setTimeout(() => {
      didTimeout = true;
      controller.abort();
    }, timeoutMs);
    const abortFromCaller = () => controller.abort(options.signal?.reason);
    if (options.signal?.aborted) abortFromCaller();
    else options.signal?.addEventListener("abort", abortFromCaller, { once: true });

    try {
      response = await fetch(url, {
        ...options,
        headers,
        credentials: "include",
        signal: controller.signal,
      });
    } catch (err: unknown) {
      clearTimeout(timer);
      const isAbort =
        err instanceof DOMException && err.name === "AbortError";
      const isLastAttempt = attempt > maxRetries || options.signal?.aborted;

      if (!isLastAttempt && !isAbort) {
        await wait(baseDelay * Math.pow(2, attempt - 1));
        continue;
      }

      if (isAbort) {
        if (!didTimeout) {
          throw new ApiError("Yêu cầu đã bị hủy.", 0);
        }
        throw new ApiError(
          `Yêu cầu vượt quá thời gian phản hồi (${Math.ceil(timeoutMs / 1000)} giây). Vui lòng thử lại.`,
          408,
        );
      }

      throw new ApiError(
        "Chưa kết nối được máy chủ. Hãy kiểm tra API đang chạy ở cổng 8000.",
        0,
      );
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", abortFromCaller);
    }

    if (!response.ok) {
      const isRetryable = RETRYABLE_STATUS_CODES.has(response.status);
      if (retrySafe && isRetryable && attempt <= maxRetries) {
        await wait(baseDelay * Math.pow(2, attempt - 1));
        continue;
      }

      if (response.status === 401 && !path.startsWith("/auth/")) {
        window.dispatchEvent(new Event("lablink:unauthorized"));
      }

      const body = await response.json().catch(() => ({}));
      const detail = body.detail;
      const message =
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
            ? detail
                .map(
                  (e: { msg: string; loc?: string[] }) =>
                    `${e.loc?.slice(1).join(".") || "Dữ liệu"}: ${e.msg}`,
                )
                .join("; ")
            : response.status === 403
              ? "Bạn không có quyền thực hiện thao tác này."
              : response.status === 404
                ? "Không tìm thấy dữ liệu yêu cầu."
                : response.status >= 500
                  ? "Máy chủ gặp sự cố nội bộ. Vui lòng thử lại sau."
                  : "Thao tác chưa hoàn tất. Vui lòng thử lại.";

      throw new ApiError(message, response.status, body);
    }

    if (response.status === 204) return undefined as T;
    return response.json();
  }
}

export const json = (method: string, data: unknown): ApiOptions => ({
  method,
  body: JSON.stringify(data),
});

export const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : "Đã xảy ra lỗi. Vui lòng thử lại.";
