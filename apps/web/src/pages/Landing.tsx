import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUp, ArrowUpRight, Check } from "lucide-react";
import { Brand } from "../App";
import { ThemeToggle } from "../theme";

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

const SLIDE_INTERVAL_MS = 3200;

function getStopTargets(
  container: HTMLDivElement,
  workflow: HTMLElement,
): [number, number, number] {
  const containerRect = container.getBoundingClientRect();
  const workflowRect = workflow.getBoundingClientRect();
  const rawSec1Top = Math.max(
    0,
    Math.round(workflowRect.top - containerRect.top + container.scrollTop),
  );
  const sec1Top = Math.max(0, rawSec1Top - 64);
  const sec2Top = Math.max(sec1Top, container.scrollHeight - container.clientHeight);
  return [0, sec1Top, sec2Top];
}

export function Landing() {
  const pageRef = useRef<HTMLDivElement | null>(null);
  const heroBandRef = useRef<HTMLDivElement | null>(null);
  const heroContentRef = useRef<HTMLDivElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const workflowRef = useRef<HTMLElement | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);
  const animRafRef = useRef<number>(0);
  const lockUntilRef = useRef(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isHeaderOnCurtain, setIsHeaderOnCurtain] = useState(false);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % LAB_SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  const displayIndex = slideIndex % LAB_SLIDES.length;

  const selectSlide = (idx: number) => {
    setSlideIndex(idx);
  };

  const scrollToSection = useCallback((index: 0 | 1 | 2) => {
    const container = pageRef.current;
    const curtain = curtainRef.current || workflowRef.current;
    if (!container || !curtain) return;

    if (animRafRef.current) {
      window.cancelAnimationFrame(animRafRef.current);
      animRafRef.current = 0;
    }

    const targets = getStopTargets(container, curtain);
    const target = targets[index];
    const start = container.scrollTop;
    const distance = Math.abs(target - start);

    const duration = Math.min(1180, Math.max(820, Math.round(760 + distance * 0.36)));
    lockUntilRef.current = performance.now() + duration + 240;

    if (distance < 2) {
      container.scrollTop = target;
      return;
    }

    let t0: number | null = null;

    const step = (now: number) => {
      if (t0 === null) t0 = now;
      const t = Math.min(1, (now - t0) / duration);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      container.scrollTop = start + (target - start) * ease;
      if (t < 1) {
        animRafRef.current = window.requestAnimationFrame(step);
      } else {
        container.scrollTop = target;
        animRafRef.current = 0;
      }
    };

    animRafRef.current = window.requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    const container = pageRef.current;
    const curtain = curtainRef.current || workflowRef.current;
    if (!container || !curtain) return;

    const activeQuery = window.matchMedia("(min-width: 481px)");
    let lastBelowSec1At = 0;

    const syncVisualProgress = () => {
      const isCurtainMode = activeQuery.matches;
      const heroEl = heroContentRef.current;
      if (isCurtainMode) {
        const heroH = Math.max(1, heroBandRef.current?.offsetHeight || container.clientHeight);
        const p = Math.min(1, Math.max(0, container.scrollTop / heroH));
        if (heroEl) {
          heroEl.style.transform = `translate3d(0, ${(-p * 42).toFixed(2)}px, 0) scale(${(1 - p * 0.055).toFixed(4)})`;
          heroEl.style.opacity = `${(1 - p * 0.7).toFixed(3)}`;
        }
      } else if (heroEl) {
        heroEl.style.transform = "";
        heroEl.style.opacity = "";
      }

      const refTop = isCurtainMode ? container.getBoundingClientRect().top : 0;
      const curtainTop = curtain.getBoundingClientRect().top - refTop;
      setIsHeaderOnCurtain(curtainTop <= 32);
    };

    const onScroll = () => {
      syncVisualProgress();
      const [, sec1Top] = getStopTargets(container, curtain);
      if (container.scrollTop > sec1Top + 24) {
        lastBelowSec1At = performance.now();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (
        !activeQuery.matches ||
        e.ctrlKey ||
        Math.abs(e.deltaY) < 4 ||
        Math.abs(e.deltaY) < Math.abs(e.deltaX)
      ) {
        return;
      }

      if (animRafRef.current !== 0 || performance.now() < lockUntilRef.current) {
        e.preventDefault();
        return;
      }

      const [, sec1Top] = getStopTargets(container, curtain);
      const top = container.scrollTop;

      if (e.deltaY > 0 && top < sec1Top - 24) {
        e.preventDefault();
        scrollToSection(1);
      } else if (e.deltaY < 0 && top > 2 && top <= sec1Top + 12) {
        if (performance.now() - lastBelowSec1At < 280) {
          return;
        }
        e.preventDefault();
        scrollToSection(0);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!activeQuery.matches) return;
      const el = document.activeElement;
      if (
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement ||
        (el instanceof HTMLElement && el.isContentEditable)
      ) {
        return;
      }

      const [, sec1Top] = getStopTargets(container, curtain);
      const top = container.scrollTop;

      if ((e.key === "ArrowDown" || e.key === "PageDown") && top < sec1Top - 24) {
        e.preventDefault();
        scrollToSection(1);
      } else if (
        (e.key === "ArrowUp" || e.key === "PageUp") &&
        top > 2 &&
        top <= sec1Top + 12
      ) {
        e.preventDefault();
        scrollToSection(0);
      }
    };

    const onResize = () => {
      syncVisualProgress();
    };

    syncVisualProgress();
    container.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      container.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      if (animRafRef.current) {
        window.cancelAnimationFrame(animRafRef.current);
        animRafRef.current = 0;
      }
    };
  }, [scrollToSection]);

  useEffect(() => {
    const container = pageRef.current;
    if (!container) return;

    const revealEls = Array.from(container.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (!revealEls.length) return;

    if (typeof IntersectionObserver === "undefined") {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const desktopQuery = window.matchMedia("(min-width: 481px)");
    const isDesktop = desktopQuery.matches;
    const pending = new Set<HTMLElement>(revealEls);

    const revealPassedElements = () => {
      if (!pending.size) return;
      const desktop = desktopQuery.matches;
      const limitY = desktop
        ? container.getBoundingClientRect().bottom - 24
        : window.innerHeight - 24;
      pending.forEach((el) => {
        if (el.getBoundingClientRect().top <= limitY) {
          el.classList.add("is-visible");
          observer.unobserve(el);
          pending.delete(el);
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            el.classList.add("is-visible");
            observer.unobserve(el);
            pending.delete(el);
          }
        });
      },
      {
        root: isDesktop ? container : null,
        threshold: 0.12,
        rootMargin: "0px 0px -24px 0px",
      },
    );

    revealEls.forEach((el) => observer.observe(el));
    revealPassedElements();

    const scrollTarget: HTMLElement | Window = isDesktop ? container : window;
    scrollTarget.addEventListener("scroll", revealPassedElements, { passive: true });
    window.addEventListener("resize", revealPassedElements, { passive: true });

    return () => {
      observer.disconnect();
      scrollTarget.removeEventListener("scroll", revealPassedElements);
      window.removeEventListener("resize", revealPassedElements);
    };
  }, []);

  return (
    <div ref={pageRef} className="landing-page">
      <header className={`landing-header ${isHeaderOnCurtain ? "is-on-curtain" : ""}`}>
        <div className="landing-container landing-header-inner">
          <Link to="/" className="brand-link" aria-label="LabLink trang chủ">
            <Brand />
          </Link>

          <div className="landing-header-actions">
            <span className="landing-header-meta">UIT · ĐHQG-HCM / 2026</span>
            <ThemeToggle className="landing-theme-toggle" />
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

      <div ref={heroBandRef} className="landing-dark-band">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-container">
            <div ref={heroContentRef} className="landing-hero-grid">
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
              >
                <div className="landing-photo-frame">
                  <div className="landing-carousel-stack">
                    {LAB_SLIDES.map((slide, idx) => (
                      <div
                        className={`landing-carousel-slide ${idx === displayIndex ? "is-active" : ""}`}
                        key={slide.src}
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
                              className="landing-carousel-bar-fill active"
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
          </div>
        </section>
      </div>

      <div ref={curtainRef} className="landing-curtain">
        <main ref={workflowRef} className="landing-bone-band">
          <div className="landing-container landing-section-inner">
            <div className="landing-section-head">
              <h2>
                Từ tìm lab đến nhận lớp nghiên cứu,{" "}
                <em className="landing-heading-serif">trong cùng một nơi.</em>
              </h2>
            </div>

            <div className="landing-ledger-grid">
              <section
                data-reveal=""
                className="landing-spec-panel landing-reveal"
                style={{ "--reveal-delay": "100ms" } as CSSProperties}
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
                Trợ lý đối chiếu trực tiếp trên dữ liệu lab và công bố UIT; CV và
                bảng điểm PDF chỉ chia sẻ khi bạn chủ động nộp đơn.
              </p>
            </section>

            <section
              className="landing-roles-panel"
              aria-label="Lối vào theo vai trò"
            >
              <article
                data-reveal=""
                className="landing-role-card landing-reveal"
                style={{ "--reveal-delay": "190ms" } as CSSProperties}
              >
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

              <article
                data-reveal=""
                className="landing-role-card landing-reveal"
                style={{ "--reveal-delay": "280ms" } as CSSProperties}
              >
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

      <footer ref={footerRef} className="landing-footer">
        <div className="landing-container">
          <div
            data-reveal=""
            className="landing-footer-grid landing-reveal"
            style={{ "--reveal-delay": "80ms" } as CSSProperties}
          >
            <div className="landing-footer-brand">
              <Brand />
              <p>
                Nền tảng kết nối sinh viên với 24 nhóm nghiên cứu tại Trường ĐH
                Công nghệ Thông tin – ĐHQG-HCM.
              </p>
              <span className="landing-footer-badge">UIT · ĐHQG-HCM / SEApp 2026</span>
            </div>

            <div className="landing-footer-col">
              <h4>Điều hướng</h4>
              <ul>
                <li>
                  <button type="button" onClick={() => scrollToSection(0)}>
                    Trang chủ
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection(1)}>
                    Quy trình tuyển lab
                  </button>
                </li>
                <li>
                  <Link to="/login">Đăng nhập</Link>
                </li>
                <li>
                  <Link to="/login?mode=register">Tạo tài khoản</Link>
                </li>
              </ul>
            </div>

            <div className="landing-footer-col">
              <h4>Cổng vai trò</h4>
              <ul>
                <li>
                  <Link to="/login">Dành cho sinh viên UIT</Link>
                </li>
                <li>
                  <Link to="/login">Dành cho giảng viên &amp; lab</Link>
                </li>
                <li>
                  <Link to="/login">Trợ lý nghiên cứu AI</Link>
                </li>
              </ul>
            </div>

            <div className="landing-footer-col">
              <h4>Minh bạch &amp; Dữ liệu</h4>
              <ul className="landing-footer-notes">
                <li>Điểm gợi ý AI chỉ mang tính tham khảo; giảng viên quyết định.</li>
                <li>CV và bảng điểm PDF chỉ chia sẻ khi sinh viên chủ động nộp đơn.</li>
                <li>Danh mục phòng lab dựa trên danh bạ KHCN UIT; dữ liệu tuyển dụng là giả lập minh họa.</li>
              </ul>
            </div>
          </div>

          <div className="landing-footer-bottom">
            <span>© 2026 LabLink · Dự án dự thi SEApp 2026 — UIT, ĐHQG-HCM</span>
            <button
              type="button"
              className="landing-footer-top-btn"
              onClick={() => scrollToSection(0)}
              aria-label="Về đầu trang"
            >
              <span>Về đầu trang</span>
              <ArrowUp size={13} aria-hidden="true" />
            </button>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}
