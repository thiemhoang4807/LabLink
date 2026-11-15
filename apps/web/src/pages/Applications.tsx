import { useState } from "react";
import { Link } from "react-router-dom";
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
  History,
  PlusCircle,
  Kanban,
  ListFilter,
  Download,
  AlertCircle,
  Video,
  Gift,
  Calendar,
  Eye,
  UploadCloud,
  Lightbulb,
  CheckCircle2,
  MoreHorizontal,
  Sparkles,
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

const summaryMeta: Record<
  ApplicationStatus,
  {
    title: string;
    sub: string;
    tone: string;
  }
> = {
  submitted: {
    title: "Hồ sơ đã nộp",
    sub: "Đã gửi CV & Thư giới thiệu",
    tone: "slate",
  },
  reviewing: {
    title: "Đang duyệt CV",
    sub: "Giảng viên đang xem xét hồ sơ",
    tone: "amber",
  },
  interview: {
    title: "Đang phỏng vấn",
    sub: "Hẹn trao đổi chuyên môn trực tiếp",
    tone: "indigo",
  },
  accepted: {
    title: "Đã chấp nhận",
    sub: "Hồ sơ của bạn đã được chấp nhận trên LabLink",
    tone: "emerald",
  },
  rejected: {
    title: "Chưa phù hợp",
    sub: "Hồ sơ đã khép lại",
    tone: "slate",
  },
  withdrawn: {
    title: "Đã rút",
    sub: "Bạn đã chủ động rút hồ sơ",
    tone: "slate",
  },
};

const columnTitles: Record<ApplicationStatus, string> = {
  submitted: "Nộp hồ sơ",
  reviewing: "Đang duyệt CV",
  interview: "Phỏng vấn chuyên môn",
  accepted: "Đã chấp nhận",
  rejected: "Chưa phù hợp",
  withdrawn: "Đã rút",
};

export function Applications() {
  const { user, applications, labs, refresh, notify, loading, dataError } = useApp();
  const lecturer = user.role === "lecturer";
  const [selected, setSelected] = useState<number | null>(null),
    [labFilter, setLabFilter] = useState("all"),
    [tab, setTab] = useState("all"),
    [viewMode, setViewMode] = useState<"kanban" | "list">("kanban"),
    [searchQuery, setSearchQuery] = useState(""),
    [busy, setBusy] = useState(false),
    [note, setNote] = useState(""),
    [error, setError] = useState(""),
    [dragOver, setDragOver] = useState("");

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

  const visible = scoped.filter((a) =>
    tab === "all"
      ? true
      : tab === "active"
        ? !["rejected", "withdrawn", "accepted"].includes(a.status)
        : ["accepted", "rejected", "withdrawn"].includes(a.status),
  );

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

  const userDocs = user.documents || [];
  const hasCv = userDocs.some((d) => d.kind === "cv");
  const hasTranscript = userDocs.some((d) => d.kind === "transcript");

  const personalItems = [
    user.gpa != null,
    Boolean(user.bio?.trim()),
    Boolean(user.website?.trim()),
    hasCv || hasTranscript,
  ];
  const personalPercent = Math.round(
    (personalItems.filter(Boolean).length / personalItems.length) * 100,
  );

  const proposalItems = [
    Boolean(user.skills && user.skills.length > 0),
    Boolean(user.interests && user.interests.length > 0),
    applications.length > 0,
  ];
  const proposalPercent = Math.round(
    (proposalItems.filter(Boolean).length / proposalItems.length) * 100,
  );

  const hasInterviewOrAccepted = applications.some((a) =>
    ["interview", "accepted"].includes(a.status),
  );
  const presentationItems = [
    hasCv,
    applications.length > 0,
    hasInterviewOrAccepted,
  ];
  const presentationPercent = Math.round(
    (presentationItems.filter(Boolean).length / presentationItems.length) * 100,
  );

  const overallReadiness = Math.round(
    (personalPercent + proposalPercent + presentationPercent) / 3,
  );

  if (loading && !applications.length) {
    return <div className="page" role="status" aria-label="Đang tải dữ liệu"><CandidateCardSkeleton /><CandidateCardSkeleton /><span>Đang tải dữ liệu…</span></div>;
  }

  return (
    <div className="page applications-page">
      {dataError && <RetryBanner error={dataError} onRetry={() => { void refresh().catch(() => {}); }} />}
      <div className="page-heading">
        <div>
          <div className="eyebrow">MỖI KẾT NỐI, MỘT HÀNH TRÌNH • UIT</div>
          <h1>
            {lecturer ? "Bảng tuyển chọn" : "Hồ sơ ứng tuyển"}
            <span className="heading-dot">.</span>
          </h1>
          <p>
            {lecturer
              ? "Xem hồ sơ sinh viên UIT, ghi chú và cùng ứng viên tiến đến bước tiếp theo."
              : "Theo dõi tiến trình xét duyệt từ các phòng lab tại UIT và chuẩn bị tốt nhất cho từng buổi trao đổi."}
          </p>
        </div>
        <div className="heading-actions-group">
          <button
            type="button"
            className="button secondary"
            onClick={() => setViewMode(viewMode === "kanban" ? "list" : "kanban")}
          >
            <History size={16} />
            {viewMode === "kanban" ? "Xem dạng danh sách" : "Xem bảng Kanban"}
          </button>
          <Link
            to={lecturer ? "/assistant" : "/explore"}
            className="button primary"
          >
            <PlusCircle size={16} />
            {lecturer ? "Tìm ứng viên với AI" : "Ứng tuyển lab mới"}
          </Link>
        </div>
      </div>

      <div className="app-summary-boxes">
        {columns.map((c) => {
          const count = scoped.filter((a) => a.status === c).length;
          const meta = summaryMeta[c];
          const ratio =
            scoped.length === 0
              ? 0
              : Math.round((count / scoped.length) * 100);
          return (
            <div
              key={c}
              className={`app-stat-box tone-${meta.tone} ${c === "accepted" && count > 0 ? "box-accepted-highlight" : ""}`}
            >
              <div className="app-stat-top">
                <span className={`app-stat-icon tone-${meta.tone}`}>
                  {c === "submitted" && <Layers3 size={17} />}
                  {c === "reviewing" && <Search size={17} />}
                  {c === "interview" && <Video size={17} />}
                  {c === "accepted" && <CheckCircle2 size={17} />}
                </span>
                <strong className="app-stat-number">
                  {String(count).padStart(2, "0")}
                </strong>
              </div>
              <h3>{meta.title}</h3>
              <p>{meta.sub}</p>
              <div className="app-stat-progress">
                <div className="app-stat-bar">
                  <span style={{ width: `${ratio}%` }} />
                </div>
                <small>{ratio}%</small>
              </div>
            </div>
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
              <Kanban size={15} />
              Bảng Kanban
            </button>
            <button
              type="button"
              className={viewMode === "list" ? "active" : ""}
              onClick={() => setViewMode("list")}
            >
              <ListFilter size={15} />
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
              <Search size={15} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm lab, đề tài, giảng viên..."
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
              className={`filter-pill ${tab === t.id ? "active" : ""}`}
              onClick={() => setTab(t.id)}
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
                    <span className={`column-dot dot-${col}`} />
                    <h2>{columnTitles[col]}</h2>
                    <span className="column-count">{colItems.length}</span>
                  </div>
                  <MoreHorizontal size={16} className="muted" />
                </div>

                <div className="kanban-cards">
                  {colItems.map((a) => {
                    const labObj = labs.find((l) => l.id === a.lab_id);
                    const supervisorName = lecturer
                      ? a.student_name
                      : labObj?.lecturer_name || "Giảng viên UIT";
                    const attachedDoc = a.documents?.[0];

                    return (
                      <article
                        className="app-kanban-box"
                        key={a.id}
                        draggable={
                          lecturer && !busy && transitions[a.status].length > 0
                        }
                        onDragStart={(e) =>
                          e.dataTransfer.setData("text/plain", String(a.id))
                        }
                      >
                        <div className="app-box-header">
                          <div className="app-box-person">
                            <span
                              className={`avatar tone-${a.id % 4}`}
                              style={{ width: 34, height: 34, fontSize: 11 }}
                            >
                              {initials(supervisorName)}
                            </span>
                            <div>
                              <strong>{supervisorName}</strong>
                              <small>{a.lab_name}</small>
                            </div>
                          </div>
                          {col === "interview" ? (
                            <span className="badge-upcoming">
                              <Calendar size={11} /> Phỏng vấn
                            </span>
                          ) : col === "accepted" ? (
                            <span className="badge-success-pill">
                              <CheckCircle2 size={11} /> Đã nhận
                            </span>
                          ) : (
                            <span className="badge-date-pill">
                              {dateLabel(a.created_at)}
                            </span>
                          )}
                        </div>

                        <div className="app-box-topic">
                          <span className="topic-eyebrow">
                            {col === "accepted"
                              ? "PHÒNG LAB TIẾP NHẬN"
                              : "HỒ SƠ ĐĂNG KÝ"}
                          </span>
                          <button
                            type="button"
                            className="app-box-title-btn"
                            onClick={() => openDetail(a)}
                          >
                            <h3>{a.lab_name}</h3>
                          </button>
                          <p className="app-box-excerpt">{a.cover_letter}</p>
                        </div>

                        {col === "submitted" && attachedDoc && (
                          <div className="app-file-pill">
                            <FileText size={14} />
                            <span>{attachedDoc.filename}</span>
                            <Download size={14} />
                          </div>
                        )}

                        {col === "reviewing" && (
                          <div className="app-callout-amber">
                            <AlertCircle size={15} />
                            <p>
                              {a.history?.[a.history.length - 1]?.note ||
                                "Giảng viên đang xem xét hồ sơ và đối chiếu tiêu chuẩn của phòng lab."}
                            </p>
                          </div>
                        )}

                        {col === "interview" && (
                          <div className="app-callout-note">
                            <MessageSquareText size={14} />
                            <p>
                              <strong>Ghi chú phỏng vấn:</strong>{" "}
                              {a.history?.[a.history.length - 1]?.note ||
                                "Hãy chuẩn bị giới thiệu ngắn về định hướng nghiên cứu và các đồ án môn học của bạn tại UIT."}
                            </p>
                          </div>
                        )}

                        {col === "accepted" && (
                          <div className="app-callout-emerald">
                            <div className="emerald-head">
                              <Gift size={14} />
                              <strong>Thông tin tiếp nhận:</strong>
                            </div>
                            <p style={{ fontSize: 12, color: "#065f46" }}>
                              {a.history?.[a.history.length - 1]?.note ||
                                `Chúc mừng bạn đã được tiếp nhận vào ${a.lab_name} (${labObj?.location || "UIT"}).`}
                            </p>
                          </div>
                        )}

                        {col !== "accepted" && (
                          <div className="tags-topic" style={{ marginTop: 6 }}>
                            <Tags
                              values={
                                a.student_skills?.length
                                  ? a.student_skills
                                  : labObj?.skills || []
                              }
                              limit={3}
                            />
                          </div>
                        )}

                        {col === "submitted" && (
                          <div className="app-box-footer">
                            <span className="gpa-mini-label">
                              GPA:{" "}
                              <strong>
                                {a.student_gpa != null
                                  ? `${a.student_gpa.toFixed(2)} / 4.0`
                                  : "Chưa cập nhật"}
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
                            <span className="expected-date-text">
                              <Clock3 size={12} /> Cập nhật:{" "}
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
                              className="button indigo-solid full small"
                              onClick={() => openDetail(a)}
                            >
                              <Video size={15} />
                              Xem thông tin phỏng vấn
                            </button>
                          </div>
                        )}

                        {col === "accepted" && (
                          <div className="app-box-stack-actions">
                            <div className="accepted-date-row">
                              <Calendar size={13} />
                              <span>
                                Ngày duyệt:{" "}
                                <strong>{dateLabel(a.updated_at)}</strong>
                              </span>
                            </div>
                            <button
                              type="button"
                              className="button primary full small"
                              onClick={() => openDetail(a)}
                            >
                              <FileText size={15} />
                              Xem chi tiết kết quả
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}

                  {col === "submitted" && !lecturer && (
                    <Link to="/explore" className="kanban-add-card-btn">
                      + Nộp thêm hồ sơ mới
                    </Link>
                  )}

                  {!colItems.length && (
                    <div className="kanban-empty">
                      <Layers3 size={22} />
                      <p>Chưa có hồ sơ ở bước này</p>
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
              <div className="application-icon">
                <FileText size={22} />
              </div>
              <div className="application-copy">
                <div>
                  <h3>{lecturer ? a.student_name : a.lab_name}</h3>
                  <Status status={a.status} />
                </div>
                <p>{a.cover_letter}</p>
                <span>
                  <Clock3 size={13} />
                  Nộp ngày {dateLabel(a.created_at)} · Cập nhật{" "}
                  {dateLabel(a.updated_at)}
                </span>
              </div>
              <button
                className="button secondary small"
                onClick={() => openDetail(a)}
              >
                Xem hồ sơ
                <ArrowUpRight size={15} />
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
                <ArrowRight size={16} />
              </Link>
            ) : undefined
          }
        />
      )}

      {!lecturer && (
        <div className="app-bottom-grid">
          <section className="panel app-readiness-panel">
            <div className="section-title">
              <div>
                <div className="eyebrow">HÀNH TRÌNH HỌC THUẬT TẠI UIT</div>
                <h2>Tiến độ hoàn thiện hồ sơ sinh viên</h2>
              </div>
              <span className="match-pill">
                Đạt {overallReadiness}% mức sẵn sàng
              </span>
            </div>

            <div className="readiness-subboxes">
              <div className="readiness-box">
                <span className="stat-icon green">
                  <CheckCircle2 size={17} />
                </span>
                <h3>Hồ sơ cá nhân</h3>
                <p>
                  {personalPercent === 100
                    ? "Bảng điểm GPA, CV học thuật, liên kết cá nhân đã hoàn thiện."
                    : "Bổ sung GPA, giới thiệu bản thân, liên kết GitHub và tải lên CV/Bảng điểm."}
                </p>
                <strong
                  className={
                    personalPercent === 100
                      ? "status-text-green"
                      : "status-text-amber"
                  }
                >
                  {personalPercent === 100
                    ? "Hoàn tất 100%"
                    : `Đã hoàn thiện ${personalPercent}%`}
                </strong>
              </div>

              <div className="readiness-box">
                <span className="stat-icon orange">
                  <FileText size={17} />
                </span>
                <h3>Đề xuất nghiên cứu</h3>
                <p>
                  {applications.length > 0
                    ? `Đã gửi ${applications.length} thư giới thiệu và định hướng nghiên cứu tới phòng lab.`
                    : `Đã cập nhật ${user.skills?.length || 0} kỹ năng & ${user.interests?.length || 0} chủ đề. Chưa gửi đơn ứng tuyển nào.`}
                </p>
                <strong
                  className={
                    proposalPercent === 100
                      ? "status-text-green"
                      : "status-text-amber"
                  }
                >
                  {proposalPercent === 100
                    ? "Hoàn tất 100%"
                    : `Đạt ${proposalPercent}%`}
                </strong>
              </div>

              <div className="readiness-box">
                <span className="stat-icon blue">
                  <Sparkles size={17} />
                </span>
                <h3>Kỹ năng trình bày</h3>
                <p>
                  {hasInterviewOrAccepted
                    ? "Bạn đang trong giai đoạn phỏng vấn hoặc đã được nhận vào phòng lab."
                    : "Sẵn sàng khi bạn có CV đính kèm và được giảng viên mời phỏng vấn chuyên môn."}
                </p>
                <strong className="status-text-indigo">
                  {presentationPercent === 100
                    ? "Hoàn tất 100%"
                    : `Chuẩn bị (${presentationPercent}%)`}
                </strong>
              </div>
            </div>

            <div className="interview-tip-banner">
              <span className="tip-icon-circle">
                <Lightbulb size={18} />
              </span>
              <div className="tip-copy">
                <strong>Gợi ý chuẩn bị phỏng vấn</strong>
                <p>
                  Nêu rõ các thử thách gặp phải trong đồ án môn học tại UIT và
                  cách bạn đã vượt qua bằng dữ liệu thực nghiệm.
                </p>
              </div>
              <Link to="/assistant" className="button secondary small">
                Hỏi Trợ lý AI
              </Link>
            </div>
          </section>

          <aside className="panel app-portfolio-panel">
            <div className="eyebrow">TỆP ĐÍNH KÈM</div>
            <h2>Hồ sơ năng lực (Portfolio)</h2>
            <p className="portfolio-sub">
              Các tệp hiện tại sẽ được đính kèm khi nộp đơn mới. Tải tệp mới không thay đổi đơn đã nộp.
            </p>

            {userDocs.length > 0 ? (
              <div className="portfolio-file-list">
                {userDocs.map((doc) => (
                  <div className="portfolio-file-box" key={doc.id}>
                    <span
                      className={`stat-icon ${doc.kind === "cv" ? "green" : "blue"}`}
                    >
                      <FileText size={16} />
                    </span>
                    <div className="portfolio-file-info">
                      <strong>{doc.filename}</strong>
                      <small>
                        {doc.kind === "cv" ? "CV cá nhân" : "Bảng điểm"} •{" "}
                        {doc.created_at
                          ? `Cập nhật ${dateLabel(doc.created_at)}`
                          : "PDF đã lưu"}
                      </small>
                    </div>
                    <a
                      href={`/api/documents/${doc.id}/download`}
                      target="_blank"
                      rel="noreferrer"
                      className="icon-button"
                      title="Xem tài liệu"
                    >
                      <Eye size={16} />
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div
                className="kanban-empty"
                style={{ marginBottom: 16, padding: "24px 12px" }}
              >
                <FileText size={22} />
                <p>
                  Bạn chưa tải lên CV hoặc Bảng điểm nào. Hãy cập nhật tại trang
                  Hồ sơ của tôi.
                </p>
              </div>
            )}

            <Link to="/profile" className="button secondary full">
              <UploadCloud size={16} />
              {userDocs.length > 0
                ? "Quản lý / Tải lên phiên bản mới"
                : "Tải lên CV & Bảng điểm"}
            </Link>
          </aside>
        </div>
      )}

      {detail && (
        <Modal
          title={lecturer ? detail.student_name : detail.lab_name}
          subtitle={`Hồ sơ #${detail.id} · Nộp ngày ${dateLabel(detail.created_at)}`}
          wide
          onClose={() => setSelected(null)}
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
              <h3>Ứng viên & phòng lab</h3>
              <p>
                <strong>{detail.student_name}</strong> → {detail.lab_name}
              </p>
              <a className="text-link" href={`mailto:${detail.student_email}`}>
                <Mail size={15} />
                {detail.student_email}
              </a>
            </section>
            <section>
              <h3>Kỹ năng & định hướng</h3>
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
                <FileText size={18} />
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
                      <FileText size={17} />
                      {d.filename}
                      <span>{d.kind === "cv" ? "CV" : "Bảng điểm"}</span>
                      <ArrowUpRight size={15} />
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
                <MessageSquareText size={18} />
                Lịch sử xử lý
              </h3>
              <div className="timeline">
                {detail.history?.map((h, i) => (
                  <div key={i}>
                    <span className="timeline-dot" />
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
                      key={s}
                      disabled={busy}
                      className={`button ${s === "rejected" ? "danger-outline" : "primary"}`}
                      onClick={() => void changeStatus(detail, s)}
                    >
                      {busy ? (
                        <LoaderCircle size={16} className="spin" />
                      ) : null}
                      {s === "rejected"
                        ? "Chưa phù hợp"
                        : `Chuyển: ${statusLabel[s]}`}
                      {s !== "rejected" && <ArrowRight size={16} />}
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
