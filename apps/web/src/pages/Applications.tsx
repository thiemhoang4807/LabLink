import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  FileText,
  Mail,
  Clock3,
  LoaderCircle,
  MessageSquareText,
  Layers3,
  Search,
  PlusCircle,
  Kanban,
  ListFilter,
  AlertCircle,
  Calendar,
  GripVertical,
} from "lucide-react";
import { useApp } from "../App";
import { api, json, errorMessage } from "../api";
import type { Application, ApplicationStatus } from "../types";
import {
  Status,
  Modal,
  Tags,
  Empty,
  Notice,
  dateLabel,
  initials,
  statusLabel,
  CandidateCardSkeleton,
  RetryBanner,
} from "../components/ui";

const columns: ApplicationStatus[] = [
  "submitted",
  "reviewing",
  "interview",
  "accepted",
  "rejected",
  "withdrawn",
];

const transitions: Record<ApplicationStatus, ApplicationStatus[]> = {
  submitted: ["reviewing", "rejected"],
  reviewing: ["interview", "rejected"],
  interview: ["accepted", "rejected"],
  accepted: [],
  rejected: [],
  withdrawn: [],
};

const columnTitles: Record<ApplicationStatus, string> = {
  submitted: "Đã nộp",
  reviewing: "Đang duyệt CV",
  interview: "Phỏng vấn",
  accepted: "Đã chấp nhận",
  rejected: "Chưa phù hợp",
  withdrawn: "Đã rút",
};

export function Applications() {
  const { user, applications, labs, refresh, notify, loading, dataError } = useApp();
  const [params, setParams] = useSearchParams();
  const lecturer = user.role === "lecturer";
  const [selected, setSelected] = useState<number | null>(null);
  const [labFilter, setLabFilter] = useState("all");
  const [tab, setTab] = useState("all");
  const [stageFilter, setStageFilter] = useState<ApplicationStatus | "all">("all");
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [searchQuery, setSearchQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState("");

  const appParam = params.get("app");
  useEffect(() => {
    if (!appParam) return;
    const id = Number(appParam);
    if (Number.isInteger(id) && applications.some((a) => a.id === id)) {
      setSelected(id);
      setNote("");
      setError("");
    }
  }, [appParam, applications]);

  const detail = applications.find((a) => a.id === selected);

  const scoped = applications.filter(
    (a) =>
      (labFilter === "all" || a.lab_id === Number(labFilter)) &&
      `${a.lab_name} ${a.student_name} ${a.cover_letter} ${a.student_skills.join(" ")}`
        .toLocaleLowerCase("vi")
        .includes(searchQuery.toLocaleLowerCase("vi")),
  );

  const activeCount = scoped.filter(
    (a) => !["rejected", "withdrawn", "accepted"].includes(a.status),
  ).length;
  const completedCount = scoped.filter((a) =>
    ["accepted", "rejected", "withdrawn"].includes(a.status),
  ).length;

  const visible = scoped.filter((a) => {
    if (stageFilter !== "all") return a.status === stageFilter;
    return tab === "all"
      ? true
      : tab === "active"
        ? !["rejected", "withdrawn", "accepted"].includes(a.status)
        : ["accepted", "rejected", "withdrawn"].includes(a.status);
  });

  const changeStatus = async (
    application: Application,
    status: ApplicationStatus,
  ) => {
    setBusy(true);
    setError("");
    try {
      await api(
        `/applications/${application.id}/status`,
        json("PATCH", { status, note }),
      );
      await refresh();
      setNote("");
      notify(`Đã cập nhật: ${statusLabel[status]}.`);
    } catch (e) {
      setError(errorMessage(e));
      notify(errorMessage(e), true);
    } finally {
      setBusy(false);
    }
  };

  const openDetail = (a: Application) => {
    setSelected(a.id);
    setNote("");
    setError("");
  };

  const closeDetail = () => {
    setSelected(null);
    if (params.has("app")) {
      const next = new URLSearchParams(params);
      next.delete("app");
      setParams(next, { replace: true });
    }
  };

  const userDocs = user.documents || [];

  if (loading && !applications.length) {
    return (
      <div className="page" role="status" aria-label="Đang tải dữ liệu">
        <CandidateCardSkeleton />
        <CandidateCardSkeleton />
        <span>Đang tải dữ liệu…</span>
      </div>
    );
  }

  return (
    <div className="page applications-page">
      {dataError && (
        <RetryBanner
          error={dataError}
          onRetry={() => {
            void refresh().catch(() => {});
          }}
        />
      )}

      <div className="page-heading">
        <div>
          <h1>{lecturer ? "Bảng tuyển chọn" : "Hồ sơ ứng tuyển"}</h1>
          <p>
            {lecturer
              ? "Xem hồ sơ sinh viên UIT, ghi chú và chuyển bước xét duyệt."
              : "Theo dõi tiến trình xét duyệt hồ sơ tại các phòng lab UIT."}
          </p>
        </div>
        <div className="heading-actions-group">
          <Link
            to={lecturer ? "/assistant" : "/explore"}
            className="button primary"
          >
            <PlusCircle size={15} aria-hidden="true" />
            {lecturer ? "Tìm ứng viên với AI" : "Ứng tuyển lab mới"}
          </Link>
        </div>
      </div>

      <div className="app-pipeline-bar panel" role="group" aria-label="Lọc nhanh theo trạng thái hồ sơ">
        {columns.map((c) => {
          const count = scoped.filter((a) => a.status === c).length;
          const isSelected = stageFilter === c;
          return (
            <button
              type="button"
              key={c}
              aria-pressed={isSelected}
              className={`app-pipeline-item stage-${c} ${c === "accepted" && count > 0 ? "is-accepted" : ""} ${isSelected ? "is-selected" : ""}`}
              onClick={() => setStageFilter((prev) => (prev === c ? "all" : c))}
            >
              <span className="app-pipeline-label">
                <span className={`column-dot dot-${c}`} aria-hidden="true" />
                {columnTitles[c]}
              </span>
              <strong className="app-pipeline-count">{count}</strong>
            </button>
          );
        })}
      </div>

      <div className="app-filter-panel panel">
        <div className="app-filter-top">
          <div className="segmented">
            <button
              type="button"
              className={viewMode === "kanban" ? "active" : ""}
              onClick={() => setViewMode("kanban")}
            >
              <Kanban size={15} aria-hidden="true" />
              Bảng Kanban
            </button>
            <button
              type="button"
              className={viewMode === "list" ? "active" : ""}
              onClick={() => setViewMode("list")}
            >
              <ListFilter size={15} aria-hidden="true" />
              Danh sách chi tiết
            </button>
          </div>

          <div className="app-filter-inputs">
            <select
              value={labFilter}
              onChange={(e) => setLabFilter(e.target.value)}
              aria-label="Lọc hồ sơ theo phòng lab"
            >
              <option value="all">Tất cả phòng lab ({scoped.length})</option>
              {labs
                .filter((l) =>
                  lecturer
                    ? l.owner_id === user.id
                    : applications.some((a) => a.lab_id === l.id),
                )
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
            </select>

            <div className="app-search-box">
              <Search size={15} aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm lab, ứng viên, kỹ năng…"
                aria-label="Tìm kiếm hồ sơ"
              />
            </div>
          </div>
        </div>

        <div className="app-filter-pills">
          {[
            { id: "all", label: `Tất cả hồ sơ (${scoped.length})` },
            { id: "active", label: `Đang theo dõi (${activeCount})` },
            { id: "closed", label: `Đã hoàn tất (${completedCount})` },
          ].map((t) => (
            <button
              type="button"
              key={t.id}
              className={`filter-pill ${stageFilter === "all" && tab === t.id ? "active" : ""}`}
              onClick={() => {
                setTab(t.id);
                setStageFilter("all");
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {viewMode === "kanban" ? (
        <div className="kanban-board-grid">
          {columns.map((col) => {
            const colItems = visible.filter((a) => a.status === col);
            return (
              <section
                className={`kanban-box-column ${dragOver === col ? "drag-over" : ""}`}
                key={col}
                onDragOver={(e) => {
                  if (!lecturer) return;
                  e.preventDefault();
                  setDragOver(col);
                }}
                onDragLeave={() => setDragOver("")}
                onDrop={(e) => {
                  if (!lecturer) return;
                  e.preventDefault();
                  setDragOver("");
                  const a = applications.find(
                    (x) =>
                      x.id === Number(e.dataTransfer.getData("text/plain")),
                  );
                  if (a && transitions[a.status].includes(col) && !busy)
                    void changeStatus(a, col);
                  else
                    notify(
                      "Chỉ có thể chuyển hồ sơ sang bước kế tiếp trong quy trình.",
                      true,
                    );
                }}
              >
                <div className="kanban-col-header">
                  <div className="kanban-col-title">
                    <span className={`column-dot dot-${col}`} aria-hidden="true" />
                    <h2>{columnTitles[col]}</h2>
                  </div>
                  <span className="column-count">{colItems.length}</span>
                </div>

                <div className="kanban-cards">
                  {colItems.map((a) => {
                    const labObj = labs.find((l) => l.id === a.lab_id);
                    const primaryTitle = lecturer ? a.student_name : a.lab_name;
                    const subtitleText = lecturer
                      ? a.lab_name
                      : labObj?.lecturer_name || "Giảng viên UIT";
                    const attachedDoc = a.documents?.[0];
                    const latestNote = a.history?.[a.history.length - 1]?.note;
                    const canDrag =
                      lecturer && !busy && transitions[a.status].length > 0;

                    return (
                      <article
                        className={`app-kanban-box ${canDrag ? "is-draggable" : ""}`}
                        key={a.id}
                        draggable={canDrag}
                        onDragStart={(e) =>
                          e.dataTransfer.setData("text/plain", String(a.id))
                        }
                      >
                        <div className="app-box-header">
                          <div className="app-box-person">
                            <span className="avatar xs" aria-hidden="true">
                              {initials(lecturer ? a.student_name : subtitleText)}
                            </span>
                            <div className="app-box-title-group">
                              <button
                                type="button"
                                className="app-box-title-btn"
                                onClick={() => openDetail(a)}
                              >
                                <h3>{primaryTitle}</h3>
                              </button>
                              <span className="app-box-subtitle">
                                {subtitleText}
                              </span>
                            </div>
                          </div>
                          <div className="app-box-header-right">
                            <span className="badge-date-pill">
                              {dateLabel(a.created_at)}
                            </span>
                            {canDrag && (
                              <GripVertical
                                size={13}
                                className="kanban-drag-grip"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        </div>

                        <p className="app-box-excerpt">{a.cover_letter}</p>

                        {col === "submitted" && attachedDoc && (
                          <div className="app-file-pill">
                            <FileText size={13} aria-hidden="true" />
                            <span>{attachedDoc.filename}</span>
                          </div>
                        )}

                        {col === "reviewing" && latestNote && (
                          <div className="app-callout tone-amber">
                            <AlertCircle size={13} aria-hidden="true" />
                            <p>{latestNote}</p>
                          </div>
                        )}

                        {col === "interview" && (
                          <div className="app-callout tone-accent">
                            <MessageSquareText size={13} aria-hidden="true" />
                            <p>
                              {latestNote ||
                                "Chuẩn bị trao đổi về định hướng và đồ án liên quan."}
                            </p>
                          </div>
                        )}

                        {col === "accepted" && (
                          <div className="app-callout tone-success">
                            <Calendar size={13} aria-hidden="true" />
                            <p>
                              {latestNote ||
                                `Đã tiếp nhận vào ${a.lab_name}.`}
                            </p>
                          </div>
                        )}

                        {(a.student_skills?.length > 0 ||
                          (labObj?.skills?.length ?? 0) > 0) && (
                          <Tags
                            values={
                              a.student_skills?.length
                                ? a.student_skills
                                : labObj?.skills || []
                            }
                            limit={3}
                          />
                        )}

                        {col === "submitted" && (
                          <div className="app-box-footer">
                            <span className="app-box-meta">
                              GPA{" "}
                              <strong>
                                {a.student_gpa != null
                                  ? a.student_gpa.toFixed(2)
                                  : "—"}
                              </strong>
                            </span>
                            <div className="app-box-actions-inline">
                              {!lecturer && (
                                <button
                                  type="button"
                                  className="btn-withdraw-text"
                                  disabled={busy}
                                  onClick={() =>
                                    void changeStatus(a, "withdrawn")
                                  }
                                >
                                  Rút hồ sơ
                                </button>
                              )}
                              <button
                                type="button"
                                className="button secondary small"
                                onClick={() => openDetail(a)}
                              >
                                Chi tiết
                              </button>
                            </div>
                          </div>
                        )}

                        {col === "reviewing" && (
                          <div className="app-box-footer">
                            <span className="app-box-meta">
                              <Clock3 size={12} aria-hidden="true" />
                              {dateLabel(a.updated_at)}
                            </span>
                            <button
                              type="button"
                              className="button secondary small"
                              onClick={() => openDetail(a)}
                            >
                              Xem tiến độ
                            </button>
                          </div>
                        )}

                        {col === "interview" && (
                          <div className="app-box-stack-actions">
                            <button
                              type="button"
                              className="button secondary full small"
                              onClick={() => openDetail(a)}
                            >
                              Xem thông tin phỏng vấn
                            </button>
                          </div>
                        )}

                        {col === "accepted" && (
                          <div className="app-box-stack-actions">
                            <div className="app-box-meta">
                              <Calendar size={12} aria-hidden="true" />
                              <span>
                                Duyệt ngày{" "}
                                <strong>{dateLabel(a.updated_at)}</strong>
                              </span>
                            </div>
                            <button
                              type="button"
                              className="button primary full small"
                              onClick={() => openDetail(a)}
                            >
                              Xem chi tiết kết quả
                            </button>
                          </div>
                        )}

                        {(col === "rejected" || col === "withdrawn") && (
                          <div className="app-box-footer">
                            <span className="app-box-meta">
                              {dateLabel(a.updated_at)}
                            </span>
                            <button
                              type="button"
                              className="button secondary small"
                              onClick={() => openDetail(a)}
                            >
                              Chi tiết
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}

                  {!colItems.length && (
                    <div className="kanban-empty">
                      <Layers3 size={18} aria-hidden="true" />
                      <p>Chưa có hồ sơ</p>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : visible.length ? (
        <div className="application-list">
          {visible.map((a) => (
            <article className="application-card" key={a.id}>
              <div className="application-icon" aria-hidden="true">
                <FileText size={20} />
              </div>
              <div className="application-copy">
                <div>
                  <h3>{lecturer ? a.student_name : a.lab_name}</h3>
                  <Status status={a.status} />
                </div>
                <p>{a.cover_letter}</p>
                <span>
                  <Clock3 size={13} aria-hidden="true" />
                  Nộp ngày {dateLabel(a.created_at)} · Cập nhật{" "}
                  {dateLabel(a.updated_at)}
                </span>
              </div>
              <button
                type="button"
                className="button secondary small"
                onClick={() => openDetail(a)}
              >
                Xem hồ sơ
                <ArrowUpRight size={15} aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          title="Chưa có hồ sơ trong danh sách này"
          text={
            lecturer
              ? "Hồ sơ ứng tuyển vào lab của bạn sẽ được quản lý tại đây."
              : "Tìm một hướng nghiên cứu tại UIT bạn yêu thích và gửi lời giới thiệu đến giảng viên."
          }
          action={
            !lecturer ? (
              <Link to="/explore" className="button secondary">
                Khám phá phòng lab
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ) : undefined
          }
        />
      )}

      {!lecturer && (
        <section className="panel app-docs-bar" aria-label="Tài liệu đính kèm">
          <div className="app-docs-info">
            <h2>Tài liệu đính kèm</h2>
            <p>Đính kèm tự động khi bạn nộp hồ sơ mới.</p>
          </div>
          <div className="app-docs-chips">
            {userDocs.length > 0 ? (
              userDocs.map((doc) => (
                <a
                  key={doc.id}
                  href={`/api/documents/${doc.id}/download`}
                  target="_blank"
                  rel="noreferrer"
                  className="app-doc-link"
                >
                  <FileText size={14} aria-hidden="true" />
                  <span>{doc.filename}</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              ))
            ) : (
              <span className="muted small-text">
                Chưa có CV hoặc bảng điểm nào.
              </span>
            )}
          </div>
          <Link to="/profile" className="button secondary small">
            {userDocs.length > 0 ? "Cập nhật tài liệu" : "Tải lên CV / Bảng điểm"}
          </Link>
        </section>
      )}

      {detail && (
        <Modal
          title={lecturer ? detail.student_name : detail.lab_name}
          subtitle={`Hồ sơ #${detail.id} · Nộp ngày ${dateLabel(detail.created_at)}`}
          wide
          onClose={closeDetail}
        >
          <div className="application-detail-top">
            <Status status={detail.status} />
            <span>
              GPA{" "}
              <strong>
                {detail.student_gpa?.toFixed(2) || "Chưa cập nhật"}
              </strong>
            </span>
          </div>
          <div className="detail-sections">
            <section>
              <h3>Ứng viên &amp; phòng lab</h3>
              <p>
                <strong>{detail.student_name}</strong> → {detail.lab_name}
              </p>
              <a className="text-link" href={`mailto:${detail.student_email}`}>
                <Mail size={14} aria-hidden="true" />
                {detail.student_email}
              </a>
            </section>
            <section>
              <h3>Kỹ năng &amp; định hướng</h3>
              <Tags
                values={[...detail.student_skills, ...detail.student_interests]}
              />
            </section>
            <section>
              <h3>Lời giới thiệu</h3>
              <p className="preserve-lines">{detail.cover_letter}</p>
            </section>
            <section>
              <h3>
                <FileText size={15} aria-hidden="true" />
                Tài liệu đính kèm
              </h3>
              {detail.documents?.length ? (
                <div className="document-links">
                  {detail.documents.map((d) => (
                    <a
                      href={`/api/documents/${d.id}/download`}
                      key={d.id}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <FileText size={16} aria-hidden="true" />
                      {d.filename}
                      <span>{d.kind === "cv" ? "CV" : "Bảng điểm"}</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="muted">
                  Không có tài liệu đính kèm khi nộp hồ sơ.
                </p>
              )}
            </section>
            <section>
              <h3>
                <MessageSquareText size={15} aria-hidden="true" />
                Lịch sử xử lý
              </h3>
              <div className="timeline">
                {detail.history?.map((h, i) => (
                  <div key={i}>
                    <span className="timeline-dot" aria-hidden="true" />
                    <div>
                      <strong>
                        {statusLabel[
                          (h.to_status || h.status) as ApplicationStatus
                        ] || h.to_status}
                      </strong>
                      <small>{h.created_at && dateLabel(h.created_at)}</small>
                      {h.note && <p>{h.note}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <div className="application-actions">
            {error && <Notice error>{error}</Notice>}
            {lecturer && transitions[detail.status].length > 0 ? (
              <>
                <label>
                  Ghi chú cho bước xử lý
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={2}
                    maxLength={2000}
                    placeholder="Ghi chú này cũng hiển thị cho sinh viên…"
                  />
                </label>
                <div className="form-actions">
                  {transitions[detail.status].map((s) => (
                    <button
                      type="button"
                      key={s}
                      disabled={busy}
                      className={`button ${s === "rejected" ? "danger-outline" : "primary"}`}
                      onClick={() => void changeStatus(detail, s)}
                    >
                      {busy ? (
                        <LoaderCircle size={16} className="spin" aria-hidden="true" />
                      ) : null}
                      {s === "rejected"
                        ? "Chưa phù hợp"
                        : `Chuyển: ${statusLabel[s]}`}
                      {s !== "rejected" && <ArrowRight size={15} aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              </>
            ) : !lecturer &&
              !["rejected", "withdrawn", "accepted"].includes(detail.status) ? (
              <>
                <Notice>
                  Rút hồ sơ sẽ kết thúc lượt ứng tuyển này. Bạn có thể nộp lại
                  khi lab còn tuyển.
                </Notice>
                <button
                  type="button"
                  className="button danger-outline"
                  disabled={busy}
                  onClick={() => void changeStatus(detail, "withdrawn")}
                >
                  Rút hồ sơ ứng tuyển
                </button>
              </>
            ) : (
              <p className="muted">Quy trình của hồ sơ này đã hoàn tất.</p>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
