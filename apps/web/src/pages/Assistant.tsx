import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  BookOpen,
  ShieldCheck,
  LoaderCircle,
  RotateCcw,
  Paperclip,
  SlidersHorizontal,
  Send,
  Database,
  Download,
  HelpCircle,
  GraduationCap,
  CheckCircle2,
  Compass,
  Layers3,
  ArrowUpRight,
  FlaskConical,
} from "lucide-react";
import { useApp } from "../App";
import { api, json, errorMessage } from "../api";
import type { ChatReply } from "../types";
import { initials, Notice } from "../components/ui";

const modeLabels: Record<string, string> = {
  local: "Truy xuất cục bộ · Vector + Từ khóa",
  local_fallback: "Truy xuất cục bộ · Dịch vụ AI dự phòng",
  openai: "Vector Match + OpenAI Academic Retrieval",
  openai_embeddings: "OpenAI Embedding · Xếp hạng cục bộ",
};

const safeSourceUrl = (url?: string) =>
  url &&
  (/^https?:\/\//.test(url) || /^\/api\/documents\/\d+\/download$/.test(url));

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  reply?: ChatReply;
  error?: boolean;
  time?: string;
}

interface SuggestedPrompt {
  q: string;
  meta: string;
  type: "lab" | "skill" | "topic";
}

export function Assistant() {
  const { user, labs, matches, applications } = useApp();
  const lecturer = user.role === "lecturer";
  const [messages, setMessages] = useState<ChatMessage[]>([]),
    [input, setInput] = useState(""),
    [busy, setBusy] = useState(false),
    [gpaFilter, setGpaFilter] = useState(false),
    [apiPrompts, setApiPrompts] = useState<SuggestedPrompt[] | null>(null);

  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  useEffect(() => {
    let active = true;
    api<{ prompts?: string[]; suggestions?: string[] } | string[]>(
      "/ai/suggestions",
    )
      .then((res) => {
        if (!active) return;
        const rawList = Array.isArray(res)
          ? res
          : res.prompts || res.suggestions || [];
        if (rawList.length > 0) {
          setApiPrompts(
            rawList.map((q) => ({
              q,
              meta: "Gợi ý trực tiếp từ hệ thống AI UIT",
              type: "topic" as const,
            })),
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user.id]);

  const dynamicPrompts = useMemo<SuggestedPrompt[]>(() => {
    if (apiPrompts && apiPrompts.length > 0) return apiPrompts;

    const list: SuggestedPrompt[] = [];

    if (lecturer) {
      const ownedLabs = labs.filter((l) => l.owner_id === user.id);
      const targetLabs = ownedLabs.length > 0 ? ownedLabs : labs;

      targetLabs.slice(0, 2).forEach((lab) => {
        const reqSkills = lab.skills?.slice(0, 2).join(", ");
        list.push({
          q: reqSkills
            ? `Tìm ứng viên có kỹ năng ${reqSkills} và GPA >= ${lab.min_gpa.toFixed(1)} phù hợp với ${lab.name}`
            : `Tìm sinh viên phù hợp với định hướng của ${lab.name}`,
          meta: `${lab.name} • Yêu cầu GPA ≥ ${lab.min_gpa.toFixed(1)}`,
          type: "lab",
        });
      });

      const allTopics = [...new Set(targetLabs.flatMap((l) => l.topics))];
      if (allTopics.length > 0) {
        list.push({
          q: `Ai có kinh nghiệm và quan tâm đến chủ đề ${allTopics.slice(0, 2).join(" hoặc ")}?`,
          meta: `Đối sánh từ ${applications.length} hồ sơ ứng tuyển trên hệ thống`,
          type: "topic",
        });
      }
    } else {
      const rankedLabs = [...labs].sort(
        (a, b) =>
          (matches.find((m) => m.lab_id === b.id)?.score || 0) -
          (matches.find((m) => m.lab_id === a.id)?.score || 0),
      );

      if (rankedLabs[0]) {
        const topLab = rankedLabs[0];
        const topMatch = matches.find((m) => m.lab_id === topLab.id);
        list.push({
          q: `Đánh giá mức độ phù hợp của hồ sơ tôi với ${topLab.name}`,
          meta: topMatch
            ? `${Math.round(topMatch.score)}% phù hợp • ${topLab.lecturer_name}`
            : `${topLab.lecturer_name} • GPA ≥ ${topLab.min_gpa.toFixed(1)}`,
          type: "lab",
        });
      }

      if (user.skills?.length > 0 || user.interests?.length > 0) {
        const skText = user.skills?.slice(0, 2).join(", ");
        const intText = user.interests?.slice(0, 2).join(", ");
        list.push({
          q:
            skText && intText
              ? `Tìm phòng lab tại UIT nghiên cứu về ${intText} phù hợp với kỹ năng ${skText} của tôi`
              : skText
                ? `Tìm phòng lab tại UIT đang cần kỹ năng ${skText}`
                : `Tìm phòng lab tại UIT có hướng nghiên cứu về ${intText}`,
          meta: `Dựa trên hồ sơ API (${user.skills?.length || 0} kỹ năng${user.gpa != null ? ` • GPA ${user.gpa.toFixed(2)}` : ""})`,
          type: "skill",
        });
      }

      const apiTopics = [...new Set(labs.flatMap((l) => l.topics))];
      if (apiTopics.length > 0) {
        const targetTopic =
          apiTopics.find((t) => !user.interests?.includes(t)) || apiTopics[0];
        const countLabWithTopic = labs.filter((l) =>
          l.topics.includes(targetTopic),
        ).length;
        list.push({
          q: `Phòng lab nào tại UIT đang mở tuyển hướng nghiên cứu ${targetTopic}?`,
          meta: `Có ${countLabWithTopic} phòng lab liên quan tại UIT`,
          type: "topic",
        });
      }
    }

    return list;
  }, [apiPrompts, lecturer, labs, matches, applications.length, user]);

  const nowTime = () =>
    new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

  const send = async (text: string) => {
    if (!text.trim() || busy) return;
    const query =
      gpaFilter && !text.includes("GPA")
        ? `${text} (Ưu tiên lọc GPA >= 3.5)`
        : text;
    setInput("");
    setMessages((m) => [
      ...m,
      { role: "user", content: text, time: nowTime() },
    ]);
    setBusy(true);
    try {
      const reply = await api<ChatReply>(
        "/ai/chat",
        json("POST", { message: query }),
      );
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: reply.answer,
          reply,
          time: nowTime(),
        },
      ]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: errorMessage(e),
          error: true,
          time: nowTime(),
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const exportNotes = () => {
    const content = messages
      .map(
        (m) =>
          `[${m.role === "assistant" ? "LabLink AI" : user.name}]: ${m.content}`,
      )
      .join("\n\n");
    const blob = new Blob([content || "Ghi chú tư vấn học thuật LabLink UIT"], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "LabLink_UIT_AI_Notes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const userSkills = user.skills || [];
  const userInterests = user.interests || [];
  const shortName = user.name.split(" ").slice(-2).join(" ");

  return (
    <div className="page assistant-page">
      <div className="page-heading assistant-top-heading">
        <div className="assistant-title-left">
          <span className="assistant-brain-badge">
            <Sparkles size={18} />
          </span>
          <div>
            <div className="assistant-title-row">
              <h1>Trợ lý nghiên cứu AI</h1>
              <span className="rag-version-pill">UIT ACADEMIC RAG V3.2</span>
            </div>
            <p>
              Hỗ trợ đối sánh năng lực thực tế, định hướng đề tài & công bố bài
              báo khoa học tại Trường ĐH Công nghệ Thông tin
            </p>
          </div>
        </div>
        <div className="heading-actions-group">
          <button
            type="button"
            className="button secondary small"
            disabled={busy || !messages.length}
            onClick={() => {
              setMessages([]);
              setInput("");
            }}
          >
            <RotateCcw size={14} />
            Xóa đoạn hội thoại
          </button>
          <button
            type="button"
            className="button primary small"
            onClick={exportNotes}
          >
            <Download size={14} />
            Xuất ghi chú
          </button>
        </div>
      </div>

      <div className="assistant-layout">
        <section className="chat-panel">
          <div className="chat-panel-header">
            <div className="chat-header-left">
              <span className="assistant-avatar">
                <Sparkles size={18} />
              </span>
              <div>
                <div className="chat-header-name-row">
                  <strong>LabLink AI Assistant</strong>
                  <span className="online-chip">
                    <i />
                    Online
                  </span>
                </div>
                <span>Trợ lý đối sánh phòng lab UIT & định hướng học thuật</span>
              </div>
            </div>
            <div className="vector-Engine-badge">
              <Database size={13} />
              <span>Vector Match + OpenAI Academic Retrieval</span>
            </div>
          </div>

          <div className="chat-messages">
            <article className="chat-message assistant">
              <span className="assistant-avatar">
                <Sparkles size={16} />
              </span>
              <div className="chat-message-content">
                <div className="chat-bubble-assistant">
                  <p className="welcome-sync-line">
                    Chào <strong>{shortName}</strong>!{" "}
                    {userSkills.length > 0 || user.gpa != null ? (
                      <>
                        Tôi đã đồng bộ dữ liệu từ hồ sơ của bạn
                        {userSkills.slice(0, 3).map((sk) => (
                          <span key={sk} className="inline-code-pill">
                            {sk}
                          </span>
                        ))}
                        {user.gpa != null && (
                          <span className="inline-code-pill">
                            GPA {user.gpa.toFixed(2)}
                          </span>
                        )}
                        {userInterests.length > 0 && (
                          <>
                            {" "}
                            với định hướng quan tâm về{" "}
                            <strong>{userInterests.join(" & ")}</strong>
                          </>
                        )}
                        .
                      </>
                    ) : (
                      <>
                        Hệ thống đã kết nối với dữ liệu của{" "}
                        <strong>{labs.length} phòng lab tại UIT</strong>.
                      </>
                    )}
                  </p>
                  <p className="welcome-question-line">
                    {lecturer
                      ? "Bạn muốn tìm kiếm ứng viên theo kỹ năng, GPA hay đối sánh hồ sơ trong các phòng lab của mình?"
                      : "Bạn đang tìm kiếm phòng lab tại UIT có hướng nghiên cứu cụ thể nào, hay cần đánh giá tính phù hợp với đợt tuyển kỳ này?"}
                  </p>
                </div>
                <span className="chat-timestamp">
                  Đồng bộ từ API hồ sơ & phòng lab UIT
                </span>
              </div>
            </article>

            {messages.map((m, i) => (
              <article
                className={`chat-message ${m.role} ${m.error ? "chat-error" : ""}`}
                key={i}
              >
                <span
                  className={
                    m.role === "assistant" ? "assistant-avatar" : "avatar"
                  }
                >
                  {m.role === "assistant" ? (
                    <Sparkles size={16} />
                  ) : (
                    initials(user.name)
                  )}
                </span>
                <div className="chat-message-content">
                  <div
                    className={
                      m.role === "assistant"
                        ? "chat-bubble-assistant"
                        : "chat-bubble-user"
                    }
                  >
                    <div className="preserve-lines">{m.content}</div>

                    {m.reply && (
                      <>
                        {m.reply.warning && <Notice>{m.reply.warning}</Notice>}
                        {m.reply.filters &&
                          JSON.stringify(m.reply.filters) !== "{}" && (
                            <div className="filter-summary">
                              <span>
                                Điều kiện đã hiểu:{" "}
                                {Object.entries(m.reply.filters)
                                  .filter(
                                    ([, v]) =>
                                      v != null &&
                                      (!Array.isArray(v) || v.length > 0),
                                  )
                                  .map(
                                    ([k, v]) =>
                                      `${k === "skills" ? "kỹ năng" : k === "topics" ? "chủ đề" : k.toUpperCase()}: ${Array.isArray(v) ? v.join(", ") : typeof v === "object" ? Object.values(v as Record<string, unknown>).join(" ") : String(v)}`,
                                  )
                                  .join(" · ")}
                              </span>
                            </div>
                          )}

                        {m.reply.sources?.length > 0 && (
                          <div className="chat-sources">
                            <small>
                              <BookOpen size={13} />
                              PHÒNG LAB & TÀI LIỆU THAM CHIẾU TỪ API
                            </small>
                            {m.reply.sources.map((s, j) => (
                              <div
                                className="source-lab-card"
                                key={`${s.id}-${j}`}
                              >
                                <span className="source-badge">
                                  {s.title
                                    .split(/\s+/)
                                    .slice(0, 2)
                                    .map((w) => w[0])
                                    .join("")
                                    .toUpperCase()}
                                </span>
                                <div className="source-card-body">
                                  <div className="source-card-top">
                                    {safeSourceUrl(s.url) ? (
                                      <a
                                        target="_blank"
                                        rel="noreferrer"
                                        href={s.url}
                                      >
                                        {s.title}
                                        <ArrowUpRight size={13} />
                                      </a>
                                    ) : s.type === "lab" && s.entity_id ? (
                                      <Link to={`/explore?lab=${s.entity_id}`}>
                                        {s.title}
                                        <ArrowUpRight size={13} />
                                      </Link>
                                    ) : (
                                      <strong>{s.title}</strong>
                                    )}
                                    {s.score != null && (
                                      <span className="match-pill">
                                        {Math.round(
                                          s.score <= 1 ? s.score * 100 : s.score,
                                        )}
                                        % Phù hợp
                                      </span>
                                    )}
                                  </div>
                                  {s.excerpt && <p>{s.excerpt}</p>}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  <span className="chat-timestamp">
                    {m.role === "assistant"
                      ? `${modeLabels[m.reply?.mode || "openai"] || "Truy xuất dữ liệu"} • ${m.time || ""}`
                      : `Đã gửi • ${m.time || ""}`}
                  </span>
                </div>
              </article>
            ))}

            {busy && (
              <div className="chat-thinking" role="status">
                <Sparkles className="pulse" size={17} />
                <span>Đang đối chiếu cơ sở dữ liệu phòng lab UIT…</span>
                <LoaderCircle className="spin" size={16} />
              </div>
            )}
            <div ref={bottom} />
          </div>

          <div className="chat-composer-area">
            <form
              className="chat-composer-box"
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
            >
              <textarea
                aria-label="Nhập câu hỏi cho trợ lý nghiên cứu"
                rows={2}
                value={input}
                maxLength={2000}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nhập câu hỏi về phòng lab tại UIT, giảng viên, kỹ năng hoặc đề tài nghiên cứu... (Enter để gửi, Shift+Enter xuống dòng)"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
              />
              <div className="composer-toolbar">
                <div className="composer-tools-left">
                  <Link to="/profile" className="composer-chip-btn">
                    <Paperclip size={13} />
                    <span>Đính kèm CV/Bảng điểm</span>
                  </Link>
                  <button
                    type="button"
                    className={`composer-chip-btn ${gpaFilter ? "active" : ""}`}
                    onClick={() => setGpaFilter(!gpaFilter)}
                  >
                    <SlidersHorizontal size={13} />
                    <span>Lọc GPA &gt;= 3.5</span>
                  </button>
                </div>
                <div className="composer-tools-right">
                  <span className="shift-hint">
                    Nhấn Shift + Enter để xuống hàng
                  </span>
                  <button
                    type="submit"
                    className="send-button"
                    disabled={busy || !input.trim()}
                    aria-label="Gửi câu hỏi"
                  >
                    {busy ? (
                      <LoaderCircle size={17} className="spin" />
                    ) : (
                      <Send size={16} />
                    )}
                  </button>
                </div>
              </div>
            </form>
            <div className="composer-verify-foot">
              <CheckCircle2 size={13} />
              <span>
                Các khuyến nghị phòng lab được xác thực từ cơ sở dữ liệu các
                nhóm nghiên cứu thuộc Trường ĐH Công nghệ Thông tin (UIT)
              </span>
            </div>
          </div>
        </section>

        <aside className="assistant-sidebar">
          <div className="panel assistant-side-card">
            <div className="side-card-head">
              <div className="side-card-title">
                <span className="side-icon-box">
                  <Layers3 size={16} />
                </span>
                <div>
                  <h3>Ngữ cảnh hồ sơ</h3>
                  <small>Dữ liệu tự động nạp từ API profile</small>
                </div>
              </div>
              <Link to="/profile" className="text-link">
                Chỉnh sửa
              </Link>
            </div>

            <div className="context-user-pill">
              <div className="context-user-left">
                <span
                  className="avatar"
                  style={{ width: 30, height: 30, fontSize: 11 }}
                >
                  {initials(user.name)}
                </span>
                <strong>{shortName}</strong>
              </div>
              <span className="context-gpa-badge">
                {user.gpa != null
                  ? `GPA ${user.gpa.toFixed(2)} / 4.0`
                  : "Chưa có GPA"}
              </span>
            </div>

            <div className="context-group">
              <span className="context-label">
                Kỹ năng kỹ thuật đã đối soát ({userSkills.length}):
              </span>
              {userSkills.length > 0 ? (
                <div className="context-tags">
                  {userSkills.map((sk) => (
                    <span key={sk} className="context-skill-tag">
                      {sk}
                    </span>
                  ))}
                </div>
              ) : (
                <small className="muted">Chưa cập nhật kỹ năng trong hồ sơ</small>
              )}
            </div>

            <div className="context-group">
              <span className="context-label">
                Đề tài quan tâm ({userInterests.length}):
              </span>
              {userInterests.length > 0 ? (
                <div className="context-tags">
                  {userInterests.map((it) => (
                    <span key={it} className="context-topic-tag">
                      {it}
                    </span>
                  ))}
                </div>
              ) : (
                <small className="muted">Chưa cập nhật chủ đề quan tâm</small>
              )}
            </div>
          </div>

          <div className="panel assistant-side-card">
            <div className="side-card-title">
              <span className="side-icon-box">
                <Compass size={16} />
              </span>
              <div>
                <h3>Câu hỏi gợi ý từ dữ liệu</h3>
                <small>
                  Tự động tổng hợp từ {labs.length} phòng lab tại UIT & hồ sơ của
                  bạn
                </small>
              </div>
            </div>

            {dynamicPrompts.length > 0 ? (
              <div className="popular-questions-list">
                {dynamicPrompts.map((item) => (
                  <button
                    type="button"
                    key={item.q}
                    className="popular-q-btn"
                    disabled={busy}
                    onClick={() => void send(item.q)}
                  >
                    {item.type === "lab" ? (
                      <FlaskConical size={16} className="popular-q-icon" />
                    ) : item.type === "skill" ? (
                      <GraduationCap size={16} className="popular-q-icon" />
                    ) : (
                      <HelpCircle size={16} className="popular-q-icon" />
                    )}
                    <div className="popular-q-copy">
                      <strong>{item.q}</strong>
                      <small>{item.meta}</small>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="muted small-text">
                Đang tải dữ liệu phòng lab UIT và hồ sơ từ máy chủ để tạo câu
                hỏi gợi ý…
              </p>
            )}
          </div>

          <div className="panel assistant-side-card">
            <div className="side-card-title">
              <span className="side-icon-box">
                <ShieldCheck size={16} />
              </span>
              <div>
                <h3>Chính sách minh bạch & Bản quyền</h3>
              </div>
            </div>

            <p className="policy-desc">
              LabLink cam kết mọi thông tin phòng lab, bài báo và cơ hội nghiên
              cứu đều được trích xuất từ{" "}
              <strong>hệ thống dữ liệu nghiên cứu thực tế của UIT</strong>.
            </p>

            <div className="policy-checks">
              <div>
                <CheckCircle2 size={15} />
                <span>
                  Không bịa đặt thông tin giảng viên & đề tài (Zero
                  Hallucination protocol)
                </span>
              </div>
              <div>
                <CheckCircle2 size={15} />
                <span>
                  Bảo mật 100% tài liệu và thông tin sinh viên tải lên
                </span>
              </div>
            </div>

            <div className="policy-foot">
              <Link to="/profile">Quản lý quyền dùng AI</Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}