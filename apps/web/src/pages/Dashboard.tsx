import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  FlaskConical,
  FileText,
  CalendarDays,
  CircleCheck,
  Sparkles,
  Check,
  Clock3,
  Upload,
  UserCheck,
} from "lucide-react";
import { useApp } from "../App";
import { LabCard, Status, statusLabel, dateLabel, Empty, StatSkeleton, RetryBanner } from "../components/ui";

export function Dashboard() {
  const { user, labs, applications, matches, favorites, toggleFavorite, metrics, loading, dataError, refresh } =
    useApp();
  const navigate = useNavigate();
  const lecturer = user.role === "lecturer";
  const [tableFilter, setTableFilter] = useState<"all" | "active">("all");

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
          ? `Tự khai · GPA ${user.gpa.toFixed(2)}/10`
          : "Chưa cập nhật GPA · Bấm để bổ sung",
      done: hasPersonal,
    },
    {
      label: "Kỹ năng & Hướng nghiên cứu",
      sub: hasSkillsAndInterests
        ? `${user.skills.length} kỹ năng công nghệ · ${user.interests.length} chủ đề quan tâm`
        : "Chưa cập nhật đủ kỹ năng và chủ đề",
      done: hasSkillsAndInterests,
    },
    {
      label: "CV Nghiên cứu học thuật",
      sub: cvDoc ? cvDoc.filename : "Chưa tải lên · Bấm để thêm tệp PDF",
      done: Boolean(cvDoc),
    },
    {
      label: "Bảng điểm (do bạn tải lên)",
      sub: transcriptDoc
        ? transcriptDoc.filename
        : "Chưa tải lên · Bấm để thêm tệp PDF",
      done: Boolean(transcriptDoc),
    },
  ].slice(0, import.meta.env.VITE_HOSTED_DEMO === "true" ? 2 : undefined);

  const completedSteps = steps.filter((s) => s.done).length;
  const remainingSteps = steps.length - completedSteps;
  const percent = Math.round((completedSteps / steps.length) * 100);

  const ranked = [...labs].sort(
    (a, b) =>
      (matches.find((m) => m.lab_id === b.id)?.score || 0) -
      (matches.find((m) => m.lab_id === a.id)?.score || 0),
  );

  const topMatchScore = matches.length ? Math.round(Math.max(...matches.map((m) => m.score))) : null;
  const skillMatchPercent = percent;
  const gpaMatchPercent = user.gpa != null ? Math.round((user.gpa / 10) * 100) : 0;

  const openLabsCount = labs.filter((l) =>
    lecturer ? l.owner_id === user.id : l.is_open,
  ).length;

  const interviewCount = applications.filter(
    (a) => a.status === "interview",
  ).length;
  const acceptedApps = applications.filter((a) => a.status === "accepted");

  const stats = [
    {
      label: lecturer ? "Phòng lab của bạn" : "Phòng lab đang mở",
      value: String(openLabsCount).padStart(2, "0"),
      badge: lecturer ? "đang quản lý" : "đang mở",
      badgeTone: "green",
      icon: FlaskConical,
      hint: lecturer
        ? `${openLabsCount} nhóm nghiên cứu do bạn quản lý`
        : `${openLabsCount} lab tại UIT đang mở nhận hồ sơ`,
      dot: true,
      tone: "green",
    },
    {
      label: lecturer ? "Hồ sơ nhận được" : "Hồ sơ đã ứng tuyển",
      value: String(metrics?.total_applications ?? applications.length).padStart(2, "0"),
      badge: "hồ sơ",
      badgeTone: "muted",
      icon: FileText,
      hint: lecturer
        ? "Ứng viên trong các lab của bạn"
        : "Theo dõi tiến độ nộp xét tuyển",
      clock: true,
      tone: "blue",
    },
    {
      label: "Đang phỏng vấn",
      value: String(interviewCount).padStart(2, "0"),
      badge: interviewCount > 0 ? "đang xử lý" : "chưa có",
      badgeTone: "orange",
      icon: CalendarDays,
      hint:
        interviewCount > 0
          ? `Có ${interviewCount} hồ sơ ở bước phỏng vấn`
          : "Chủ động chuẩn bị cho bước tiếp theo",
      tone: "orange",
    },
    {
      label: "Đã chấp nhận",
      value: String(acceptedApps.length).padStart(2, "0"),
      badge: acceptedApps.length > 0 ? "Đã cập nhật" : "Đang chờ",
      badgeTone: "purple",
      icon: CircleCheck,
      hint:
        acceptedApps.length > 0
          ? acceptedApps[0].lab_name
          : "Một khởi đầu cho hành trình mới",
      tone: "purple",
    },
  ];

  const topSkills = user.skills?.length
    ? user.skills.slice(0, 2).join(", ")
    : "Chưa cập nhật kỹ năng";

  const bestLab = ranked[0];

  const filteredApplications = [...applications]
    .filter((a) =>
      tableFilter === "all"
        ? true
        : ["submitted", "reviewing", "interview"].includes(a.status),
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 4);

  if (loading && !labs.length) {
    return <div className="page" role="status" aria-label="Đang tải dữ liệu"><StatSkeleton /><StatSkeleton /><span>Đang tải dữ liệu…</span></div>;
  }

  return (
    <div className="page dashboard">
      {dataError && <RetryBanner error={dataError} onRetry={() => { void refresh().catch(() => {}); }} />}
      <div className="page-heading">
        <div>
          <div className="eyebrow">GÓC NHÌN TỔNG QUAN</div>
          <h1>
            Chào {user.name.split(" ").slice(-2).join(" ")},
            <span className="greeting-wave"> ✳</span>
          </h1>
          <p>
            {lecturer
              ? "Cùng tìm những cộng sự sinh viên UIT cho ý tưởng nghiên cứu tiếp theo."
              : "Hành trình nghiên cứu khoa học tại UIT của bạn bắt đầu từ đây."}
          </p>
        </div>
        <div className="heading-actions-group">
          {!lecturer && (
            <div className="cv-mini-pill">
              <span className="cv-mini-ring">{percent}%</span>
              <div>
                <strong>
                  {import.meta.env.VITE_HOSTED_DEMO === "true"
                    ? "Độ hoàn thiện hồ sơ"
                    : "Độ hoàn thiện CV"}
                </strong>
                <small>
                  {remainingSteps > 0
                    ? `Còn ${remainingSteps} mục chưa nộp`
                    : "Đã hoàn tất 100%"}
                </small>
              </div>
            </div>
          )}
          <Link
            className="button primary"
            to={lecturer ? "/manage" : "/profile"}
          >
            <UserCheck size={16} />
            {lecturer ? "Quản lý phòng lab" : "Cập nhật hồ sơ"}
          </Link>
        </div>
      </div>

      <section className="welcome-banner">
        <div className="welcome-copy">
          <div className="banner-label">
            <span />
            KẾT NỐI TIỀM NĂNG, MỞ LỐI NGHIÊN CỨU TẠI UIT
          </div>
          <h2>
            {lecturer ? (
              <>
                Tìm cộng sự phù hợp.
                <br />
                Cùng làm điều ý nghĩa.
              </>
            ) : (
              <>
                Đúng phòng lab.
                <br />
                Đúng hướng phát triển.
              </>
            )}
          </h2>
          <p>
            {lecturer
              ? "Từ hồ sơ đến phỏng vấn, một quy trình gọn gàng để giảng viên UIT dành trọn thời gian cho nghiên cứu chuyên sâu."
              : `Khám phá ${labs.length || "các"} nhóm nghiên cứu & phòng thí nghiệm trọng điểm về AI, Data Science, Phần mềm và Hệ thống tại Trường ĐH Công nghệ Thông tin (UIT) - ĐHQG-HCM.`}
          </p>
          <div className="banner-actions">
            <Link
              to={lecturer ? "/applications" : "/explore"}
              className="button lime"
            >
              <span>
                {lecturer ? "Xem hồ sơ ứng tuyển" : "Khám phá phòng lab ngay"}
              </span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/assistant" className="button glass-dark">
              <Sparkles size={16} />
              <span>Hỏi LabLink Assistant</span>
            </Link>
          </div>
        </div>

        {!lecturer && <div className="matching-engine-card">
          <div className="engine-head">
            <div className="engine-title">
              <span className="engine-icon">
                <Sparkles size={18} />
              </span>
              <div>
                <small>UIT Lab Matching Engine</small>
                <strong>
                  {topMatchScore != null && topMatchScore >= 80
                    ? "Độ tương thích cao"
                    : "Gợi ý từ hồ sơ hiện tại"}
                </strong>
              </div>
            </div>
            <span className="match-pill">{topMatchScore != null ? `Điểm gợi ý ${topMatchScore}/100` : "Chưa có điểm đối sánh"}</span>
          </div>

          <div className="engine-metric">
            <div className="engine-metric-row">
              <span>Mức độ hoàn thiện hồ sơ LabLink</span>
              <strong>{skillMatchPercent}%</strong>
            </div>
            <div className="engine-bar">
              <span style={{ width: `${skillMatchPercent}%` }} />
            </div>
          </div>

          <div className="engine-metric">
            <div className="engine-metric-row">
              <span>
                GPA tự khai (thang 10)
              </span>
              <strong>{user.gpa != null ? `${user.gpa.toFixed(2)} / 10` : "Chưa khai"}</strong>
            </div>
            <div className="engine-bar">
              <span style={{ width: `${gpaMatchPercent}%` }} />
            </div>
          </div>

          <div className="engine-foot">
            <span className="engine-foot-left">
              <Sparkles size={13} />
              <span>{openLabsCount} lab đang mở nhận hồ sơ trên LabLink</span>
            </span>
            <span className="engine-priority-tag">Gợi ý tham khảo</span>
          </div>
        </div>}
      </section>

      <section className="stats-grid" aria-label="Số liệu tổng quan">
        {stats.map((s) => (
          <button
            className="stat-card"
            key={s.label}
            onClick={() =>
              navigate(
                s.label.includes("lab") || s.label.includes("Lab")
                  ? lecturer
                    ? "/manage"
                    : "/explore"
                  : "/applications",
              )
            }
          >
            <div className="stat-top">
              <span>{s.label}</span>
              <span className={`stat-icon ${s.tone}`}>
                <s.icon size={17} strokeWidth={1.8} />
              </span>
            </div>
            <div className="stat-value-row">
              <strong>{s.value}</strong>
              <span className={`stat-badge stat-badge-${s.badgeTone}`}>
                {s.badge}
              </span>
            </div>
            <small className="stat-hint">
              {s.dot && <i className="stat-dot" />}
              {s.clock && <Clock3 size={12} />}
              <span>{s.hint}</span>
            </small>
          </button>
        ))}
      </section>

      <div className="dashboard-grid">
        <section className="recommendations">
          <div className="section-title">
            <div>
              <h2>
                {lecturer ? "Khám phá cộng đồng lab UIT" : "Có thể bạn sẽ hứng thú"}
                <span className="subtle-spark"> ✳</span>
              </h2>
              <p>
                {lecturer
                  ? "Các hướng nghiên cứu đang hoạt động tại Trường ĐH Công nghệ Thông tin."
                  : `Gợi ý dựa trên kỹ năng ${topSkills}${user.gpa != null ? ` và GPA ${user.gpa.toFixed(2)}` : ""} của bạn`}
              </p>
            </div>
            <Link to="/explore">
              Xem tất cả {labs.length} lab
              <ArrowRight size={15} />
            </Link>
          </div>
          <div className="lab-grid dashboard-labs">
            {ranked.slice(0, 2).map((lab, i) => (
              <LabCard
                key={lab.id}
                lab={lab}
                index={i}
                layout="row"
                match={matches.find((m) => m.lab_id === lab.id)}
                saved={favorites.includes(lab.id)}
                onSave={() => toggleFavorite(lab.id)}
                onOpen={() => navigate(`/explore?lab=${lab.id}`)}
              />
            ))}
          </div>
          {!labs.length && (
            <Empty
              title="Chưa có phòng lab"
              text="Các phòng lab sẽ xuất hiện sau khi được tạo."
            />
          )}
        </section>

        <aside className="dashboard-side-stack">
          <div className="profile-widget">
            <div className="profile-widget-head">
              <span className="eyebrow">
                {lecturer ? "QUY TRÌNH TUYỂN CHỌN" : "HỒ SƠ CỦA BẠN"}
              </span>
              <span className="match-pill">{percent}% Hoàn thành</span>
            </div>

            <div className="profile-ring-box">
              <div className="ring-circle">{percent}%</div>
              <div>
                <strong>Mức độ hoàn thiện</strong>
                <p>
                  Mức hoàn thiện phản ánh các mục đã khai báo, không bảo đảm kết quả tuyển chọn.
                </p>
              </div>
            </div>

            <div className="checklist">
              {steps.map((s) => (
                <div
                  key={s.label}
                  className={`checklist-item ${!s.done ? "pending" : ""}`}
                >
                  <span className={s.done ? "check done" : "check pending-dot"}>
                    {s.done && <Check size={11} />}
                  </span>
                  <div className="checklist-copy">
                    <strong>{s.label}</strong>
                    <small>{s.sub}</small>
                  </div>
                  {!s.done && <Upload size={14} className="upload-hint-icon" />}
                </div>
              ))}
            </div>

            <Link
              to={lecturer ? "/applications" : "/profile"}
              className="button primary full"
            >
              <span>
                {lecturer
                  ? "Mở bảng tuyển chọn"
                  : remainingSteps > 0
                    ? `Hoàn thiện hồ sơ (còn ${remainingSteps} bước)`
                    : "Cập nhật hồ sơ của bạn"}
              </span>
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="advisor-mini-card">
            <div className="advisor-mini-head">
              <span className="stat-icon green">
                <Sparkles size={16} />
              </span>
              <div>
                <strong>LabLink AI Advisor</strong>
                <small>Trợ lý định hướng nghiên cứu UIT</small>
              </div>
            </div>
            <p>
              {bestLab
                ? `Tham khảo ${bestLab.name} (${bestLab.lecturer_name}) và đối chiếu yêu cầu trước khi ứng tuyển.`
                : `"Hãy cập nhật kỹ năng và định hướng nghiên cứu để AI gợi ý phòng lab tại UIT phù hợp nhất cho bạn."`}
            </p>
            <div className="advisor-mini-foot">
              <Link to="/assistant" className="text-link">
                Tự động gợi ý đề tài
              </Link>
              <Link to="/assistant" className="advisor-chat-link">
                Chat ngay <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <section className="panel activity-panel">
        <div className="section-title">
          <div>
            <h2>{lecturer ? "Ứng viên gần đây" : "Hành trình ứng tuyển"}</h2>
            <p>
              Cập nhật tiến độ xét duyệt trực tiếp từ các phòng Lab thuộc UIT
            </p>
          </div>
          <div className="table-filter-bar">
            <span>Bộ lọc:</span>
            <div className="segmented">
              <button
                className={tableFilter === "all" ? "active" : ""}
                onClick={() => setTableFilter("all")}
              >
                Tất cả ({applications.length})
              </button>
              <button
                className={tableFilter === "active" ? "active" : ""}
                onClick={() => setTableFilter("active")}
              >
                Đang duyệt
              </button>
            </div>
          </div>
        </div>
        {filteredApplications.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{lecturer ? "ỨNG VIÊN & LAB" : "PHÒNG LAB & ĐỀ TÀI"}</th>
                  <th>NGÀY NỘP</th>
                  <th>VÒNG HIỆN TẠI</th>
                  <th>TRẠNG THÁI</th>
                  <th>THAO TÁC</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplications.map((a, idx) => {
                  const codes = ["AI", "SE", "IoT", "IS"];
                  const badgeCode = codes[idx % codes.length];
                  const stageName =
                    a.status === "interview"
                      ? "Phỏng vấn chuyên môn"
                      : a.status === "accepted"
                        ? "Đã chấp nhận"
                        : statusLabel[a.status];
                  return (
                    <tr key={a.id}>
                      <td>
                        <div className="table-lab-cell">
                          <span className={`table-lab-badge tone-${idx % 4}`}>
                            {badgeCode}
                          </span>
                          <div>
                            <strong>
                              {lecturer ? a.student_name : a.lab_name}
                            </strong>
                            <small>
                              {lecturer
                                ? a.lab_name
                                : `Đề tài: ${a.student_interests?.[0] || "Nghiên cứu chuyên sâu tại UIT"}`}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>{dateLabel(a.created_at)}</td>
                      <td>
                        <span
                          className={
                            a.status === "accepted" ? "stage-accepted-text" : ""
                          }
                        >
                          {stageName}
                        </span>
                      </td>
                      <td>
                        <Status status={a.status} />
                      </td>
                      <td>
                        <Link
                          className="button secondary small"
                          to="/applications"
                        >
                          Chi tiết ›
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
            title="Câu chuyện của bạn đang chờ được viết"
            text="Khám phá một lab tại UIT phù hợp và gửi hồ sơ đầu tiên."
            action={
              <Link to="/explore" className="button secondary">
                Khám phá ngay
                <ArrowRight size={16} />
              </Link>
            }
          />
        )}
      </section>
    </div>
  );
}
