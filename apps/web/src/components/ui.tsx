import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import {
  X,
  LoaderCircle,
  CircleCheck,
  CircleAlert,
  SearchX,
  Bookmark,
} from "lucide-react";
import type { ApplicationStatus, Lab, Match } from "../types";

export const statusLabel: Record<ApplicationStatus, string> = {
  submitted: "Đã nộp",
  reviewing: "Đang duyệt CV",
  interview: "Phỏng vấn",
  accepted: "Đã chấp nhận",
  rejected: "Chưa phù hợp",
  withdrawn: "Đã rút",
};

export const dateLabel = (value: string) =>
  new Date(
    value.endsWith("Z") || /[+-]\d\d:\d\d$/.test(value) ? value : value + "Z",
  ).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

export const initials = (value: string) =>
  value
    .trim()
    .split(/\s+/)
    .map((s) => s.replace(/^[^\p{L}\p{N}]+/u, ""))
    .filter(Boolean)
    .slice(-2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

export function Status({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`status status-${status}`}>
      <i aria-hidden="true" />
      {statusLabel[status]}
    </span>
  );
}

export function Spinner({ label = "Đang tải dữ liệu…" }: { label?: string }) {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spin" size={22} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function Empty({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon" aria-hidden="true">
        <SearchX size={24} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function Notice({
  children,
  error = false,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return (
    <div
      className={`notice ${error ? "notice-error" : ""}`}
      role={error ? "alert" : undefined}
    >
      {error ? (
        <CircleAlert size={18} aria-hidden="true" />
      ) : (
        <CircleCheck size={18} aria-hidden="true" />
      )}
      <div>{children}</div>
    </div>
  );
}

export function Tags({
  values,
  limit = 20,
  variant = "default",
}: {
  values?: string[];
  limit?: number;
  variant?: "default" | "topic" | "skill";
}) {
  return (
    <div className={`tags tags-${variant}`}>
      {(values || []).slice(0, limit).map((v) => (
        <span
          className={`tag ${variant === "topic" ? "tag-topic-pill" : ""}`}
          key={v}
        >
          {v}
        </span>
      ))}
      {(values?.length || 0) > limit && (
        <span className="tag tabular-num">+{values!.length - limit}</span>
      )}
    </div>
  );
}

export function Modal({
  title,
  subtitle,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key === "Tab") {
        const nodes = ref.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),a[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex="0"]',
        );
        if (!nodes?.length) return;
        if (
          e.shiftKey &&
          (document.activeElement === nodes[0] ||
            document.activeElement === ref.current)
        ) {
          e.preventDefault();
          nodes[nodes.length - 1].focus();
        } else if (
          !e.shiftKey &&
          document.activeElement === nodes[nodes.length - 1]
        ) {
          e.preventDefault();
          nodes[0].focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = original;
      document.removeEventListener("keydown", key);
      before?.focus();
    };
  }, []);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal ${wide ? "modal-wide" : ""}`}
      >
        <div className="modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="icon-button" aria-label="Đóng" onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function LabCard({
  lab,
  match,
  saved,
  onSave,
  onOpen,
  index = 0,
  layout = "grid",
  applicationStatus,
  hideApply = false,
  isOwned = false,
}: {
  lab: Lab;
  match?: Match;
  saved?: boolean;
  onSave?: () => void;
  onOpen: () => void;
  index?: number;
  layout?: "grid" | "row";
  applicationStatus?: ApplicationStatus;
  hideApply?: boolean;
  isOwned?: boolean;
}) {
  const score = match
    ? `${Math.round(match.score)}% phù hợp`
    : "Chưa có điểm đối sánh";
  const hasActiveApp =
    applicationStatus && !["withdrawn", "rejected"].includes(applicationStatus);

  return (
    <article
      className={`lab-card ${layout === "row" ? "lab-card-row" : "lab-card-grid"}`}
      style={{ animationDelay: `${index * 35}ms` }}
    >
      <div className="lab-card-body">
        <div className="lab-card-top">
          <span
            className={`open-indicator ${lab.is_open ? "is-open" : "is-closed"}`}
          >
            <i aria-hidden="true" />
            <span>{lab.is_open ? "Đang mở" : "Tạm đóng"}</span>
          </span>

          <div className="lab-card-top-right">
            {(match || !hideApply) && (
              <span
                className={`match-pill ${match ? "" : "match-pill-muted"}`}
                title="Điểm gợi ý tương đối dựa trên hồ sơ"
              >
                {match && (
                  <span className="match-meter" aria-hidden="true">
                    <i
                      style={{
                        transform: `scaleX(${Math.max(0.04, Math.min(1, Math.round(match.score) / 100))})`,
                      }}
                    />
                  </span>
                )}
                {score}
              </span>
            )}

            {onSave && (
              <button
                type="button"
                className={`icon-button bookmark ${saved ? "is-saved" : ""}`}
                onClick={onSave}
                aria-label={saved ? `Bỏ lưu ${lab.name}` : `Lưu ${lab.name}`}
                aria-pressed={!!saved}
              >
                <Bookmark
                  size={16}
                  fill={saved ? "currentColor" : "none"}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        </div>

        <div className="lab-card-head">
          <button type="button" className="card-title" onClick={onOpen}>
            <h3>{lab.name}</h3>
          </button>
          <div className="lab-supervisor">{lab.lecturer_name}</div>
        </div>

        {lab.topics?.length > 0 && (
          <div className="lab-topics-wrap">
            <Tags values={lab.topics} limit={3} variant="topic" />
          </div>
        )}

        <p className="lab-summary">{lab.summary}</p>

        {lab.skills?.length > 0 && (
          <div className="lab-skills-wrap">
            <Tags values={lab.skills} limit={4} variant="skill" />
          </div>
        )}
      </div>

      <div className="lab-card-footer">
        <div className="lab-meta tabular-num">
          <span className="lab-meta-chip">
            {lab.location || "Chưa cập nhật địa điểm"}
          </span>
          <span className="lab-meta-chip">{lab.capacity} chỉ tiêu</span>
          <span className="lab-meta-chip">GPA ≥ {lab.min_gpa.toFixed(1)}</span>
        </div>

        <div className="lab-card-actions">
          {isOwned ? (
            <button type="button" className="button secondary small" onClick={onOpen}>
              Quản lý
            </button>
          ) : hideApply ? (
            <button type="button" className="button secondary small" onClick={onOpen}>
              Chi tiết
            </button>
          ) : hasActiveApp ? (
            <>
              <Status status={applicationStatus} />
              <button type="button" className="button secondary small" onClick={onOpen}>
                Chi tiết
              </button>
            </>
          ) : !lab.is_open ? (
            <button type="button" className="button secondary small" onClick={onOpen}>
              Chi tiết
            </button>
          ) : (
            <>
              <button type="button" className="button secondary small" onClick={onOpen}>
                Chi tiết
              </button>
              <button type="button" className="button carbon small" onClick={onOpen}>
                Ứng tuyển ngay
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

export function Skeleton({
  className = "",
  width,
  height,
  borderRadius,
  style,
}: {
  className?: string;
  width?: string | number;
  height?: string | number;
  borderRadius?: string | number;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`skeleton ${className}`}
      style={{
        width: typeof width === "number" ? `${width}px` : width,
        height: typeof height === "number" ? `${height}px` : height,
        borderRadius:
          typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius,
        ...style,
      }}
      aria-hidden="true"
    />
  );
}

export function StatSkeleton() {
  return (
    <div className="stat-card skeleton-stat" aria-hidden="true">
      <Skeleton width="55%" height={13} />
      <Skeleton width="42%" height={38} />
    </div>
  );
}

export function LabCardSkeleton({ index = 0 }: { index?: number }) {
  return (
    <article
      className="lab-card lab-card-grid skeleton-card"
      style={{ animationDelay: `${index * 45}ms` }}
      aria-hidden="true"
    >
      <div className="lab-card-body">
        <div className="lab-card-top">
          <Skeleton width={68} height={14} borderRadius={6} />
          <div className="lab-card-top-right">
            <Skeleton width={118} height={22} borderRadius={999} />
            <Skeleton width={28} height={28} borderRadius={6} />
          </div>
        </div>
        <Skeleton width="82%" height={18} className="sk-gap-xs" />
        <Skeleton width="42%" height={13} className="sk-gap-sm" />
        <div className="sk-row">
          <Skeleton width={76} height={22} borderRadius={6} />
          <Skeleton width={88} height={22} borderRadius={6} />
        </div>
        <Skeleton width="100%" height={38} className="sk-gap-sm" />
        <div className="sk-row">
          <Skeleton width={58} height={22} borderRadius={6} />
          <Skeleton width={68} height={22} borderRadius={6} />
          <Skeleton width={52} height={22} borderRadius={6} />
        </div>
      </div>
      <div className="lab-card-footer sk-footer">
        <Skeleton width="42%" height={20} />
        <div className="lab-card-actions">
          <Skeleton width={64} height={30} borderRadius={8} />
          <Skeleton width={96} height={30} borderRadius={8} />
        </div>
      </div>
    </article>
  );
}

export function TableRowSkeleton({ columns = 4 }: { columns?: number }) {
  return (
    <tr className="skeleton-row" aria-hidden="true">
      {Array.from({ length: columns }).map((_, i) => (
        <td key={i}>
          <Skeleton
            width={i === 0 ? "80%" : i === 1 ? "50%" : i === 2 ? "60%" : "24px"}
            height={16}
          />
        </td>
      ))}
    </tr>
  );
}

export function CandidateCardSkeleton() {
  return (
    <article className="candidate-card skeleton-card" aria-hidden="true">
      <div className="candidate-top">
        <Skeleton width={36} height={36} borderRadius="50%" />
        <Skeleton width={16} height={16} />
      </div>
      <Skeleton width="70%" height={18} className="sk-gap-md" />
      <Skeleton width="50%" height={13} className="sk-gap-sm" />
      <div className="sk-row">
        <Skeleton width={50} height={20} borderRadius={10} />
        <Skeleton width={60} height={20} borderRadius={10} />
      </div>
      <div className="candidate-footer">
        <Skeleton width="35%" height={14} />
        <Skeleton width="30%" height={14} />
      </div>
    </article>
  );
}

export function RetryBanner({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) {
  return (
    <Notice error>
      <span>{error}</span>
      <button type="button" className="text-button" onClick={onRetry}>
        Thử lại
      </button>
    </Notice>
  );
}
