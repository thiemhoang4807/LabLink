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
  Navigate,
  Link,
} from "react-router-dom";
import {
  LayoutDashboard,
  Compass,
  Layers3,
  Sparkles,
  UserRound,
  LogOut,
  ArrowUpRight,
  ArrowRight,
  Bell,
  Search,
  Menu,
  X,
  FlaskConical,
  ChevronDown,
  BookOpen,
  ShieldCheck,
  LoaderCircle,
  GraduationCap,
  Lightbulb,
} from "lucide-react";
import { api, json, errorMessage, ApiError } from "./api";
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
    };
    window.addEventListener("lablink:unauthorized", expired);
    return () => window.removeEventListener("lablink:unauthorized", expired);
  }, []);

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
        <Login onLogin={login} bootError={bootError} onRetry={boot} />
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
        >
          <span>{toast.message}</span>
          <button aria-label="Đóng thông báo" onClick={() => setToast(null)}>
            <X size={18} />
          </button>
        </div>
      )}
    </>
  );
}

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <i />
        <b>L</b>
      </span>
      <span>
        lablink<span className="brand-dot">.</span>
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
  const [register, setRegister] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const navigate = useNavigate();
  const publicDemo = import.meta.env.VITE_HOSTED_DEMO === "true";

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
      <section className="login-story">
        <Brand />
        <div className="story-content">
          <span className="eyebrow light">MỘT Ý TƯỞNG. NHIỀU KHẢ NĂNG.</span>
          <h1>
            Nghiên cứu hay
            <br />
            bắt đầu từ một
            <br />
            <em>kết nối đúng.</em>
          </h1>
          <p>
            Tìm người hướng dẫn, khám phá phòng lab tại Trường Đại học Công nghệ
            Thông tin (UIT) và đưa ý tưởng của bạn tiến xa hơn.
          </p>
          <div className="orbit-art" aria-hidden="true">
            <div className="orbit one" />
            <div className="orbit two" />
            <div className="orbit three" />
            <span className="orbit-node node-one">
              <FlaskConical size={24} />
            </span>
            <span className="orbit-node node-two">
              <BookOpen size={24} />
            </span>
            <span className="orbit-node node-three">
              <Sparkles size={24} />
            </span>
            <div className="orbit-center">
              <span>Ý TƯỞNG</span>
              <ArrowUpRight size={52} />
            </div>
          </div>
        </div>
        <div className="story-footer">
          <span>TRƯỜNG ĐH CÔNG NGHỆ THÔNG TIN · ĐHQG-HCM</span>
          <span>SEApp 2026 ↗</span>
        </div>
      </section>
      <section className="login-form-area">
        <div className="login-top">
          KHÔNG GIAN KẾT NỐI NGHIÊN CỨU UIT <span>●</span>
        </div>
        <div className={publicDemo ? "login-form public-demo" : "login-form"}>
          <span className="eyebrow">CHÀO MỪNG ĐẾN LABLINK UIT</span>
          <h2>{publicDemo ? "Trải nghiệm LabLink" : register ? "Bắt đầu hành trình." : "Chào bạn trở lại."}</h2>
          <p>
            {publicDemo
              ? "Chọn vai trò để vào bản demo."
              : register
                ? "Tạo hồ sơ để khám phá cơ hội nghiên cứu phù hợp tại UIT."
                : "Ý tưởng tiếp theo đang chờ bạn khám phá."}
          </p>
          {bootError && (
            <div className="notice notice-error">
              <div>
                {bootError}{" "}
                <button className="text-button" onClick={onRetry}>
                  Kết nối lại
                </button>
              </div>
            </div>
          )}
          <form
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
            <button disabled={busy} className="button primary full">
              {busy ? <LoaderCircle size={18} className="spin" /> : null}
              {register ? "Tạo tài khoản" : "Đăng nhập"}
              <ArrowRight size={18} />
            </button>
          </form>
          <p className="switch-auth" hidden={publicDemo}>
            {register ? "Bạn đã có tài khoản?" : "Bạn chưa có tài khoản?"}{" "}
            <button
              onClick={() => {
                setRegister(!register);
                setError("");
              }}
              className="text-button"
            >
              {register ? "Đăng nhập" : "Đăng ký ngay"}
            </button>
          </p>
          <div className="demo-divider" hidden={publicDemo}>
            <span>KHÁM PHÁ BẢN DEMO</span>
          </div>
          <div className="demo-buttons">
            <button
              disabled={busy}
              className="button secondary"
              onClick={() =>
                void submit(
                  { email: "student@lablink.demo", password: "Demo@2026!" },
                  true,
                )
              }
            >
              <UserRound size={17} />
              Sinh viên
            </button>
            <button
              disabled={busy}
              className="button secondary"
              onClick={() =>
                void submit(
                  { email: "lecturer@lablink.demo", password: "Demo@2026!" },
                  true,
                )
              }
            >
              <FlaskConical size={17} />
              Giảng viên
            </button>
          </div>
          {publicDemo && error && <p className="field-error" role="alert">{error}</p>}
          <p className="demo-note">
            Dữ liệu minh họa. Tài khoản demo dùng chung để trải nghiệm luồng ứng
            tuyển tại UIT.
            {publicDemo && (
              <> Dùng thông tin giả lập. Bản công khai đã tắt đăng ký và tải CV/bảng điểm.</>
            )}
          </p>
        </div>
        <div className="login-bottom">
          <ShieldCheck size={15} />
          Quyền riêng tư là một phần của mọi kết nối.
        </div>
      </section>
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
  const { user, labs, applications } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false),
    [notifications, setNotifications] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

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
    location.pathname === "/" ? "Tổng quan" : location.pathname === "/explore" ? "Khám phá phòng lab" : location.pathname === "/applications" ? (user.role === "lecturer" ? "Quản lý ứng tuyển" : "Hồ sơ ứng tuyển") : location.pathname === "/assistant" ? "Trợ lý nghiên cứu" : location.pathname === "/manage" ? "Phòng lab của tôi" : "Hồ sơ của tôi";

  const openLabsCount = labs.filter((l) => l.is_open).length;

  return (
    <div className="app-shell">
      {mobileOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />
      )}
      <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <Link to="/" className="brand-link" aria-label="LabLink tổng quan">
          <Brand />
        </Link>
        <div className="workspace-pill">
          <span className="workspace-dot" />
          <span>
            Không gian {user.role === "student" ? "sinh viên" : "giảng viên"} · UIT
          </span>
        </div>
        <nav aria-label="Điều hướng chính">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.exact}
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
            >
              <l.icon size={18} strokeWidth={1.8} />
              <span>{l.label}</span>
              {l.ai && <span className="nav-ai">AI</span>}
              {l.to === "/applications" && applications.length > 0 && (
                <span className="nav-count">{applications.length}</span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <div>
              <Lightbulb size={16} className="note-star" />
              <span>Cơ hội nghiên cứu UIT</span>
            </div>
            <p>
              Hiện có {openLabsCount} phòng lab đang mở nhận hồ sơ trong ứng dụng.
            </p>
          </div>
          <div className="sidebar-user-row">
            <button
              className="sidebar-user-info"
              onClick={() => navigate("/profile")}
            >
              <span className="avatar">{initials(user.name)}</span>
              <span>
                <strong>{user.name.split(" ").slice(-2).join(" ")}</strong>
                <small>
                  {user.role === "student"
                    ? (user.major || "Sinh viên UIT")
                    : "Giảng viên UIT"}
                </small>
              </span>
            </button>
            <button
              className="icon-button sidebar-logout-icon"
              onClick={onLogout}
              title="Đăng xuất"
              aria-label="Đăng xuất"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-button mobile-menu"
              aria-label="Mở điều hướng"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={22} />
            </button>
            <GraduationCap size={17} />
            <span className="breadcrumb-slash">/</span>
            <strong>{current}</strong>
          </div>
          <div className="topbar-actions">
            <button className="top-search" onClick={() => navigate("/explore")}>
              <span>Tìm phòng lab, giảng viên, đề tài...</span>
              <Search size={15} className="top-search-icon" />
            </button>
            <button
              className="icon-button notification-button"
              onClick={() => setNotifications(true)}
              aria-label="Xem cập nhật ứng tuyển"
            >
              <Bell size={19} />
              {applications.length > 0 && <span className="notif-dot" />}
            </button>
            <button className="header-logout" onClick={onLogout} aria-label="Đăng xuất"><LogOut size={16} /><span>Đăng xuất</span></button>
            <span className="role-pill-top">
              {user.role === "student" ? "SINH VIÊN" : "GIẢNG VIÊN"}
            </span>
            <button
              className="top-user-trigger"
              onClick={() => navigate("/profile")}
              title={user.name}
            >
              <span className="top-avatar">{initials(user.name)}</span>
              <ChevronDown size={14} />
            </button>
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
