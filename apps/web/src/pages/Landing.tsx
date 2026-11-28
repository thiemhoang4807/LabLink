import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { Brand } from "../App";

const LAB_SLIDES = [
  {
    src: "/login-lab-photo.png",
    label: "01 / 04 · Không gian phần cứng & đo kiểm",
    alt: "Sinh viên và giảng viên trao đổi bên bàn đo kiểm phần cứng và màn hình dữ liệu",
    width: 1376,
    height: 768,
  },
  {
    src: "/landing-lab-2.png",
    label: "02 / 04 · Thảo luận mô hình AI & dữ liệu",
    alt: "Nhóm nghiên cứu sinh thảo luận mô hình AI và đồ thị huấn luyện tại phòng thí nghiệm",
    width: 1376,
    height: 768,
  },
  {
    src: "/landing-lab-3.png",
    label: "03 / 04 · Hệ thống nhúng & cánh tay robot",
    alt: "Nghiên cứu viên hiệu chỉnh cánh tay robot và cảm biến trên bàn thí nghiệm hệ thống nhúng",
    width: 1376,
    height: 768,
  },
  {
    src: "/landing-lab-4.png",
    label: "04 / 04 · Trao đổi học thuật cùng giảng viên",
    alt: "Giảng viên hướng dẫn sinh viên trình bày sơ đồ nghiên cứu tại không gian học thuật",
    width: 1376,
    height: 768,
  },
];

const TRACK_SLIDES = [...LAB_SLIDES, LAB_SLIDES[0]];
const SLIDE_INTERVAL_MS = 3200;

export function Landing() {
  const [slideIndex, setSlideIndex] = useState(0);
  const [isResetting, setIsResetting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [docHidden, setDocHidden] = useState(() =>
    typeof document !== "undefined" ? document.hidden : false,
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  useEffect(() => {
    const onVisibility = () => setDocHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = (e: MediaQueryListEvent) =>
      setReducedMotion(e.matches);
    media.addEventListener("change", onMotionChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      media.removeEventListener("change", onMotionChange);
    };
  }, []);

  useEffect(() => {
    if (docHidden || reducedMotion || isPaused) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev >= LAB_SLIDES.length ? prev : prev + 1));
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [docHidden, reducedMotion, isPaused]);

  useEffect(() => {
    if (slideIndex !== LAB_SLIDES.length) return;
    let raf1 = 0;
    let raf2 = 0;
    const resetTimer = window.setTimeout(() => {
      setIsResetting(true);
      setSlideIndex(0);
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setIsResetting(false);
        });
      });
    }, 700);
    return () => {
      window.clearTimeout(resetTimer);
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [slideIndex]);

  const displayIndex = slideIndex % LAB_SLIDES.length;
  const activeSlide = LAB_SLIDES[displayIndex];

  const selectSlide = (idx: number) => {
    setIsResetting(false);
    setSlideIndex(idx);
  };

  return (
    <div className="landing-page">
      <div className="landing-dark-band">
        <header className="landing-header">
          <div className="landing-container landing-header-inner">
            <Link to="/" className="brand-link" aria-label="LabLink trang chủ">
              <Brand />
            </Link>

            <div className="landing-header-actions">
              <span className="landing-header-meta">UIT · ĐHQG-HCM / 2026</span>
              <Link to="/login" className="landing-nav-login">
                Đăng nhập
              </Link>
              <Link to="/login?mode=register" className="button primary small">
                <span>Bắt đầu ngay</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-container">
            <div className="landing-hero-grid">
              <div className="landing-hero-copy">
                <p className="landing-kicker">KẾT NỐI NGHIÊN CỨU · SEAPP 2026</p>
                <h1 id="landing-title" className="landing-headline">
                  Kết nối sinh viên
                  <em className="landing-serif">cùng phòng nghiên cứu</em>
                  phù hợp tại UIT.
                </h1>
                <p className="landing-lead">
                  Khám phá 24 nhóm nghiên cứu, đối chiếu hồ sơ học thuật và theo
                  dõi quá trình ứng tuyển trực tiếp cùng giảng viên hướng dẫn.
                </p>
                <div className="landing-hero-actions">
                  <Link to="/login" className="button primary">
                    <span>Đăng nhập vào LabLink</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link
                    to="/login?mode=register"
                    className="button landing-ghost-btn"
                  >
                    <span>Tạo tài khoản</span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div
                className="landing-carousel"
                aria-label="Hình ảnh không gian phòng nghiên cứu UIT"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                onFocus={() => setIsPaused(true)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setIsPaused(false);
                  }
                }}
              >
                <div className="landing-photo-frame">
                  <div
                    className={
                      isResetting
                        ? "landing-carousel-track no-transition"
                        : "landing-carousel-track"
                    }
                    style={{
                      transform: `translate3d(-${slideIndex * 100}%, 0, 0)`,
                    }}
                  >
                    {TRACK_SLIDES.map((slide, idx) => (
                      <div
                        className="landing-carousel-slide"
                        key={`${slide.src}-${idx}`}
                        aria-hidden={idx !== slideIndex}
                      >
                        <img
                          src={slide.src}
                          alt={slide.alt}
                          width={slide.width}
                          height={slide.height}
                          loading="eager"
                          decoding={idx === 0 ? "sync" : "async"}
                          fetchPriority={idx === 0 ? "high" : "auto"}
                          draggable={false}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="landing-carousel-caption">
                    <span>{activeSlide.label}</span>
                    {isPaused && <span className="landing-carousel-paused">Tạm dừng</span>}
                  </div>

                  <div
                    className="landing-carousel-progress"
                    role="group"
                    aria-label="Chọn hình ảnh phòng nghiên cứu"
                  >
                    {LAB_SLIDES.map((slide, idx) => (
                      <button
                        type="button"
                        key={slide.src}
                        className="landing-carousel-bar-btn"
                        aria-label={`Xem ${slide.label}`}
                        aria-current={idx === displayIndex ? "true" : undefined}
                        onClick={() => selectSlide(idx)}
                      >
                        <span className="landing-carousel-bar">
                          {idx < displayIndex ? (
                            <span className="landing-carousel-bar-fill done" />
                          ) : idx === displayIndex ? (
                            <span
                              key={`${displayIndex}-${isPaused ? "p" : "r"}`}
                              className={`landing-carousel-bar-fill active ${isPaused ? "is-paused" : ""}`}
                            />
                          ) : (
                            <span className="landing-carousel-bar-fill" />
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="landing-index" aria-label="Thông số nền tảng">
              <div>
                <span className="landing-index-code">01 / DANH BẠ</span>
                <strong>24 nhóm nghiên cứu UIT</strong>
              </div>
              <div>
                <span className="landing-index-code">02 / LĨNH VỰC</span>
                <strong>AI · NLP · Vi mạch · An toàn</strong>
              </div>
              <div>
                <span className="landing-index-code">03 / QUY TRÌNH</span>
                <strong>Hồ sơ → Phỏng vấn → Nhận lab</strong>
              </div>
            </div>
          </div>
        </section>
      </div>

      <main className="landing-bone-band">
        <div className="landing-container landing-section-inner">
          <div className="landing-section-head">
            <span className="landing-section-code">QUY TRÌNH MỘT LUỒNG</span>
            <h2>
              Từ tìm lab đến nhận lớp nghiên cứu,{" "}
              <em className="landing-heading-serif">trong cùng một nơi.</em>
            </h2>
          </div>

          <div className="landing-ledger-grid">
            <section
              className="landing-spec-panel"
              aria-label="Cơ chế đối chiếu và quy trình tuyển chọn"
            >
              <div className="landing-panel-head">
                <span className="landing-section-code">01 / CƠ CHẾ ĐỐI CHIẾU</span>
                <h3>Tiêu chí minh bạch, giảng viên quyết định</h3>
                <p>
                  Điểm gợi ý là tín hiệu tham khảo kèm lý do khớp và khoảng trống hồ
                  sơ. Hệ thống không tự động chấp nhận hoặc loại sinh viên.
                </p>
              </div>

              <div className="landing-weight-block">
                <div className="landing-weight-head">
                  <span>Trọng số công thức gợi ý phòng lab</span>
                  <span className="tabular-num">100 điểm</span>
                </div>
                <div
                  className="landing-weight-bar"
                  role="img"
                  aria-label="Phân bổ trọng số: 50% Chủ đề nghiên cứu, 35% Kỹ năng phù hợp, 15% Đạt GPA tối thiểu"
                >
                  <span className="weight-seg weight-topics" style={{ flex: 50 }} />
                  <span className="weight-seg weight-skills" style={{ flex: 35 }} />
                  <span className="weight-seg weight-gpa" style={{ flex: 15 }} />
                </div>
                <div className="landing-weight-legend tabular-num">
                  <span>
                    <i className="legend-dot weight-topics" aria-hidden="true" />
                    50% Chủ đề lab
                  </span>
                  <span>
                    <i className="legend-dot weight-skills" aria-hidden="true" />
                    35% Kỹ năng đáp ứng
                  </span>
                  <span>
                    <i className="legend-dot weight-gpa" aria-hidden="true" />
                    15% Đạt GPA tối thiểu
                  </span>
                </div>
              </div>

              <div className="landing-pipeline-block">
                <span className="landing-sublabel">Luồng trạng thái đơn ứng tuyển</span>
                <ol className="landing-pipeline-steps">
                  <li>
                    <span className="step-num">01</span>
                    <strong>Đã nộp</strong>
                  </li>
                  <li>
                    <span className="step-num">02</span>
                    <strong>Duyệt CV</strong>
                  </li>
                  <li>
                    <span className="step-num">03</span>
                    <strong>Phỏng vấn</strong>
                  </li>
                  <li>
                    <span className="step-num">04</span>
                    <strong>Nhận lab</strong>
                  </li>
                </ol>
              </div>

              <p className="landing-spec-foot">
                Truy vấn trợ lý sử dụng tìm kiếm từ khóa local trên dữ liệu lab và
                công bố UIT; CV và bảng điểm PDF chỉ chia sẻ khi bạn chủ động nộp đơn.
              </p>
            </section>

            <section
              className="landing-roles-panel"
              aria-label="Lối vào theo vai trò"
            >
              <article className="landing-role-card">
                <div className="landing-role-top">
                  <span className="landing-section-code">02 / SINH VIÊN UIT</span>
                  <h3>Khám phá 24 nhóm nghiên cứu &amp; nộp hồ sơ</h3>
                </div>
                <ul className="landing-role-list">
                  <li>
                    <Check size={14} aria-hidden="true" />
                    <span>Lọc theo lĩnh vực, kỹ năng và GPA; xem rõ phần còn thiếu</span>
                  </li>
                  <li>
                    <Check size={14} aria-hidden="true" />
                    <span>Đính kèm CV, bảng điểm PDF gắn riêng tại thời điểm nộp</span>
                  </li>
                  <li>
                    <Check size={14} aria-hidden="true" />
                    <span>Theo dõi ghi chú duyệt CV, lịch phỏng vấn và kết quả</span>
                  </li>
                </ul>
                <div className="landing-role-actions">
                  <Link to="/login" className="button primary small">
                    <span>Đăng nhập sinh viên</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <Link to="/login?mode=register" className="button secondary small">
                    <span>Tạo hồ sơ</span>
                  </Link>
                </div>
              </article>

              <article className="landing-role-card">
                <div className="landing-role-top">
                  <span className="landing-section-code">03 / GIẢNG VIÊN &amp; LAB</span>
                  <h3>Sàng lọc ứng viên &amp; cập nhật công bố khoa học</h3>
                </div>
                <ul className="landing-role-list">
                  <li>
                    <Check size={14} aria-hidden="true" />
                    <span>Quản lý ứng viên trên bảng Kanban kèm nhật ký từng bước</span>
                  </li>
                  <li>
                    <Check size={14} aria-hidden="true" />
                    <span>Hỏi trợ lý theo điều kiện GPA, kỹ năng và CV thuộc lab mình</span>
                  </li>
                  <li>
                    <Check size={14} aria-hidden="true" />
                    <span>Thêm công bố thủ công hoặc xem trước từ trang uit.edu.vn</span>
                  </li>
                </ul>
                <div className="landing-role-actions">
                  <Link to="/login" className="button carbon small">
                    <span>Mở cổng giảng viên</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            </section>
          </div>
        </div>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <span>LabLink · UIT SEApp 2026</span>
          <span>Dữ liệu tuyển dụng minh họa giả lập · Nguồn danh bạ KHCN UIT</span>
        </div>
      </footer>
    </div>
  );
}
