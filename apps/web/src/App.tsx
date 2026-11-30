import {
  useCallback,
  useEffect,
  useRef,
  useState,
  createContext,
  useContext,
  type ReactNode,
} from "react";
import {
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
  Navigate,
  Link,
} from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Compass,
  FlaskConical,
  Layers3,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Search,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { api, json, errorMessage, ApiError } from "./api";
import { ThemeToggle } from "./theme";
import type { User, Lab, Application, Match, DashboardMetrics } from "./types";
import {
  Spinner,
  initials,
  Modal,
  Status,
  Empty,
  dateLabel,
} from "./components/ui";
import { Dashboard } from "./pages/Dashboard";
import { Explore } from "./pages/Explore";
import { Applications } from "./pages/Applications";
import { Assistant } from "./pages/Assistant";
import { Profile } from "./pages/Profile";
import { ManageLabs } from "./pages/ManageLabs";
import { Landing } from "./pages/Landing";

interface AppData {
  user: User;
  labs: Lab[];
  applications: Application[];
  matches: Match[];
  metrics: DashboardMetrics | null;
  loading: boolean;
  dataError: string;
  refresh: () => Promise<void>;
  notify: (message: string, error?: boolean) => void;
  favorites: number[];
  toggleFavorite: (id: number) => void;
}
const DataContext = createContext<AppData | null>(null);
export const useApp = () => useContext(DataContext)!;

export function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState("");
  const [toast, setToast] = useState<{
    message: string;
    error: boolean;
  } | null>(null);
  const [labs, setLabs] = useState<Lab[]>([]),
    [applications, setApplications] = useState<Application[]>([]),
    [matches, setMatches] = useState<Match[]>([]),
    [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState("");
  const [favorites, setFavorites] = useState<number[]>([]);
  const sessionVersion = useRef(0);

  const notify = useCallback(
    (message: string, error = false) => setToast({ message, error }),
    [],
  );

  const boot = useCallback(async () => {
    setBooting(true);
    setBootError("");
    try {
      setUser((await api<{ user: User }>("/auth/me")).user);
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 401))
        setBootError(errorMessage(e));
    } finally {
      setBooting(false);
    }
  }, []);

  useEffect(() => {
    void boot();
  }, [boot]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const refresh = useCallback(async () => {
    const version = sessionVersion.current;
    setLoading(true);
    setDataError("");
    try {
      const [u, l, a, m] = await Promise.all([
        api<User>("/profile"),
        api<Lab[]>("/labs"),
        api<Application[]>("/applications"),
        api<DashboardMetrics>("/dashboard").catch(() => null),
      ]);
      if (version !== sessionVersion.current) return;
      setUser(u);
      setLabs(l);
      setApplications(a);
      setMetrics(m);
      if (u.role === "student") {
        try {
          const result = await api<Match[]>("/ai/matches");
          if (version === sessionVersion.current) setMatches(result);
        } catch {
          if (version === sessionVersion.current) setMatches([]);
        }
      }
    } catch (e) {
      if (version === sessionVersion.current) {
        setDataError(errorMessage(e));
      }
      throw e;
    } finally {
      if (version === sessionVersion.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const expired = () => {
      sessionVersion.current++;
      setUser(null);
      setLabs([]);
      setApplications([]);
      setMatches([]);
      setMetrics(null);
      setFavorites([]);
      setDataError("");
      setLoading(false);
      navigate("/login", { replace: true });
    };
    window.addEventListener("lablink:unauthorized", expired);
    return () => window.removeEventListener("lablink:unauthorized", expired);
  }, [navigate]);

  useEffect(() => {
    if (user?.id) {
      void refresh().catch((e) => notify(errorMessage(e), true));
      try {
        const saved = JSON.parse(
          localStorage.getItem(`lablink-saved-${user.id}`) || "[]",
        );
        setFavorites(
          Array.isArray(saved)
            ? saved.filter((id): id is number => Number.isInteger(id) && id > 0)
            : [],
        );
      } catch {
        setFavorites([]);
      }
    }
  }, [user?.id, refresh, notify]);

  const toggleFavorite = (id: number) =>
    setFavorites((values) => {
      const next = values.includes(id)
        ? values.filter((x) => x !== id)
        : [...values, id];
      try {
        localStorage.setItem(`lablink-saved-${user?.id}`, JSON.stringify(next));
      } catch {
        /* Bookmarks remain available in memory. */
      }
      return next;
    });

  const logout = async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch (e) {
      notify(
        `${errorMessage(e)} Bạn đã thoát khỏi giao diện; hãy đóng trình duyệt nếu đây không phải thiết bị riêng.`,
        true,
      );
    } finally {
      sessionVersion.current++;
      setUser(null);
      setLabs([]);
      setApplications([]);
      setMatches([]);
      setMetrics(null);
      setDataError("");
      setLoading(false);
      setFavorites([]);
      navigate("/login", { replace: true });
    }
  };

  const login = (next: User) => {
    sessionVersion.current++;
    setUser(next);
  };

  return (
    <>
      {booting ? (
        <div className="boot">
          <Brand />
          <Spinner />
        </div>
      ) : !user ? (
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route
            path="/login"
            element={
              <Login onLogin={login} bootError={bootError} onRetry={boot} />
            }
          />
          <Route
            path="*"
            element={
              <Login onLogin={login} bootError={bootError} onRetry={boot} />
            }
          />
        </Routes>
      ) : (
        <DataContext.Provider
          value={{
            user,
            labs,
            applications,
            matches,
            metrics,
            loading,
            dataError,
            refresh,
            notify,
            favorites,
            toggleFavorite,
          }}
        >
          <Shell onLogout={logout}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/login" element={<Navigate to="/" replace />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/applications" element={<Applications />} />
              <Route path="/assistant" element={<Assistant />} />
              <Route path="/profile" element={<Profile />} />
              <Route
                path="/manage"
                element={
                  user.role === "lecturer" ? (
                    <ManageLabs />
                  ) : (
                    <Navigate to="/" />
                  )
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Shell>
        </DataContext.Provider>
      )}
      {toast && (
        <div
          className={`toast ${toast.error ? "toast-error" : ""}`}
          role="status"
          aria-live="polite"
        >
          <span>{toast.message}</span>
          <button aria-label="Đóng thông báo" onClick={() => setToast(null)}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}

export function Brand() {
  return (
    <div className="brand" translate="no">
      <span className="brand-mark" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path
            d="M8 2.25L13 5.25V10.75L8 13.75L3 10.75V5.25L8 2.25Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M8 2.25V8M8 8L13 5.25M8 8L3 5.25"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.82"
          />
          <circle cx="8" cy="8" r="1.65" className="brand-prism-core" />
        </svg>
      </span>
      <span className="brand-wordmark" translate="no">
        lablink
      </span>
    </div>
  );
}

function Login({
  onLogin,
  bootError,
  onRetry,
}: {
  onLogin: (u: User) => void;
  bootError: string;
  onRetry: () => void;
}) {
  const [params] = useSearchParams();
  const [register, setRegister] = useState(
    () => params.get("mode") === "register",
  ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const navigate = useNavigate();
  const publicDemo = import.meta.env.VITE_HOSTED_DEMO === "true";

  useEffect(() => {
    setRegister(params.get("mode") === "register");
  }, [params]);

  const submit = async (body: Record<string, string>, demo = false) => {
    setBusy(true);
    setError("");
    try {
      const result = await api<{ user: User }>(
        register && !demo ? "/auth/register" : "/auth/login",
        json("POST", body),
      );
      onLogin(result.user);
      navigate("/");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-topbar">
        <Link to="/" className="login-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Trang chủ</span>
        </Link>
        <div className="heading-actions-group">
          <span className="login-topbar-meta">UIT · SEApp 2026</span>
          <ThemeToggle />
        </div>
      </div>

      <div className="login-form-stage">
        <section
          className={publicDemo ? "login-card public-demo" : "login-card"}
          aria-labelledby="login-heading"
        >
          <div className="login-brand">
            <Brand />
          </div>
          <header className="login-head">
            <h2 id="login-heading">
              {publicDemo
                ? "Trải nghiệm LabLink"
                : register
                  ? "Tạo tài khoản"
                  : "Chào bạn trở lại."}
            </h2>
            <p className="login-subtitle">
              {publicDemo
                ? "Chọn vai trò để vào bản demo."
                : register
                  ? "Tạo hồ sơ để bắt đầu khám phá phòng lab tại UIT."
                  : "Đăng nhập để tiếp tục với LabLink UIT."}
            </p>
          </header>

          {bootError && (
            <div className="notice notice-error">
              <div>
                {bootError}{" "}
                <button type="button" className="text-button" onClick={onRetry}>
                  Kết nối lại
                </button>
              </div>
            </div>
          )}

          <form
            className="login-form"
            hidden={publicDemo}
            onSubmit={(e) => {
              e.preventDefault();
              const data = Object.fromEntries(
                new FormData(e.currentTarget),
              ) as Record<string, string>;
              void submit(data);
            }}
          >
            {register && (
              <label>
                Họ và tên
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  placeholder="Nguyễn Minh Anh"
                />
              </label>
            )}
            <label>
              Email
              <input
                name="email"
                type="email"
                required
                spellCheck={false}
                autoComplete="email"
                placeholder="mssv@gm.uit.edu.vn"
              />
            </label>
            <label>
              Mật khẩu
              <input
                name="password"
                type="password"
                required
                minLength={register ? 10 : 1}
                maxLength={128}
                autoComplete={register ? "new-password" : "current-password"}
                placeholder={
                  register ? "Ít nhất 10 ký tự" : "Nhập mật khẩu của bạn"
                }
              />
            </label>
            {register && (
              <label>
                Bạn tham gia với vai trò
                <select name="role">
                  <option value="student">Sinh viên UIT</option>
                  <option value="lecturer">Giảng viên / Quản lý lab UIT</option>
                </select>
              </label>
            )}
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="button primary full login-submit"
            >
              {busy ? (
                <LoaderCircle size={16} className="spin" aria-hidden="true" />
              ) : null}
              {register ? "Tạo tài khoản" : "Đăng nhập"}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>

          <p className="switch-auth" hidden={publicDemo}>
            {register ? "Đã có tài khoản?" : "Chưa có tài khoản?"}{" "}
            <button
              type="button"
              onClick={() => {
                setRegister(!register);
                setError("");
              }}
              className="text-button"
            >
              {register ? "Đăng nhập" : "Đăng ký"}
            </button>
          </p>

          <div className="demo-divider" hidden={publicDemo}>
            <span>Hoặc dùng tài khoản demo</span>
          </div>

          <div className="demo-buttons">
            <button
              type="button"
              disabled={busy}
              className="button secondary"
              onClick={() =>
                void submit(
                  { email: "student@lablink.demo", password: "Demo@2026!" },
                  true,
                )
              }
            >
              <UserRound size={15} aria-hidden="true" />
              Sinh viên
            </button>
            <button
              type="button"
              disabled={busy}
              className="button secondary"
              onClick={() =>
                void submit(
                  { email: "lecturer@lablink.demo", password: "Demo@2026!" },
                  true,
                )
              }
            >
              <FlaskConical size={15} aria-hidden="true" />
              Giảng viên
            </button>
          </div>

          {publicDemo && error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}

          <p className="demo-note">
            Dữ liệu minh họa dùng chung để trải nghiệm luồng ứng tuyển.
            {publicDemo && (
              <> Bản công khai chỉ dùng thông tin giả lập, đã tắt đăng ký và tải tệp.</>
            )}
          </p>
        </section>
        <p className="login-footer">UIT · SEApp 2026</p>
      </div>
    </div>
  );
}

function Shell({
  children,
  onLogout,
}: {
  children: ReactNode;
  onLogout: () => void;
}) {
  const { user, applications } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false),
    [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
      try {
        return localStorage.getItem("lablink-sidebar-collapsed") === "true";
      } catch {
        return false;
      }
    }),
    [notifications, setNotifications] = useState(false),
    [topSearch, setTopSearch] = useState(""),
    [searchFocused, setSearchFocused] = useState(false),
    [navActive, setNavActive] = useState<{ y: number; h: number; ready: boolean }>({
      y: 0,
      h: 36,
      ready: false,
    });
  const searchInputRef = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const hoverPillRef = useRef<HTMLSpanElement>(null);
  const hoverStateRef = useRef({
    currentY: 0,
    targetY: 0,
    currentH: 36,
    targetH: 36,
    visible: false,
    initialized: false,
    rafId: 0,
  });

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("lablink-sidebar-collapsed", String(next));
      } catch {
        /* Keep collapsed preference in memory when storage is unavailable. */
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
          target.isContentEditable);

      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !isTyping
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "b") return;
      if (window.innerWidth <= 960) return;
      if (isTyping) return;
      e.preventDefault();
      toggleSidebar();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleSidebar]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const activeEl = nav.querySelector<HTMLElement>(".nav-item.active");
    if (activeEl) {
      setNavActive({
        y: activeEl.offsetTop,
        h: activeEl.offsetHeight,
        ready: true,
      });
    } else {
      setNavActive((prev) => (prev.ready ? { ...prev, ready: false } : prev));
    }
  }, [location.pathname, user.role]);

  useEffect(() => {
    return () => {
      if (hoverStateRef.current.rafId) {
        window.cancelAnimationFrame(hoverStateRef.current.rafId);
      }
    };
  }, []);

  const stepHoverPill = useCallback(() => {
    const s = hoverStateRef.current;
    const pill = hoverPillRef.current;
    if (!pill) {
      s.rafId = 0;
      return;
    }

    const dy = s.targetY - s.currentY;
    const dh = s.targetH - s.currentH;
    s.currentY += dy * 0.24;
    s.currentH += dh * 0.24;

    const stretchY = 1 + Math.min(0.08, Math.abs(dy) * 0.0035);
    const stretchX = 1 - Math.min(0.015, Math.abs(dy) * 0.0006);

    pill.style.transform = `translate3d(0, ${s.currentY.toFixed(2)}px, 0) scale(${stretchX.toFixed(4)}, ${stretchY.toFixed(4)})`;
    pill.style.height = `${s.currentH.toFixed(1)}px`;

    if (Math.abs(dy) > 0.15 || Math.abs(dh) > 0.15) {
      s.rafId = window.requestAnimationFrame(stepHoverPill);
    } else {
      s.currentY = s.targetY;
      s.currentH = s.targetH;
      pill.style.transform = `translate3d(0, ${s.currentY.toFixed(2)}px, 0) scale(1, 1)`;
      pill.style.height = `${s.currentH.toFixed(1)}px`;
      s.rafId = 0;
    }
  }, []);

  const moveHoverPill = useCallback(
    (el: HTMLElement, pointerClientY?: number) => {
      const s = hoverStateRef.current;
      const pill = hoverPillRef.current;
      let targetY = el.offsetTop;
      if (pointerClientY !== undefined) {
        const rect = el.getBoundingClientRect();
        const relY = pointerClientY - rect.top - rect.height / 2;
        targetY += Math.max(-4, Math.min(4, relY * 0.18));
      }
      s.targetY = targetY;
      s.targetH = el.offsetHeight;

      if (!s.initialized) {
        s.currentY = targetY;
        s.currentH = el.offsetHeight;
        s.initialized = true;
      }
      if (!s.visible) {
        s.visible = true;
        pill?.classList.add("is-visible");
      }
      if (!s.rafId) {
        s.rafId = window.requestAnimationFrame(stepHoverPill);
      }
    },
    [stepHoverPill],
  );

  const hideHoverPill = useCallback(() => {
    const s = hoverStateRef.current;
    s.visible = false;
    hoverPillRef.current?.classList.remove("is-visible");
  }, []);

  useEffect(() => {
    if (location.pathname === "/explore") {
      setTopSearch(new URLSearchParams(location.search).get("q") || "");
    }
  }, [location.pathname, location.search]);

  const handleTopSearchChange = (value: string) => {
    setTopSearch(value);
    if (location.pathname === "/explore") {
      const next = new URLSearchParams(location.search);
      if (value.trim()) next.set("q", value);
      else next.delete("q");
      const qs = next.toString();
      navigate(`/explore${qs ? `?${qs}` : ""}`, { replace: true });
    }
  };

  const handleTopSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(
      location.pathname === "/explore" ? location.search : "",
    );
    if (topSearch.trim()) next.set("q", topSearch.trim());
    else next.delete("q");
    const qs = next.toString();
    navigate(`/explore${qs ? `?${qs}` : ""}`);
  };

  const clearTopSearch = () => {
    setTopSearch("");
    if (location.pathname === "/explore") {
      const next = new URLSearchParams(location.search);
      next.delete("q");
      const qs = next.toString();
      navigate(`/explore${qs ? `?${qs}` : ""}`, { replace: true });
    }
  };

  const links = [
    { to: "/", icon: LayoutDashboard, label: "Tổng quan", exact: true },
    { to: "/explore", icon: Compass, label: "Khám phá phòng lab" },
    {
      to: "/applications",
      icon: Layers3,
      label: user.role === "lecturer" ? "Quản lý ứng tuyển" : "Hồ sơ ứng tuyển",
    },
    { to: "/assistant", icon: Sparkles, label: "Trợ lý nghiên cứu", ai: true },
    ...(user.role === "lecturer"
      ? [{ to: "/manage", icon: FlaskConical, label: "Phòng lab của tôi" }]
      : []),
    { to: "/profile", icon: UserRound, label: "Hồ sơ của tôi" },
  ];

  const current =
    location.pathname === "/"
      ? "Tổng quan"
      : location.pathname === "/explore"
        ? "Khám phá phòng lab"
        : location.pathname === "/applications"
          ? user.role === "lecturer"
            ? "Quản lý ứng tuyển"
            : "Hồ sơ ứng tuyển"
          : location.pathname === "/assistant"
            ? "Trợ lý nghiên cứu"
            : location.pathname === "/manage"
              ? "Phòng lab của tôi"
              : "Hồ sơ của tôi";

  return (
    <div className={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <a href="#main-content" className="skip-link">
        Chuyển tới nội dung chính
      </a>
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        id="app-sidebar"
        aria-hidden={sidebarCollapsed && !mobileOpen ? true : undefined}
        className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}
      >
        <div className="sidebar-header">
          <Link to="/" className="brand-link" aria-label="LabLink tổng quan">
            <Brand />
          </Link>
          <button
            type="button"
            className="icon-button sidebar-close"
            aria-label="Đóng điều hướng"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="sidebar-body">
          <nav
            ref={navRef}
            aria-label="Điều hướng chính"
            onMouseLeave={hideHoverPill}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                hideHoverPill();
              }
            }}
          >
            <span
              ref={hoverPillRef}
              className="nav-hover-pill"
              aria-hidden="true"
            />
            <span
              className={`nav-active-pill ${navActive.ready ? "is-ready" : ""}`}
              aria-hidden="true"
              style={{
                transform: `translate3d(0, ${navActive.y}px, 0)`,
                height: `${navActive.h}px`,
              }}
            />
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.exact}
                onMouseEnter={(e) => moveHoverPill(e.currentTarget)}
                onMouseMove={(e) => moveHoverPill(e.currentTarget, e.clientY)}
                onFocus={(e) => moveHoverPill(e.currentTarget)}
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`
                }
              >
                <l.icon size={17} strokeWidth={1.75} aria-hidden="true" />
                <span>{l.label}</span>
                {l.ai && <span className="nav-ai">AI</span>}
                {l.to === "/applications" && applications.length > 0 && (
                  <span className="nav-count">{applications.length}</span>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <div className="sidebar-user-row">
              <button
                type="button"
                className="sidebar-user-info"
                onClick={() => navigate("/profile")}
              >
                <span className="avatar sm">{initials(user.name)}</span>
                <span className="sidebar-user-meta">
                  <strong>{user.name.split(" ").slice(-2).join(" ")}</strong>
                  <small>
                    {user.role === "student"
                      ? user.major || "Sinh viên UIT"
                      : "Giảng viên UIT"}
                  </small>
                </span>
              </button>
              <button
                type="button"
                className="icon-button sidebar-logout-icon"
                onClick={onLogout}
                title="Đăng xuất"
                aria-label="Đăng xuất"
              >
                <LogOut size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-inner">
            <div className="breadcrumbs">
              <button
                type="button"
                className="icon-button mobile-menu"
                aria-label="Mở điều hướng"
                onClick={() => setMobileOpen(true)}
              >
                <Menu size={19} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-button sidebar-toggle"
                onClick={toggleSidebar}
                aria-label={
                  sidebarCollapsed
                    ? "Hiện thanh điều hướng"
                    : "Ẩn thanh điều hướng"
                }
                title={
                  sidebarCollapsed
                    ? "Hiện thanh điều hướng (Ctrl+B)"
                    : "Ẩn thanh điều hướng (Ctrl+B)"
                }
                aria-expanded={!sidebarCollapsed}
                aria-controls="app-sidebar"
              >
                <Menu size={18} aria-hidden="true" />
              </button>
              {sidebarCollapsed && (
                <>
                  <Link
                    to="/"
                    className="brand-link topbar-brand"
                    aria-label="LabLink tổng quan"
                  >
                    <Brand />
                  </Link>
                  <span className="topbar-sep" aria-hidden="true" />
                </>
              )}
              <strong>{current}</strong>
            </div>

            <div className="topbar-actions">
              <form
                role="search"
                className={topSearch ? "top-search has-value" : "top-search"}
                onSubmit={handleTopSearchSubmit}
              >
                <Search size={15} className="top-search-icon" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={topSearch}
                  onChange={(e) => handleTopSearchChange(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      if (topSearch) {
                        clearTopSearch();
                      } else {
                        searchInputRef.current?.blur();
                      }
                    }
                  }}
                  aria-label="Tìm phòng lab, giảng viên, đề tài"
                  placeholder="Tìm phòng lab, giảng viên, đề tài…"
                />
                {!topSearch && !searchFocused && (
                  <kbd className="top-search-kbd" aria-hidden="true">
                    /
                  </kbd>
                )}
                {topSearch && (
                  <button
                    type="button"
                    className="top-search-clear"
                    onClick={clearTopSearch}
                    aria-label="Xóa từ khóa tìm kiếm"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
              </form>

              <ThemeToggle />

              <button
                type="button"
                className="icon-button notification-button"
                onClick={() => setNotifications(true)}
                aria-label="Xem cập nhật ứng tuyển"
              >
                <Bell size={17} aria-hidden="true" />
                {applications.length > 0 && <span className="notif-dot" />}
              </button>

              <button
                type="button"
                className="header-logout"
                onClick={onLogout}
                aria-label="Đăng xuất"
                title="Đăng xuất"
              >
                <LogOut size={15} aria-hidden="true" />
                <span>Đăng xuất</span>
              </button>
            </div>
          </div>
        </header>
        {import.meta.env.VITE_HOSTED_DEMO === "true" && (
          <aside className="hosted-demo-note" aria-label="Thông báo demo">
            Demo công khai · Chỉ nhập thông tin giả lập. Tài khoản dùng chung và dữ liệu có thể bị đặt lại.
          </aside>
        )}
        <main id="main-content">{children}</main>
      </div>

      {notifications && (
        <Modal
          title="Cập nhật ứng tuyển"
          subtitle="Trạng thái mới nhất của các hồ sơ bạn được phép xem."
          onClose={() => setNotifications(false)}
        >
          {applications.length ? (
            <div className="notification-list">
              {[...applications]
                .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
                .slice(0, 8)
                .map((a) => (
                  <button
                    key={a.id}
                    onClick={() => {
                      setNotifications(false);
                      navigate("/applications");
                    }}
                  >
                    <div>
                      <strong>
                        {user.role === "lecturer" ? a.student_name : a.lab_name}
                      </strong>
                      <small>
                        {a.lab_name} · {dateLabel(a.updated_at)}
                      </small>
                    </div>
                    <Status status={a.status} />
                  </button>
                ))}
            </div>
          ) : (
            <Empty
              title="Chưa có cập nhật"
              text="Các thay đổi trạng thái ứng tuyển sẽ xuất hiện tại đây."
            />
          )}
        </Modal>
      )}
    </div>
  );
}
