import { useEffect, useState } from "react";
import {
  Save,
  UploadCloud,
  FileText,
  Download,
  Trash2,
  ShieldCheck,
  LoaderCircle,
  Eye,
  ExternalLink,
  Plus,
  X,
  Globe,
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
    [dragging, setDragging] = useState(false),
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

  const isDirty =
    form.name.trim() !== (user.name || "").trim() ||
    form.bio !== (user.bio || "") ||
    (form.gpa === "" ? null : Number(form.gpa)) !== (user.gpa ?? null) ||
    skillList.join(",") !== (user.skills || []).join(",") ||
    interestList.join(",") !== (user.interests || []).join(",") ||
    form.major.trim() !== (user.major || "").trim() ||
    (form.year === "" ? null : Number(form.year)) !== (user.year ?? null) ||
    form.university.trim() !==
      (
        user.university || "Trường ĐH Công nghệ Thông tin - ĐHQG-HCM"
      ).trim() ||
    form.website.trim() !== (user.website || "").trim() ||
    form.consent_ai !== user.consent_ai;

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
      hint: "Viết giới thiệu bản thân",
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
      hint: "Tải lên CV hoặc bảng điểm PDF",
    },
  ].slice(0, import.meta.env.VITE_HOSTED_DEMO === "true" ? 3 : undefined);

  const doneCount = completionChecks.filter((c) => c.done).length;
  const completionPercent = Math.round(
    (doneCount / completionChecks.length) * 100,
  );
  const nextMissingHint =
    completionChecks.find((c) => !c.done)?.hint ||
    "Hồ sơ đã đầy đủ các mục cơ bản.";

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
          <h1>Hồ sơ của tôi</h1>
          <p>Thông tin học thuật, kỹ năng và tài liệu dùng khi ứng tuyển phòng lab.</p>
        </div>
      </div>

      <div className="profile-layout-grid">
        <aside className="profile-left-column">
          <div className="panel profile-id-card">
            <div className="profile-id-top">
              <div className="profile-id-head">
                <div className="profile-big-circle" aria-hidden="true">
                  {initials(form.name || user.name)}
                </div>
                <div className="profile-id-text">
                  <h2 className="profile-display-name">{shortName}</h2>
                  <p className="profile-display-email">{user.email}</p>
                </div>
              </div>

              <p className="profile-role-line">
                {user.role === "student"
                  ? `${form.year ? `Sinh viên năm ${form.year}` : "Sinh viên"} · ${form.major || "UIT"}`
                  : `Giảng viên hướng dẫn · ${form.major || "UIT"}`}
              </p>
            </div>

            <div className="profile-id-bottom">
              <div className="profile-metrics-box">
                <div className="metric-col">
                  <strong className="tabular-num">{skillList.length}</strong>
                  <span>Kỹ năng</span>
                </div>
                <div className="metric-col">
                  <strong className="tabular-num">{interestList.length}</strong>
                  <span>Quan tâm</span>
                </div>
                <div className="metric-col">
                  <strong className="tabular-num">
                    {user.documents?.length || 0}
                  </strong>
                  <span>Tài liệu</span>
                </div>
              </div>

              <div className="profile-completion-block">
                <div className="completion-head">
                  <span>Độ hoàn thiện</span>
                  <strong className="tabular-num">{completionPercent}%</strong>
                </div>
                <div className="completion-bar" aria-hidden="true">
                  <span
                    style={{ transform: `scaleX(${completionPercent / 100})` }}
                  />
                </div>
                <p className="completion-hint">{nextMissingHint}</p>
              </div>
            </div>
          </div>

          <div className="profile-privacy-note">
            <div className="privacy-note-head">
              <ShieldCheck size={15} aria-hidden="true" />
              <h3>Bạn làm chủ hồ sơ của mình.</h3>
            </div>
            <p>
              {user.role === "student"
                ? "Giảng viên chỉ xem được hồ sơ chi tiết và tài liệu khi bạn chủ động nộp đơn vào phòng lab và chưa rút đơn."
                : "Bạn chỉ truy cập được hồ sơ của các sinh viên đã chủ động ứng tuyển vào phòng lab của mình."}
            </p>
            <a href="#privacy" className="text-link">
              Quyền riêng tư & AI
            </a>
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
              <div>
                <h2>Thông tin cá nhân & Học vấn</h2>
                <p>Thông tin tự khai báo trên LabLink, chưa đồng bộ từ cổng đào tạo.</p>
              </div>
            </div>

            <div className="profile-grid-2">
              <label>
                <span>
                  Họ và tên <span className="req-mark">*</span>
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
                <input
                  value={form.university}
                  onChange={(e) => field("university", e.target.value)}
                  maxLength={200}
                  placeholder="Trường ĐH Công nghệ Thông tin - ĐHQG-HCM"
                />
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
                      className="tabular-num"
                    />
                    <span className="gpa-slash tabular-num">/ 10</span>
                    {form.gpa !== "" && (
                      <span className="gpa-rank-pill">{gpaRank}</span>
                    )}
                  </div>
                </label>
              </div>
            ) : (
              <label className="profile-lecturer-major">
                <span>Khoa / Bộ môn phụ trách</span>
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
                <Globe size={15} className="portfolio-icon" aria-hidden="true" />
                <input
                  type="url"
                  spellCheck={false}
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
                    className="icon-button url-ext-btn"
                    aria-label="Mở liên kết ngoài"
                    title="Mở liên kết"
                  >
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            </label>

            <div className="bio-field-wrapper">
              <div className="bio-label-row">
                <span className="field-label-text">Giới thiệu bản thân</span>
                <small className="tabular-num">{form.bio.length} / 4000</small>
              </div>
              <textarea
                aria-label="Giới thiệu bản thân"
                rows={3}
                maxLength={4000}
                value={form.bio}
                onChange={(e) => field("bio", e.target.value)}
                placeholder="Tóm tắt định hướng nghiên cứu, dự án đã làm và mục tiêu tham gia phòng lab…"
              />
            </div>
          </section>

          <section className="panel profile-section-card">
            <div className="profile-section-header">
              <div>
                <h2>Kỹ năng & Định hướng nghiên cứu</h2>
                <p>Dùng để đối chiếu với tiêu chí và hướng nghiên cứu của các phòng lab.</p>
              </div>
            </div>

            <div className="chip-editor-group">
              <div className="chip-group-head">
                <span className="chip-group-title">Kỹ năng & Công nghệ</span>
                <span className="chip-count tabular-num">{skillList.length}</span>
              </div>

              <div className="interactive-chips-list">
                {skillList.map((sk) => (
                  <span key={sk} className="profile-skill-chip">
                    <span>{sk}</span>
                    <button
                      type="button"
                      onClick={() => removeSkill(sk)}
                      aria-label={`Xóa ${sk}`}
                    >
                      <X size={12} aria-hidden="true" />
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
                    <Plus size={13} aria-hidden="true" />
                    <span>Thêm kỹ năng</span>
                  </button>
                )}
              </div>
            </div>

            <div className="chip-editor-group chip-editor-group-spaced">
              <div className="chip-group-head">
                <span className="chip-group-title">Lĩnh vực quan tâm</span>
                <span className="chip-count tabular-num">{interestList.length}</span>
              </div>

              <div className="interactive-chips-list">
                {interestList.map((it) => (
                  <span key={it} className="profile-interest-chip">
                    <span>{it}</span>
                    <button
                      type="button"
                      onClick={() => removeInterest(it)}
                      aria-label={`Xóa ${it}`}
                    >
                      <X size={12} aria-hidden="true" />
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
                    <Plus size={13} aria-hidden="true" />
                    <span>Thêm chủ đề</span>
                  </button>
                )}
              </div>
            </div>

            <div id="privacy" className="profile-ai-consent-box">
              <label className="consent-check-label">
                <input
                  type="checkbox"
                  checked={form.consent_ai}
                  onChange={(e) => field("consent_ai", e.target.checked)}
                />
                <span>
                  Cho phép Trợ lý AI xếp hạng mức độ phù hợp khi tìm phòng lab
                </span>
              </label>
              <p>
                Chỉ dùng tóm tắt kỹ năng và lĩnh vực quan tâm để gợi ý phòng lab
                phù hợp. Họ tên, email, mã sinh viên và bảng điểm không được gửi
                ra dịch vụ bên ngoài.
              </p>
            </div>
          </section>

          {user.role === "student" &&
            import.meta.env.VITE_HOSTED_DEMO !== "true" && (
              <section className="panel profile-section-card">
                <div className="profile-section-header profile-docs-header">
                  <div>
                    <h2>CV & Bảng điểm</h2>
                    <p>Tệp PDF tối đa 5 MiB dùng kèm khi ứng tuyển phòng lab.</p>
                  </div>
                  <div className="doc-kind-selector">
                    <select
                      aria-label="Loại tài liệu tải lên"
                      value={fileKind}
                      onChange={(e) => setFileKind(e.target.value)}
                    >
                      <option value="cv">CV cá nhân (PDF)</option>
                      <option value="transcript">Bảng điểm (PDF)</option>
                    </select>
                  </div>
                </div>

                <label
                  className={`profile-dropzone ${uploading ? "uploading" : ""} ${dragging ? "is-dragging" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!uploading) setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    if (uploading) return;
                    const file = e.dataTransfer.files?.[0];
                    if (file) void upload(file);
                  }}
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
                  <span className="dropzone-icon-circle" aria-hidden="true">
                    {uploading ? (
                      <LoaderCircle className="spin" size={20} aria-hidden="true" />
                    ) : (
                      <UploadCloud size={20} aria-hidden="true" />
                    )}
                  </span>
                  <div className="dropzone-title">
                    {uploading ? (
                      <strong>Đang tải tài liệu lên…</strong>
                    ) : (
                      <>
                        <strong>Kéo thả tệp PDF hoặc </strong>
                        <span className="dropzone-browse-link">
                          chọn từ thiết bị
                        </span>
                      </>
                    )}
                  </div>
                  <small>Định dạng PDF · Tối đa 5 MiB</small>
                </label>

                {user.documents && user.documents.length > 0 && (
                  <div className="saved-docs-section">
                    <div className="saved-docs-head">
                      <span>Tài liệu đã tải lên</span>
                      <span className="tabular-num">{user.documents.length}</span>
                    </div>

                    <div className="saved-docs-list">
                      {user.documents.map((d) => (
                        <div className="saved-doc-item" key={d.id}>
                          <div className="saved-doc-icon" aria-hidden="true">
                            <FileText size={16} aria-hidden="true" />
                          </div>
                          <div className="saved-doc-info">
                            <div className="saved-doc-title-row">
                              <strong>{d.filename}</strong>
                              <span className="doc-kind-pill">
                                {d.kind === "cv" ? "CV" : "Bảng điểm"}
                              </span>
                              {d.kind === "transcript" && form.gpa !== "" && (
                                <span className="doc-gpa-pill tabular-num">
                                  GPA {Number(form.gpa).toFixed(2)}
                                </span>
                              )}
                            </div>
                            <small className="tabular-num">
                              PDF
                              {d.created_at
                                ? ` · ${dateLabel(d.created_at)}`
                                : ""}
                            </small>
                          </div>
                          <div className="saved-doc-actions">
                            <a
                              className="icon-button"
                              href={`/api/documents/${d.id}/download`}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Xem ${d.filename}`}
                              title="Xem tài liệu"
                            >
                              <Eye size={15} aria-hidden="true" />
                            </a>
                            <a
                              className="icon-button"
                              href={`/api/documents/${d.id}/download`}
                              download
                              aria-label={`Tải xuống ${d.filename}`}
                              title="Tải xuống"
                            >
                              <Download size={15} aria-hidden="true" />
                            </a>
                            <button
                              type="button"
                              className="icon-button delete-button"
                              onClick={() => void remove(d.id)}
                              aria-label="Xóa tài liệu"
                              title="Xóa tài liệu"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

          {error && <Notice error>{error}</Notice>}

          <div className={`panel profile-save-bar ${isDirty ? "is-dirty" : ""}`}>
            <span className="save-bar-status">
              <span
                className={`save-status-dot ${isDirty ? "is-dirty" : "is-clean"}`}
                aria-hidden="true"
              />
              <span className="save-bar-note">
                {isDirty
                  ? "Có thay đổi chưa lưu."
                  : "Hồ sơ đã đồng bộ."}
              </span>
            </span>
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
                  <LoaderCircle size={15} className="spin" aria-hidden="true" />
                ) : (
                  <Save size={15} aria-hidden="true" />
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
