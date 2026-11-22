import { useEffect, useState } from "react";
import {
  Save,
  UploadCloud,
  FileText,
  Download,
  Trash2,
  ShieldCheck,
  LoaderCircle,
  CheckCircle2,
  Eye,
  RefreshCw,
  GraduationCap,
  Lock,
  ExternalLink,
  Plus,
  X,
  History,
  Sparkles,
} from "lucide-react";
import { useApp } from "../App";
import { api, json, errorMessage } from "../api";
import { Notice, initials, dateLabel } from "../components/ui";

const splitTags = (s: string) => [
  ...new Set(
    s
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
  ),
];

export function Profile() {
  const { user, refresh, notify } = useApp();
  const [form, setForm] = useState({
    name: "",
    bio: "",
    gpa: "",
    skills: "",
    interests: "",
    major: "",
    year: "",
    university: "",
    website: "",
    consent_ai: false,
  });
  const [busy, setBusy] = useState(false),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState(""),
    [fileKind, setFileKind] = useState("cv");

  const [addingSkill, setAddingSkill] = useState(false),
    [newSkill, setNewSkill] = useState(""),
    [addingInterest, setAddingInterest] = useState(false),
    [newInterest, setNewInterest] = useState("");

  const resetFormFromUser = () => {
    setForm({
      name: user.name,
      bio: user.bio || "",
      gpa: user.gpa != null ? String(user.gpa) : "",
      skills: (user.skills || []).join(", "),
      interests: (user.interests || []).join(", "),
      major: user.major || "",
      year: user.year != null ? String(user.year) : "",
      university:
        user.university || "Trường ĐH Công nghệ Thông tin - ĐHQG-HCM",
      website: user.website || "",
      consent_ai: user.consent_ai,
    });
  };

  useEffect(() => {
    resetFormFromUser();
  }, [user.id]);

  const field = (name: keyof typeof form, value: string | boolean) =>
    setForm((f) => ({ ...f, [name]: value }));

  const skillList = splitTags(form.skills);
  const interestList = splitTags(form.interests);

  const removeSkill = (sk: string) => {
    field(
      "skills",
      skillList.filter((item) => item !== sk).join(", "),
    );
  };

  const handleAddSkill = () => {
    if (!newSkill.trim()) {
      setAddingSkill(false);
      return;
    }
    const updated = [...new Set([...skillList, ...splitTags(newSkill)])];
    field("skills", updated.join(", "));
    setNewSkill("");
    setAddingSkill(false);
  };

  const removeInterest = (it: string) => {
    field(
      "interests",
      interestList.filter((item) => item !== it).join(", "),
    );
  };

  const handleAddInterest = () => {
    if (!newInterest.trim()) {
      setAddingInterest(false);
      return;
    }
    const updated = [...new Set([...interestList, ...splitTags(newInterest)])];
    field("interests", updated.join(", "));
    setNewInterest("");
    setAddingInterest(false);
  };

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await api(
        "/profile",
        json("PATCH", {
          ...form,
          gpa: form.gpa === "" ? null : Number(form.gpa),
          year: form.year === "" ? null : Number(form.year),
          skills: splitTags(form.skills),
          interests: splitTags(form.interests),
        }),
      );
      await refresh();
      notify("Đã lưu hồ sơ.");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const upload = async (file: File) => {
    setUploading(true);
    setError("");
    if (file.size > 5 * 1024 * 1024) {
      setError("Tài liệu cần nhỏ hơn hoặc bằng 5 MiB.");
      setUploading(false);
      return;
    }
    const body = new FormData();
    body.append("file", file);
    body.append("kind", fileKind);
    try {
      await api("/documents", { method: "POST", body });
      await refresh();
      notify(
        "Đã tải tài liệu lên. Hãy kiểm tra lại hồ sơ trước khi ứng tuyển.",
      );
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  const remove = async (id: number) => {
    try {
      await api(`/documents/${id}`, { method: "DELETE" });
      await refresh();
      notify("Đã xóa tài liệu.");
    } catch (e) {
      notify(errorMessage(e), true);
    }
  };

  const completionChecks = [
    {
      done: Boolean(form.name.trim() && form.university.trim()),
      hint: "Bổ sung tên Trường / Đơn vị đào tạo",
    },
    {
      done: Boolean(
        form.major.trim() &&
          (user.role === "lecturer" || (form.year !== "" && form.gpa !== "")),
      ),
      hint: "Cập nhật Ngành học, Năm học và điểm GPA",
    },
    {
      done: Boolean(form.bio.trim()),
      hint: "Viết giới thiệu bản thân (Research Bio)",
    },
    {
      done: Boolean(form.website.trim()),
      hint: "Thêm liên kết Portfolio / GitHub hoặc Google Scholar",
    },
    {
      done: Boolean(skillList.length > 0 && interestList.length > 0),
      hint: "Thêm ít nhất 1 kỹ năng và 1 chủ đề nghiên cứu",
    },
    {
      done: Boolean(
        user.role === "lecturer" ||
          (user.documents && user.documents.length > 0),
      ),
      hint: "Tải lên CV hoặc bảng điểm PDF (thông tin do bạn cung cấp)",
    },
  ].slice(0, import.meta.env.VITE_HOSTED_DEMO === "true" ? 3 : undefined);
  const doneCount = completionChecks.filter((c) => c.done).length;
  const completionPercent = Math.round(
    (doneCount / completionChecks.length) * 100,
  );
  const nextMissingHint =
    completionChecks.find((c) => !c.done)?.hint ||
    "Hồ sơ học thuật tại UIT của bạn đã hoàn thiện tối đa 100%.";

  const shortName = (form.name || user.name).split(" ").slice(-2).join(" ");
  const gpaNum = Number(form.gpa || user.gpa || 0);
  const gpaRank =
    gpaNum >= 9.0
      ? "Xuất sắc"
      : gpaNum >= 8.0
        ? "Giỏi"
        : gpaNum >= 7.0
          ? "Khá"
          : gpaNum >= 5.0
            ? "Trung bình"
            : "Yếu";

  return (
    <div className="page profile-page">
      <div className="page-heading profile-top-bar">
        <div>
          <div className="eyebrow">
            TÀI KHOẢN CÁ NHÂN › HỒ SƠ NGHIÊN CỨU & MINH CHỨNG UIT
          </div>
          <h1>Hồ sơ của tôi</h1>
        </div>
      </div>

      <div className="profile-layout-grid">
        <aside className="profile-left-column">
          <div className="panel profile-id-card">
            <div className="profile-avatar-wrapper">
              <div className="profile-big-circle">
                {initials(form.name || user.name)}
              </div>
              <span className="avatar-verified-badge" title="Thông tin tự khai">
                <CheckCircle2 size={14} />
              </span>
            </div>

            <h2 className="profile-display-name">{shortName}</h2>
            <p className="profile-display-email">{user.email}</p>

            <div className="profile-student-badge">
              <GraduationCap size={14} />
              <span>
                {user.role === "student"
                  ? `${form.year ? `Sinh viên năm ${form.year}` : "Sinh viên"} • ${form.major || "UIT"}`
                  : "Giảng viên hướng dẫn • UIT"}
              </span>
            </div>

            <div className="profile-metrics-box">
              <div className="metric-col">
                <strong>{String(skillList.length).padStart(2, "0")}</strong>
                <span>Kỹ năng</span>
              </div>
              <div className="metric-col">
                <strong>{String(interestList.length).padStart(2, "0")}</strong>
                <span>Quan tâm</span>
              </div>
              <div className="metric-col">
                <strong>
                  {String(user.documents?.length || 0).padStart(2, "0")}
                </strong>
                <span>Tài liệu</span>
              </div>
            </div>

            <div className="profile-id-footer">
              <span className="id-verified-left">
                <CheckCircle2 size={14} />
                <span>Thông tin tự khai</span>
              </span>
              <strong>LabLink</strong>
            </div>
          </div>

          <div className="profile-security-card">
            <span className="security-shield-box">
              <ShieldCheck size={20} />
            </span>
            <h3>Bạn làm chủ hồ sơ của mình.</h3>
            <p>
              {user.role === "student"
                ? "Giảng viên UIT chỉ xem được toàn bộ thông tin chi tiết và bảng điểm khi bạn chủ động nộp hồ sơ vào phòng lab của họ. Tài liệu chỉ được chia sẻ theo quyền truy cập của đơn chưa rút."
                : "Bạn chỉ có thể truy vấn hồ sơ của các sinh viên đã chủ động ứng tuyển vào phòng lab của mình tại UIT."}
            </p>
            <div className="security-card-foot">
              <span>
                <Lock size={12} /> Bảo mật dữ liệu UIT
              </span>
              <a href="#privacy">
                Điều khoản & Bảo mật
              </a>
            </div>
          </div>

          <div className="panel profile-completion-card">
            <div className="completion-head">
              <strong>Mức độ hoàn thiện hồ sơ</strong>
              <span>{completionPercent}%</span>
            </div>
            <div className="completion-bar">
              <span style={{ width: `${completionPercent}%` }} />
            </div>
            <p>{nextMissingHint}</p>
          </div>
        </aside>

        <form
          className="profile-right-column"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <section className="panel profile-section-card">
            <div className="profile-section-header">
              <div className="section-header-left">
                <span className="section-num-badge">01</span>
                <div>
                  <h2>Thông tin cá nhân & Học vấn</h2>
                  <p>
                    Dữ liệu do bạn tự khai báo; chưa kết nối cổng thông tin đào tạo.
                  </p>
                </div>
              </div>
            </div>

            <div className="profile-grid-2">
              <label>
                <span>
                  Họ và tên <em className="req-star">*</em>
                </span>
                <input
                  value={form.name}
                  onChange={(e) => field("name", e.target.value)}
                  minLength={2}
                  maxLength={120}
                  required
                  autoComplete="name"
                />
              </label>

              <label>
                <span>Trường / Đơn vị đào tạo</span>
                <div className="input-with-right-icon">
                  <input
                    value={form.university}
                    onChange={(e) => field("university", e.target.value)}
                    maxLength={200}
                    placeholder="Trường ĐH Công nghệ Thông tin - ĐHQG-HCM"
                  />
                  <Lock size={14} />
                </div>
              </label>
            </div>

            {user.role === "student" ? (
              <div className="profile-grid-academic">
                <label>
                  <span>Ngành học & Chương trình</span>
                  <input
                    value={form.major}
                    onChange={(e) => field("major", e.target.value)}
                    maxLength={160}
                    placeholder="Kỹ thuật Phần mềm / Khoa học Máy tính"
                  />
                </label>

                <label>
                  <span>Năm học</span>
                  <select
                    aria-label="Năm học"
                    value={form.year}
                    onChange={(e) => field("year", e.target.value)}
                  >
                    <option value="">Chọn năm</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((y) => (
                      <option value={y} key={y}>
                        Năm {y}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>GPA (Thang 10)</span>
                  <div className="gpa-input-box">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="10"
                      value={form.gpa}
                      onChange={(e) => field("gpa", e.target.value)}
                      placeholder="8.50"
                    />
                    <span className="gpa-slash">/ 10</span>
                    {form.gpa !== "" && (
                      <span className="gpa-rank-pill">{gpaRank}</span>
                    )}
                  </div>
                </label>
              </div>
            ) : (
              <label style={{ marginBottom: 16 }}>
                <span>Khoa / Bộ môn phụ trách tại UIT</span>
                <input
                  value={form.major}
                  onChange={(e) => field("major", e.target.value)}
                  maxLength={160}
                  placeholder="Khoa Công nghệ Phần mềm"
                />
              </label>
            )}

            <label className="profile-full-field">
              <span>Liên kết Portfolio / GitHub học thuật</span>
              <div className="portfolio-input-group">
                <span className="url-prefix">https://</span>
                <input
                  type="url"
                  maxLength={500}
                  value={form.website}
                  onChange={(e) => field("website", e.target.value)}
                  placeholder="https://github.com/username"
                />
                {form.website && (
                  <a
                    href={form.website}
                    target="_blank"
                    rel="noreferrer"
                    className="url-ext-btn"
                    title="Mở liên kết"
                  >
                    <ExternalLink size={14} />
                  </a>
                )}
              </div>
            </label>

            <div className="bio-field-wrapper">
              <div className="bio-label-row">
                <span>Giới thiệu bản thân & Định hướng (Research Bio)</span>
                <small>{form.bio.length} / 4000 ký tự</small>
              </div>
              <textarea
                aria-label="Giới thiệu bản thân"
                rows={3}
                maxLength={4000}
                value={form.bio}
                onChange={(e) => field("bio", e.target.value)}
                placeholder="Sinh viên UIT đam mê nghiên cứu Trí tuệ nhân tạo, Kỹ thuật phần mềm và phát triển hệ thống..."
              />
            </div>
          </section>

          <section className="panel profile-section-card">
            <div className="profile-section-header">
              <div className="section-header-left">
                <span className="section-num-badge">02</span>
                <div>
                  <h2>Kỹ năng & Định hướng nghiên cứu</h2>
                  <p>
                    Thông tin tự khai dùng để đối sánh với lĩnh vực nghiên cứu và
                    các tiêu chí cấu hình trên LabLink
                  </p>
                </div>
              </div>
            </div>

            <div className="chip-editor-group">
              <div className="chip-group-head">
                <span className="chip-group-title">
                  KỸ NĂNG & CÔNG NGHỆ THÀNH THẠO ({skillList.length})
                </span>
                <span className="chip-verified-note">
                  Kỹ năng tự khai
                </span>
              </div>

              <div className="interactive-chips-list">
                {skillList.map((sk) => (
                  <span key={sk} className="profile-skill-chip">
                    <i className="chip-dot" />
                    <span>{sk}</span>
                    <button
                      type="button"
                      onClick={() => removeSkill(sk)}
                      aria-label={`Xóa ${sk}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}

                {addingSkill ? (
                  <div className="inline-add-chip-input">
                    <input
                      type="text"
                      autoFocus
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      placeholder="Nhập kỹ năng..."
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddSkill();
                        }
                        if (e.key === "Escape") setAddingSkill(false);
                      }}
                      onBlur={handleAddSkill}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="add-chip-trigger"
                    onClick={() => setAddingSkill(true)}
                  >
                    <Plus size={13} />
                    <span>Thêm kỹ năng</span>
                  </button>
                )}
              </div>
            </div>

            <div className="chip-editor-group" style={{ marginTop: 20 }}>
              <div className="chip-group-head">
                <span className="chip-group-title">
                  CHỦ ĐỀ & LĨNH VỰC NGHIÊN CỨU MONG MUỐN ({interestList.length})
                </span>
              </div>

              <div className="interactive-chips-list">
                {interestList.map((it, idx) => (
                  <span
                    key={it}
                    className={`profile-interest-chip ${idx < 2 ? "interest-mint" : ""}`}
                  >
                    <Sparkles size={12} />
                    <span>{it}</span>
                    <button
                      type="button"
                      onClick={() => removeInterest(it)}
                      aria-label={`Xóa ${it}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}

                {addingInterest ? (
                  <div className="inline-add-chip-input">
                    <input
                      type="text"
                      autoFocus
                      value={newInterest}
                      onChange={(e) => setNewInterest(e.target.value)}
                      placeholder="Nhập chủ đề..."
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddInterest();
                        }
                        if (e.key === "Escape") setAddingInterest(false);
                      }}
                      onBlur={handleAddInterest}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="add-chip-trigger"
                    onClick={() => setAddingInterest(true)}
                  >
                    <Plus size={13} />
                    <span>Thêm chủ đề</span>
                  </button>
                )}
              </div>
            </div>

            <div id="privacy" className="profile-ai-consent-box">
              <div className="consent-top-row">
                <label className="consent-check-label">
                  <input
                    type="checkbox"
                    checked={form.consent_ai}
                    onChange={(e) => field("consent_ai", e.target.checked)}
                  />
                  <strong>
                    Cho phép Trợ lý AI xếp hạng mức độ phù hợp khi tìm phòng lab
                  </strong>
                </label>
                <span className="consent-security-pill">Bảo mật</span>
              </div>
              <p>
                Hệ thống chỉ sử dụng tóm tắt kỹ năng kỹ thuật và chủ đề quan tâm
                để gợi ý các cơ hội nghiên cứu tương thích nhất tại UIT. Thông
                tin cá nhân nhạy cảm, mã số sinh viên và bảng điểm chi tiết hoàn
                toàn không được đưa vào mô hình gợi ý bên ngoài.
              </p>
            </div>
          </section>

          {user.role === "student" && import.meta.env.VITE_HOSTED_DEMO !== "true" && (
            <section className="panel profile-section-card">
              <div className="profile-section-header">
                <div className="section-header-left">
                  <span className="section-num-badge">03</span>
                  <div>
                    <h2>CV & Bảng điểm</h2>
                    <p>
                      Tài liệu bạn cung cấp (PDF, tối đa 5 MB; LabLink chưa xác minh nội dung)
                    </p>
                  </div>
                </div>
                <div className="doc-kind-selector">
                  <select
                    aria-label="Loại tài liệu tải lên"
                    value={fileKind}
                    onChange={(e) => setFileKind(e.target.value)}
                  >
                    <option value="cv">Loại: CV cá nhân (PDF)</option>
                    <option value="transcript">
                      Loại: Bảng điểm do bạn tải lên (PDF)
                    </option>
                  </select>
                </div>
              </div>

              <label
                className={`profile-dropzone ${uploading ? "uploading" : ""}`}
              >
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void upload(file);
                    e.target.value = "";
                  }}
                />
                <span className="dropzone-icon-circle">
                  {uploading ? (
                    <LoaderCircle className="spin" size={22} />
                  ) : (
                    <UploadCloud size={22} />
                  )}
                </span>
                <div className="dropzone-title">
                  {uploading ? (
                    <strong>Đang đọc và lưu tài liệu lên hệ thống…</strong>
                  ) : (
                    <>
                      <strong>Kéo thả tệp PDF tại đây hoặc </strong>
                      <span className="dropzone-browse-link">
                        Duyệt từ thiết bị
                      </span>
                    </>
                  )}
                </div>
                <small>
                  Chọn loại tài liệu trước khi tải: CV hoặc Bảng điểm (Max 5 MiB)
                </small>
              </label>

              <div className="saved-docs-section">
                <span className="saved-docs-heading">
                  TÀI LIỆU ĐÃ LƯU TRONG HỆ THỐNG (
                  {String(user.documents?.length || 0).padStart(2, "0")})
                </span>

                <div className="saved-docs-list">
                  {user.documents?.map((d) => (
                    <div className="saved-doc-item" key={d.id}>
                      <div
                        className={`saved-doc-icon ${d.kind === "cv" ? "doc-cv" : "doc-transcript"}`}
                      >
                        <FileText size={18} />
                      </div>
                      <div className="saved-doc-info">
                        <div className="saved-doc-title-row">
                          <strong>{d.filename}</strong>
                          {d.kind === "cv" ? (
                            <span className="doc-verified-pill">
                              <CheckCircle2 size={11} /> Đã tải lên
                            </span>
                          ) : (
                            <>
                              {form.gpa !== "" && (
                                <span className="doc-gpa-pill">
                                  GPA {Number(form.gpa).toFixed(2)}
                                </span>
                              )}
                              <span className="doc-stamp-pill">Chưa xác minh</span>
                            </>
                          )}
                        </div>
                        <small>
                          PDF •{" "}
                          {d.created_at
                            ? `Cập nhật ngày ${dateLabel(d.created_at)} bởi ${shortName}`
                            : `Đã lưu trong hồ sơ của ${shortName}`}
                        </small>
                      </div>
                      <div className="saved-doc-actions">
                        <a
                          className="icon-button"
                          href={`/api/documents/${d.id}/download`}
                          target="_blank"
                          rel="noreferrer"
                          title="Xem tài liệu"
                        >
                          <Eye size={16} />
                        </a>
                        <a
                          className="icon-button"
                          href={`/api/documents/${d.id}/download`}
                          download
                          title="Tải xuống"
                        >
                          <Download size={16} />
                        </a>
                        <button
                          type="button"
                          className="icon-button delete-button"
                          onClick={() => void remove(d.id)}
                          title="Xóa tài liệu"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {error && <Notice error>{error}</Notice>}

          <div className="panel profile-save-bar">
            <div className="save-bar-left">
              <History size={16} />
              <span>
                Các thay đổi sẽ được lưu vào hệ thống máy chủ nghiên cứu UIT
              </span>
            </div>
            <div className="save-bar-actions">
              <button
                type="button"
                className="button secondary"
                onClick={resetFormFromUser}
              >
                Hủy bỏ
              </button>
              <button type="submit" disabled={busy} className="button primary">
                {busy ? (
                  <LoaderCircle size={16} className="spin" />
                ) : (
                  <Save size={16} />
                )}
                <span>Lưu thay đổi hồ sơ</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
