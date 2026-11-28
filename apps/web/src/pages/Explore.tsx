import { useEffect, useMemo, useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import {
  Search,
  ArrowUpRight,
  FlaskConical,
  MapPin,
  Users,
  BookOpen,
  Sparkles,
  Check,
  CircleAlert,
  LoaderCircle,
  ArrowRight,
  Bookmark,
  ChevronDown,
  X,
} from "lucide-react";
import { useApp } from "../App";
import { api, json, errorMessage } from "../api";
import type { Lab } from "../types";
import {
  LabCard,
  Modal,
  Tags,
  Notice,
  Empty,
  Spinner,
  LabCardSkeleton,
  RetryBanner,
} from "../components/ui";

export function Explore() {
  const {
    user,
    labs,
    matches,
    favorites,
    toggleFavorite,
    applications,
    refresh,
    notify,
    loading: appLoading,
    dataError,
  } = useApp();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const urlQuery = params.get("q") || "";
  const [search, setSearch] = useState(urlQuery),
    [topic, setTopic] = useState("Tất cả"),
    [showAllTopics, setShowAllTopics] = useState(false),
    [openOnly, setOpenOnly] = useState(true),
    [savedOnly, setSavedOnly] = useState(false),
    [sort, setSort] = useState("match");
  const [detail, setDetail] = useState<Lab | null>(null),
    [loading, setLoading] = useState(false),
    [apply, setApply] = useState(false),
    [busy, setBusy] = useState(false),
    [letter, setLetter] = useState(""),
    [error, setError] = useState("");

  const labId = params.get("lab");

  useEffect(() => {
    setSearch(urlQuery);
  }, [urlQuery]);

  const updateSearch = (value: string) => {
    setSearch(value);
    const next = new URLSearchParams(params);
    if (value.trim()) next.set("q", value);
    else next.delete("q");
    setParams(next, { replace: true });
  };

  const openLabDetail = (id: number) => {
    const next = new URLSearchParams(params);
    next.set("lab", String(id));
    setParams(next);
  };

  const closeLabDetail = () => {
    const next = new URLSearchParams(params);
    next.delete("lab");
    setParams(next);
  };

  useEffect(() => {
    let valid = true;
    setDetail(null);
    setApply(false);
    setError("");
    setLoading(!!labId);
    if (labId) {
      void api<Lab>(`/labs/${labId}`)
        .then((l) => {
          if (valid) setDetail(l);
        })
        .catch((e) => {
          if (valid) {
            notify(errorMessage(e), true);
            const next = new URLSearchParams(params);
            next.delete("lab");
            setParams(next);
          }
        })
        .finally(() => {
          if (valid) setLoading(false);
        });
    }
    return () => {
      valid = false;
    };
  }, [labId, notify, params, setParams]);

  const topics = ["Tất cả", ...new Set(labs.flatMap((l) => l.topics))];
  const visibleTopics =
    showAllTopics || topics.length <= 9
      ? topics
      : [
          ...new Set([
            ...topics.slice(0, 9),
            ...(topic !== "Tất cả" ? [topic] : []),
          ]),
        ];

  const filtered = useMemo(
    () =>
      labs
        .filter(
          (l) =>
            (!openOnly || l.is_open) &&
            (!savedOnly || favorites.includes(l.id)) &&
            (topic === "Tất cả" || l.topics.includes(topic)) &&
            `${l.name} ${l.lecturer_name} ${l.summary} ${l.skills.join(" ")} ${l.topics.join(" ")}`
              .toLocaleLowerCase("vi")
              .includes(search.toLocaleLowerCase("vi")),
        )
        .sort((a, b) =>
          sort === "name"
            ? a.name.localeCompare(b.name)
            : sort === "gpa"
              ? a.min_gpa - b.min_gpa
              : (matches.find((m) => m.lab_id === b.id)?.score || 0) -
                (matches.find((m) => m.lab_id === a.id)?.score || 0),
        ),
    [labs, openOnly, savedOnly, favorites, topic, search, sort, matches],
  );

  const sendApplication = async () => {
    if (!detail) return;
    setBusy(true);
    setError("");
    try {
      await api(
        "/applications",
        json("POST", { lab_id: detail.id, cover_letter: letter }),
      );
      await refresh();
      setApply(false);
      notify("Đã gửi hồ sơ. Bạn có thể theo dõi tiến trình tại mục Ứng tuyển.");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const hasActiveFilters = Boolean(
    search.trim() || topic !== "Tất cả" || !openOnly || savedOnly,
  );

  const resetAllFilters = () => {
    updateSearch("");
    setTopic("Tất cả");
    setOpenOnly(true);
    setSavedOnly(false);
  };

  const match = detail
    ? matches.find((m) => m.lab_id === detail.id)
    : undefined;
  const existing =
    detail &&
    applications.some(
      (a) =>
        a.lab_id === detail.id && !["withdrawn", "rejected"].includes(a.status),
    );

  if (appLoading && !labs.length) {
    return (
      <div className="page explore-page" role="status" aria-label="Đang tải dữ liệu">
        <div className="lab-grid explore-grid">
          <LabCardSkeleton index={0} />
          <LabCardSkeleton index={1} />
        </div>
      </div>
    );
  }

  return (
    <div className="page explore-page">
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
          <h1>Khám phá phòng lab</h1>
          <p>
            Danh bạ nhóm nghiên cứu tại Trường ĐH Công nghệ Thông tin (UIT) –
            ĐHQG-HCM.
          </p>
        </div>
        <div className="heading-actions-group">
          <Link className="button secondary" to="/assistant">
            <Sparkles size={15} aria-hidden="true" />
            <span>Trợ lý AI</span>
          </Link>
        </div>
      </header>

      <details className="catalogue-note-details">
        <summary>
          <span>
            <strong>Dữ liệu tuyển dụng là giả lập.</strong> Tên nhóm, lĩnh vực
            và trưởng nhóm từ danh bạ KHCN UIT; trạng thái nhận hồ sơ và chỉ tiêu
            là cấu hình demo.
          </span>
          <span className="catalogue-note-toggle">
            Chi tiết
            <ChevronDown size={14} aria-hidden="true" />
          </span>
        </summary>
        <p className="catalogue-note-body">
          Tên nhóm, lĩnh vực, trưởng nhóm và website lấy từ{" "}
          <a
            href="https://khcn.uit.edu.vn/node/917"
            target="_blank"
            rel="noreferrer"
          >
            danh bạ KHCN UIT
          </a>
          ; kỹ năng là gợi ý của dự án. Trạng thái nhận hồ sơ, chỉ tiêu và GPA
          trên LabLink chỉ là cấu hình demo, chưa phải thông báo tuyển chính
          thức của các nhóm.
        </p>
      </details>

      <div className="explore-search-bar">
        <Search size={17} className="explore-search-icon" aria-hidden="true" />
        <input
          aria-label="Tìm tên lab, giảng viên hoặc kỹ năng"
          placeholder="Tìm theo tên lab, giảng viên UIT, kỹ năng (Python, PyTorch…), hoặc chủ đề nghiên cứu…"
          value={search}
          onChange={(e) => updateSearch(e.target.value)}
        />
        {search && (
          <button
            type="button"
            className="icon-button"
            onClick={() => updateSearch("")}
            aria-label="Xóa từ khóa tìm kiếm"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="topic-tabs" role="group" aria-label="Chủ đề nghiên cứu">
        {visibleTopics.map((t) => (
          <button
            type="button"
            key={t}
            className={topic === t ? "active" : ""}
            onClick={() => setTopic(t)}
          >
            {t}
          </button>
        ))}
        {topics.length > 9 && (
          <button
            type="button"
            className="topic-more-toggle"
            onClick={() => setShowAllTopics((v) => !v)}
          >
            {showAllTopics ? "Thu gọn" : `+${topics.length - 9} chủ đề`}
          </button>
        )}
      </div>

      <div className="explore-toolbar">
        <p className="explore-count-text tabular-num">
          Hiển thị <strong>{filtered.length}</strong> phòng lab tại UIT
        </p>
        <div className="explore-toolbar-controls">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={openOnly}
              onChange={(e) => setOpenOnly(e.target.checked)}
            />
            <span>Chỉ hiện lab đang mở trên LabLink</span>
          </label>
          <button
            type="button"
            className={`button small ${savedOnly ? "primary" : "secondary"}`}
            onClick={() => setSavedOnly(!savedOnly)}
            aria-pressed={savedOnly}
          >
            <Bookmark size={14} aria-hidden="true" />
            <span className="tabular-num">Lab đã lưu ({favorites.length})</span>
          </button>
          <div className="explore-sort-group">
            <span>Sắp xếp:</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sắp xếp phòng lab"
            >
              <option value="match">Độ phù hợp cao nhất</option>
              <option value="name">Tên A–Z</option>
              <option value="gpa">GPA tối thiểu tăng dần</option>
            </select>
          </div>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="active-filters-bar" aria-label="Bộ lọc đang áp dụng">
          <span className="active-filters-label">Đang lọc:</span>
          {search.trim() && (
            <button
              type="button"
              className="active-filter-chip"
              onClick={() => updateSearch("")}
            >
              <span>Từ khóa: “{search.trim()}”</span>
              <X size={12} aria-hidden="true" />
            </button>
          )}
          {topic !== "Tất cả" && (
            <button
              type="button"
              className="active-filter-chip"
              onClick={() => setTopic("Tất cả")}
            >
              <span>Chủ đề: {topic}</span>
              <X size={12} aria-hidden="true" />
            </button>
          )}
          {!openOnly && (
            <button
              type="button"
              className="active-filter-chip"
              onClick={() => setOpenOnly(true)}
            >
              <span>Bao gồm lab tạm đóng</span>
              <X size={12} aria-hidden="true" />
            </button>
          )}
          {savedOnly && (
            <button
              type="button"
              className="active-filter-chip"
              onClick={() => setSavedOnly(false)}
            >
              <span>Chỉ lab đã lưu</span>
              <X size={12} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="text-button active-filters-reset"
            onClick={resetAllFilters}
          >
            Đặt lại
          </button>
        </div>
      )}

      <div className="lab-grid explore-grid">
        {filtered.map((lab, i) => {
          const isLecturer = user.role === "lecturer";
          const activeApp = !isLecturer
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
              layout="grid"
              match={matches.find((m) => m.lab_id === lab.id)}
              saved={favorites.includes(lab.id)}
              hideApply={isLecturer}
              isOwned={isLecturer && lab.owner_id === user.id}
              applicationStatus={activeApp?.status}
              onSave={() => toggleFavorite(lab.id)}
              onOpen={() =>
                isLecturer && lab.owner_id === user.id
                  ? navigate("/manage")
                  : openLabDetail(lab.id)
              }
            />
          );
        })}
      </div>

      {!filtered.length && (
        <Empty
          title="Chưa tìm thấy phòng lab phù hợp"
          text="Thử từ khóa khác hoặc đặt lại bộ lọc đang chọn."
          action={
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                updateSearch("");
                setTopic("Tất cả");
                setOpenOnly(false);
                setSavedOnly(false);
              }}
            >
              Đặt lại bộ lọc
            </button>
          }
        />
      )}

      {(detail || loading) && (
        <Modal
          title={detail?.name || "Đang mở phòng lab"}
          subtitle={detail?.lecturer_name}
          wide
          onClose={closeLabDetail}
        >
          {loading ? (
            <Spinner />
          ) : (
            detail && (
              <>
                <div className="lab-detail-banner">
                  <div className="lab-detail-icon" aria-hidden="true">
                    <FlaskConical size={22} />
                  </div>
                  <div className="lab-detail-summary-meta">
                    <Tags values={detail.topics} variant="topic" />
                    <div className="lab-meta tabular-num">
                      <span className="lab-meta-item">
                        <MapPin size={14} aria-hidden="true" />
                        {detail.location}
                      </span>
                      <span className="lab-meta-item">
                        <Users size={14} aria-hidden="true" />
                        {detail.capacity} chỉ tiêu
                      </span>
                      <span className="lab-meta-item">
                        GPA tối thiểu {detail.min_gpa.toFixed(1)}/10
                      </span>
                    </div>
                  </div>
                </div>

                <div className="detail-sections">
                  <section>
                    <h3>Không gian nghiên cứu</h3>
                    <p className="preserve-lines">
                      {detail.description || detail.summary}
                    </p>
                  </section>

                  <section>
                    <h3>Kỹ năng tham khảo</h3>
                    <Tags values={detail.skills} variant="skill" />
                  </section>

                  {match && (
                    <section className="match-explanation">
                      <div className="match-explanation-head">
                        <h3>
                          <Sparkles size={16} aria-hidden="true" />
                          Vì sao lab này phù hợp?
                        </h3>
                        <span className="match-explanation-score tabular-num">
                          <span className="match-meter" aria-hidden="true">
                            <i
                              style={{
                                transform: `scaleX(${Math.max(0.04, Math.min(1, Math.round(match.score) / 100))})`,
                              }}
                            />
                          </span>
                          <strong>{Math.round(match.score)}% phù hợp</strong>
                        </span>
                      </div>
                      {match.reasons.map((r, i) => (
                        <p key={i} className="match-reason-row">
                          <Check size={14} aria-hidden="true" />
                          <span>{r}</span>
                        </p>
                      ))}
                      {match.gaps.map((g, i) => (
                        <p key={i} className="match-gap-row">
                          <CircleAlert size={14} aria-hidden="true" />
                          <span>{g}</span>
                        </p>
                      ))}
                    </section>
                  )}

                  <section>
                    <h3>
                      <BookOpen size={16} aria-hidden="true" />
                      Công trình nghiên cứu ({detail.publications?.length || 0})
                    </h3>
                    {detail.publications?.length ? (
                      <div className="publications">
                        {detail.publications.map((p) => (
                          <article key={p.id}>
                            <span className="tabular-num">
                              {p.year || "Nghiên cứu"}
                            </span>
                            <h4>{p.title}</h4>
                            {p.abstract && <p>{p.abstract}</p>}
                            {p.url && /^https?:\/\//.test(p.url) && (
                              <a href={p.url} target="_blank" rel="noreferrer">
                                Xem nguồn
                                <ArrowUpRight size={14} aria-hidden="true" />
                              </a>
                            )}
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="muted">
                        Giảng viên chưa bổ sung công trình công khai.
                      </p>
                    )}
                  </section>

                  {detail.website && /^https?:\/\//.test(detail.website) && (
                    <a
                      className="text-link"
                      href={detail.website}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Website phòng lab
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                  )}
                </div>

                {user.role === "student" && (
                  <div className="detail-apply">
                    {existing ? (
                      <Notice>
                        Bạn đã ứng tuyển vào lab này.{" "}
                        <Link to="/applications">Theo dõi hồ sơ →</Link>
                      </Notice>
                    ) : !detail.is_open ? (
                      <Notice>Phòng lab hiện tạm ngừng nhận hồ sơ.</Notice>
                    ) : apply ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void sendApplication();
                        }}
                      >
                        <label>
                          Lời giới thiệu với giảng viên
                          <textarea
                            value={letter}
                            onChange={(e) => setLetter(e.target.value)}
                            minLength={20}
                            maxLength={5000}
                            rows={5}
                            required
                            placeholder="Bạn quan tâm hướng nghiên cứu nào? Kinh nghiệm hoặc dự án môn học nào tại UIT bạn muốn chia sẻ? (ít nhất 20 ký tự)"
                          />
                        </label>
                        <p className="muted small-text">
                          CV và bảng điểm hiện có sẽ được đính kèm hồ sơ. Giảng
                          viên của lab này có thể xem các tài liệu đó.
                        </p>
                        {error && <Notice error>{error}</Notice>}
                        <div className="form-actions">
                          <button
                            className="button secondary"
                            type="button"
                            onClick={() => setApply(false)}
                          >
                            Quay lại
                          </button>
                          <button className="button primary" disabled={busy}>
                            {busy && (
                              <LoaderCircle className="spin" size={16} aria-hidden="true" />
                            )}
                            Gửi hồ sơ
                            <ArrowRight size={16} aria-hidden="true" />
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="apply-row">
                        <div>
                          <strong>Ứng tuyển vào phòng lab</strong>
                          <small>
                            Gửi lời giới thiệu cùng hồ sơ hiện tại tới giảng
                            viên hướng dẫn.
                          </small>
                        </div>
                        <button
                          type="button"
                          className="button primary"
                          onClick={() => setApply(true)}
                        >
                          Ứng tuyển vào lab
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )
          )}
        </Modal>
      )}
    </div>
  );
}
