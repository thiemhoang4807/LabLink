import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { useApp } from "../App";
import {
  LabCard,
  Status,
  statusLabel,
  dateLabel,
  Empty,
  StatSkeleton,
  RetryBanner,
} from "../components/ui";

export function Dashboard() {
  const {
    user,
    labs,
    applications,
    matches,
    favorites,
    toggleFavorite,
    metrics,
    loading,
    dataError,
    refresh,
  } = useApp();
  const navigate = useNavigate();
  const lecturer = user.role === "lecturer";
  const [tableFilter, setTableFilter] = useState<"all" | "active">("all");

  const shortName = user.name.trim().split(/\s+/).slice(-2).join(" ");

  const cvDoc = user.documents?.find((d) => d.kind === "cv");
  const transcriptDoc = user.documents?.find((d) => d.kind === "transcript");
  const hasPersonal = Boolean(user.name && (user.gpa != null || user.bio));
  const hasSkillsAndInterests = Boolean(
    user.skills?.length && user.interests?.length,
  );

  const steps = [
    {
      label: "Thông tin cá nhân & GPA",
      sub:
        user.gpa != null
          ? `GPA ${user.gpa.toFixed(2)}/10`
          : "Chưa cập nhật GPA",
      done: hasPersonal,
    },
    {
      label: "Kỹ năng & Hướng nghiên cứu",
      sub: hasSkillsAndInterests
        ? `${user.skills.length} kỹ năng · ${user.interests.length} chủ đề`
        : "Chưa đủ kỹ năng và chủ đề",
      done: hasSkillsAndInterests,
    },
    {
      label: "CV nghiên cứu học thuật",
      sub: cvDoc ? cvDoc.filename : "Chưa tải tệp PDF",
      done: Boolean(cvDoc),
    },
    {
      label: "Bảng điểm học tập",
      sub: transcriptDoc ? transcriptDoc.filename : "Chưa tải tệp PDF",
      done: Boolean(transcriptDoc),
    },
  ].slice(0, import.meta.env.VITE_HOSTED_DEMO === "true" ? 2 : undefined);

  const completedSteps = steps.filter((s) => s.done).length;
  const remainingSteps = steps.length - completedSteps;
  const percent = Math.round((completedSteps / steps.length) * 100);

  const ranked = lecturer
    ? [...labs].sort(
        (a, b) => Number(b.owner_id === user.id) - Number(a.owner_id === user.id),
      )
    : [...labs].sort(
        (a, b) =>
          (matches.find((m) => m.lab_id === b.id)?.score || 0) -
          (matches.find((m) => m.lab_id === a.id)?.score || 0),
      );

  const ownedLabs = labs.filter((l) => l.owner_id === user.id);
  const ownedOpenCount = ownedLabs.filter((l) => l.is_open).length;
  const ownedCapacity = ownedLabs
    .filter((l) => l.is_open)
    .reduce((sum, l) => sum + l.capacity, 0);

  const openLabsCount = lecturer
    ? ownedLabs.length
    : labs.filter((l) => l.is_open).length;

  const submittedCount = applications.filter(
    (a) => a.status === "submitted",
  ).length;
  const reviewingCount = applications.filter(
    (a) => a.status === "reviewing",
  ).length;
  const interviewCount = applications.filter(
    (a) => a.status === "interview",
  ).length;
  const acceptedApps = applications.filter((a) => a.status === "accepted");
  const activeAppsCount = submittedCount + reviewingCount + interviewCount;
  const totalAppsCount = metrics?.total_applications ?? applications.length;
  const barScaleBase = Math.max(1, applications.length);

  const lecturerStages = [
    {
      key: "submitted",
      label: "Đã nộp mới",
      count: submittedCount,
      tone: "carbon",
    },
    {
      key: "reviewing",
      label: "Đang duyệt CV",
      count: reviewingCount,
      tone: "amber",
    },
    {
      key: "interview",
      label: "Phỏng vấn",
      count: interviewCount,
      tone: "accent",
    },
    {
      key: "accepted",
      label: "Đã chấp nhận",
      count: acceptedApps.length,
      tone: "success",
    },
  ] as const;

  const stats = [
    {
      label: lecturer ? "Phòng lab của bạn" : "Phòng lab đang mở",
      value: String(openLabsCount),
      context: lecturer
        ? `${ownedOpenCount} đang mở nhận hồ sơ`
        : `trên ${labs.length} nhóm tại UIT`,
      to: lecturer ? "/manage" : "/explore",
    },
    {
      label: lecturer ? "Hồ sơ nhận được" : "Hồ sơ đã ứng tuyển",
      value: String(totalAppsCount),
      context: lecturer
        ? `${submittedCount} hồ sơ chờ duyệt đầu vào`
        : `${activeAppsCount} hồ sơ đang theo dõi`,
      to: "/applications",
    },
    {
      label: "Đang phỏng vấn",
      value: String(interviewCount),
      context: "vòng trao đổi chuyên môn",
      to: "/applications",
    },
    {
      label: "Đã chấp nhận",
      value: String(acceptedApps.length),
      context: "đã xác nhận tiếp nhận",
      to: "/applications",
    },
  ];

  const topSkills = user.skills?.length
    ? user.skills.slice(0, 2).join(", ")
    : "";

  const filteredApplications = [...applications]
    .filter((a) =>
      tableFilter === "all"
        ? true
        : ["submitted", "reviewing", "interview"].includes(a.status),
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 4);

  if (loading && !labs.length) {
    return (
      <div className="page dashboard" role="status" aria-label="Đang tải dữ liệu">
        <div className="stats-grid">
          <StatSkeleton />
          <StatSkeleton />
          <StatSkeleton />
          <StatSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="page dashboard">
      {dataError && (
        <RetryBanner
          error={dataError}
          onRetry={() => {
            void refresh().catch(() => {});
          }}
        />
      )}

      <header className="page-heading">
        <div>
          <h1>Chào {shortName}</h1>
          <p>
            {lecturer
              ? "Quản lý nhóm nghiên cứu và theo dõi hồ sơ ứng tuyển tại UIT."
              : "Theo dõi hồ sơ ứng tuyển và tìm phòng lab phù hợp tại UIT."}
          </p>
        </div>
        <div className="heading-actions-group">
          <Link
            className="button secondary"
            to={lecturer ? "/applications" : "/explore"}
          >
            {lecturer ? "Xem ứng tuyển" : "Khám phá phòng lab"}
          </Link>
          <Link
            className="button primary"
            to={lecturer ? "/manage" : "/profile"}
          >
            {lecturer ? "Quản lý phòng lab" : "Cập nhật hồ sơ"}
          </Link>
        </div>
      </header>

      <section className="stats-grid" aria-label="Số liệu tổng quan">
        {stats.map((s, idx) => (
          <button
            type="button"
            className={`stat-card ${idx === 0 ? "stat-card-featured" : ""}`}
            key={s.label}
            onClick={() => navigate(s.to)}
          >
            <div className="stat-card-top">
              <span className="stat-label">{s.label}</span>
              <ArrowUpRight size={15} className="stat-arrow" aria-hidden="true" />
            </div>
            <div className="stat-value-group">
              <strong className="stat-value tabular-num">{s.value}</strong>
              <span className="stat-context">{s.context}</span>
            </div>
          </button>
        ))}
      </section>

      <div className="dashboard-grid">
        <section className="recommendations">
          <div className="section-title">
            <div>
              <h2>{lecturer ? "Phòng lab tại UIT" : "Phòng lab phù hợp"}</h2>
              <p>
                {lecturer
                  ? "Nhóm nghiên cứu bạn phụ trách và các đơn vị đang hoạt động."
                  : topSkills
                    ? `Gợi ý theo kỹ năng ${topSkills}${user.gpa != null ? ` và GPA ${user.gpa.toFixed(2)}` : ""}.`
                    : "Các phòng lab gợi ý theo hồ sơ hiện tại của bạn."}
              </p>
            </div>
            <Link to="/explore" className="text-link">
              <span>Xem tất cả {labs.length} lab</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="lab-grid dashboard-labs">
            {ranked.slice(0, 2).map((lab, i) => {
              const activeApp = !lecturer
                ? applications.find(
                    (a) =>
                      a.lab_id === lab.id &&
                      !["withdrawn", "rejected"].includes(a.status),
                  )
                : undefined;
              return (
                <LabCard
                  key={lab.id}
                  lab={lab}
                  index={i}
                  layout="row"
                  match={matches.find((m) => m.lab_id === lab.id)}
                  saved={favorites.includes(lab.id)}
                  hideApply={lecturer}
                  isOwned={lecturer && lab.owner_id === user.id}
                  applicationStatus={activeApp?.status}
                  onSave={() => toggleFavorite(lab.id)}
                  onOpen={() =>
                    lecturer && lab.owner_id === user.id
                      ? navigate("/manage")
                      : navigate(`/explore?lab=${lab.id}`)
                  }
                />
              );
            })}
          </div>

          {!labs.length && (
            <Empty
              title="Chưa có phòng lab"
              text="Các phòng lab sẽ xuất hiện sau khi được tạo."
            />
          )}
        </section>

        <aside className="dashboard-side-stack">
          {lecturer ? (
            <div className="panel profile-widget">
              <div className="profile-widget-head">
                <h3>Tiến độ tuyển chọn</h3>
                <span className="profile-percent mono-meta tabular-num">
                  {activeAppsCount}/{applications.length}
                </span>
              </div>

              <div className="profile-widget-body">
                <div className="pipeline-mini-list">
                  {lecturerStages.map((stage) => (
                    <div className="pipeline-mini-row" key={stage.key}>
                      <div className="pipeline-mini-meta">
                        <span>{stage.label}</span>
                        <strong className="tabular-num">{stage.count}</strong>
                      </div>
                      <div className="pipeline-mini-track" aria-hidden="true">
                        <span
                          className={`pipeline-mini-fill tone-${stage.tone}`}
                          style={{
                            transform: `scaleX(${stage.count / barScaleBase})`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <p className="pipeline-mini-summary tabular-num">
                  {ownedLabs.length > 0
                    ? `${ownedOpenCount}/${ownedLabs.length} lab đang mở · Tổng ${ownedCapacity} chỉ tiêu`
                    : "Chưa có phòng lab nào được tạo."}
                </p>

                <Link to="/applications" className="button primary full">
                  Mở bảng tuyển chọn
                </Link>
              </div>
            </div>
          ) : (
            <div className="panel profile-widget">
              <div className="profile-widget-head">
                <h3>Hoàn thiện hồ sơ</h3>
                <span className="profile-percent mono-meta tabular-num">
                  {percent}%
                </span>
              </div>

              <div className="profile-widget-body">
                <div
                  className="profile-progress-track"
                  role="progressbar"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Mức độ hoàn thiện hồ sơ"
                >
                  <span
                    className="profile-progress-fill"
                    style={{ transform: `scaleX(${percent / 100})` }}
                  />
                </div>

                <div className="checklist">
                  {steps.map((s) => (
                    <div
                      key={s.label}
                      className={`checklist-item ${s.done ? "is-done" : "pending"}`}
                    >
                      <span
                        className={`check ${s.done ? "done" : "pending-dot"}`}
                        aria-hidden="true"
                      >
                        {s.done && <Check size={11} strokeWidth={2.5} />}
                      </span>
                      <div className="checklist-copy">
                        <strong>{s.label}</strong>
                        <small>{s.sub}</small>
                      </div>
                    </div>
                  ))}
                </div>

                <Link to="/profile" className="button primary full">
                  {remainingSteps > 0
                    ? `Hoàn thiện hồ sơ (còn ${remainingSteps})`
                    : "Cập nhật hồ sơ"}
                </Link>
              </div>
            </div>
          )}
        </aside>
      </div>

      <section className="panel activity-panel">
        <div className="section-title">
          <div>
            <h2>{lecturer ? "Ứng viên gần đây" : "Hồ sơ gần đây"}</h2>
            <p>
              {lecturer
                ? "Danh sách hồ sơ mới nhất gửi tới các phòng lab."
                : "Tiến độ xét duyệt từ các phòng lab tại UIT."}
            </p>
          </div>
          <div className="segmented" role="group" aria-label="Lọc hồ sơ gần đây">
            <button
              type="button"
              className={tableFilter === "all" ? "active" : ""}
              onClick={() => setTableFilter("all")}
            >
              Tất cả ({applications.length})
            </button>
            <button
              type="button"
              className={tableFilter === "active" ? "active" : ""}
              onClick={() => setTableFilter("active")}
            >
              Đang duyệt
            </button>
          </div>
        </div>

        {filteredApplications.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{lecturer ? "Ứng viên & Lab" : "Phòng lab & Đề tài"}</th>
                  <th>Ngày nộp</th>
                  <th>Vòng hiện tại</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplications.map((a) => {
                  const stageName =
                    a.status === "interview"
                      ? "Phỏng vấn chuyên môn"
                      : statusLabel[a.status];
                  return (
                    <tr key={a.id}>
                      <td>
                        <div className="table-primary-cell">
                          <strong>{lecturer ? a.student_name : a.lab_name}</strong>
                          <small>
                            {lecturer
                              ? a.lab_name
                              : a.student_interests?.[0] || "Nghiên cứu tại UIT"}
                          </small>
                        </div>
                      </td>
                      <td className="tabular-num">{dateLabel(a.created_at)}</td>
                      <td>{stageName}</td>
                      <td>
                        <Status status={a.status} />
                      </td>
                      <td>
                        <Link
                          className="button secondary small"
                          to={`/applications?app=${a.id}`}
                        >
                          Chi tiết
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="Chưa có hồ sơ nào"
            text={
              lecturer
                ? "Hồ sơ sinh viên nộp vào phòng lab của bạn sẽ hiển thị tại đây."
                : "Khám phá một phòng lab phù hợp tại UIT và gửi hồ sơ đầu tiên."
            }
            action={
              !lecturer ? (
                <Link to="/explore" className="button secondary">
                  Khám phá phòng lab
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              ) : undefined
            }
          />
        )}
      </section>
    </div>
  );
}
