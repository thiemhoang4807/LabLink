import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  BookOpen,
  LoaderCircle,
  RotateCcw,
  Paperclip,
  SlidersHorizontal,
  Send,
  Download,
  ArrowUpRight,
  Copy,
  Check,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "../App";
import { api, json, errorMessage } from "../api";
import type { ChatReply } from "../types";
import { initials, Notice } from "../components/ui";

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
}

export function Assistant() {
  const { user, labs, matches, applications } = useApp();
  const lecturer = user.role === "lecturer";
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [gpaFilter, setGpaFilter] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (copiedIdx === null) return;
    const t = window.setTimeout(() => setCopiedIdx(null), 1500);
    return () => window.clearTimeout(t);
  }, [copiedIdx]);

  const copyAnswer = async (text: string, idx: number) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedIdx(idx);
        return;
      }
    } catch {
      /* Fall back to temporary textarea copy below. */
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(ta);
      if (copied) setCopiedIdx(idx);
    } catch {
      /* Clipboard unavailable in restricted context. */
    }
  };

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  const dynamicPrompts = useMemo<SuggestedPrompt[]>(() => {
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
          meta: `${lab.name} · GPA ≥ ${lab.min_gpa.toFixed(1)}`,
        });
      });

      const allTopics = [...new Set(targetLabs.flatMap((l) => l.topics))];
      if (allTopics.length > 0) {
        list.push({
          q: `Ai có kinh nghiệm và quan tâm đến chủ đề ${allTopics.slice(0, 2).join(" hoặc ")}?`,
          meta: `Đối chiếu ${applications.length} hồ sơ ứng tuyển`,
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
            ? `Gợi ý ${Math.round(topMatch.score)}/100 · ${topLab.lecturer_name}`
            : `${topLab.lecturer_name} · GPA ≥ ${topLab.min_gpa.toFixed(1)}`,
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
          meta: `${user.skills?.length || 0} kỹ năng${user.gpa != null ? ` · GPA ${user.gpa.toFixed(2)}` : ""}`,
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
          q: `Phòng lab nào trên LabLink có hướng nghiên cứu ${targetTopic} và đang mở nhận hồ sơ?`,
          meta: `${countLabWithTopic} phòng lab liên quan`,
        });
      }
    }

    return [...list.slice(0, 3), { q: "RAG là gì?", meta: "Giải thích khái niệm" }];
  }, [lecturer, labs, matches, applications.length, user]);

  const nowTime = () =>
    new Date().toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });

  const send = async (text: string) => {
    if (!text.trim() || busy) return;
    setInput("");
    setMessages((m) => [
      ...m,
      { role: "user", content: text, time: nowTime() },
    ]);
    setBusy(true);
    try {
      const reply = await api<ChatReply>(
        "/ai/chat",
        json("POST", { message: text.trim(), ...(gpaFilter ? { minimum_gpa: 8 } : {}) }),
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
      <div className="page-heading">
        <div>
          <h1>Trợ lý nghiên cứu</h1>
          <p>
            Tìm phòng lab, đề tài và kiểm tra độ phù hợp theo hồ sơ của bạn.
          </p>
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
            <RotateCcw size={14} aria-hidden="true" />
            Xóa đoạn hội thoại
          </button>
          <button
            type="button"
            className="button primary small"
            onClick={exportNotes}
          >
            <Download size={14} aria-hidden="true" />
            Xuất ghi chú
          </button>
        </div>
      </div>

      <div className="assistant-layout">
        <section className="chat-panel" aria-label="Hội thoại với trợ lý">
          <div className="chat-messages">
            <article className="chat-message assistant">
              <span className="assistant-avatar" aria-hidden="true">
                <Sparkles size={15} />
              </span>
              <div className="chat-message-content">
                <div className="chat-bubble chat-bubble-assistant">
                  <p className="welcome-sync-line">
                    Chào <strong>{shortName}</strong>.{" "}
                    {userSkills.length > 0 || user.gpa != null ? (
                      <>
                        Hồ sơ hiện có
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
                            và quan tâm{" "}
                            <strong>{userInterests.join(", ")}</strong>
                          </>
                        )}
                        .
                      </>
                    ) : (
                      <>
                        Đã kết nối dữ liệu của{" "}
                        <strong>{labs.length} phòng lab tại UIT</strong>.
                      </>
                    )}
                  </p>
                  <p className="welcome-question-line">
                    {lecturer
                      ? "Bạn muốn tìm ứng viên theo kỹ năng, GPA hay đề tài nào?"
                      : "Bạn muốn tìm phòng lab theo hướng nghiên cứu hay kiểm tra độ phù hợp của hồ sơ?"}
                  </p>
                </div>
              </div>
            </article>

            {messages.length === 0 && dynamicPrompts.length > 0 && (
              <div
                className="chat-zero-prompts"
                aria-label="Gợi ý câu hỏi bắt đầu nhanh"
              >
                <span className="chat-zero-label">Gợi ý bắt đầu nhanh</span>
                <div className="chat-zero-list">
                  {dynamicPrompts.map((item) => (
                    <button
                      type="button"
                      key={item.q}
                      className="popular-q-btn"
                      disabled={busy}
                      onClick={() => void send(item.q)}
                    >
                      <strong>{item.q}</strong>
                      <small>{item.meta}</small>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => {
              const filterEntries = m.reply?.filters
                ? Object.entries(m.reply.filters).filter(
                    ([, v]) => v != null && (!Array.isArray(v) || v.length > 0),
                  )
                : [];

              return (
                <article
                  className={`chat-message ${m.role} ${m.error ? "chat-error" : ""}`}
                  key={i}
                >
                  <span
                    className={
                      m.role === "assistant" ? "assistant-avatar" : "avatar sm"
                    }
                    aria-hidden="true"
                  >
                    {m.role === "assistant" ? (
                      <Sparkles size={15} />
                    ) : (
                      initials(user.name)
                    )}
                  </span>
                  <div className="chat-message-content">
                    <div
                      className={
                        m.role === "assistant"
                          ? "chat-bubble chat-bubble-assistant"
                          : "chat-bubble chat-bubble-user"
                      }
                    >
                      <div className="preserve-lines">{m.content}</div>

                      {m.reply && (
                        <>
                          {m.reply.warning && (
                            <Notice>
                              {m.reply.warning}
                              {m.reply.warning.includes("đồng ý") && (
                                <>
                                  {" "}
                                  <Link to="/profile#privacy">
                                    Bật chia sẻ AI tại Hồ sơ
                                  </Link>
                                </>
                              )}
                            </Notice>
                          )}
                          {filterEntries.length > 0 && (
                            <div className="filter-summary">
                              <span className="filter-summary-label">
                                Điều kiện đã nhận diện:
                              </span>
                              <div className="filter-chips-row">
                                {filterEntries.map(([k, v]) => {
                                  const keyLabel =
                                    k === "skills"
                                      ? "Kỹ năng"
                                      : k === "topics"
                                        ? "Chủ đề"
                                        : k.toUpperCase();
                                  const valText = Array.isArray(v)
                                    ? v.join(", ")
                                    : typeof v === "object"
                                      ? Object.values(
                                          v as Record<string, unknown>,
                                        ).join(" ")
                                      : String(v);
                                  return (
                                    <span key={k} className="filter-chip">
                                      <strong>{keyLabel}:</strong> {valText}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {m.reply.sources?.length > 0 && (
                            <div className="chat-sources">
                              <small>
                                <BookOpen size={13} aria-hidden="true" />
                                Nguồn tham chiếu
                              </small>
                              {m.reply.sources.map((s, j) => (
                                <div
                                  className="source-lab-card"
                                  key={`${s.id}-${j}`}
                                >
                                  <span className="source-badge" aria-hidden="true">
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
                                          <ArrowUpRight
                                            size={13}
                                            aria-hidden="true"
                                          />
                                        </a>
                                      ) : s.type === "lab" && s.entity_id ? (
                                        <Link to={`/explore?lab=${s.entity_id}`}>
                                          {s.title}
                                          <ArrowUpRight
                                            size={13}
                                            aria-hidden="true"
                                          />
                                        </Link>
                                      ) : (
                                        <strong>{s.title}</strong>
                                      )}
                                      {s.score != null && (
                                        <span className="match-pill">
                                          {Math.round(
                                            s.score <= 1 ? s.score * 100 : s.score,
                                          )}
                                          % phù hợp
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

                      {m.role === "assistant" && !m.error && (
                        <div className="reply-meta-bar">
                          {m.reply && (
                            <span className="filter-chip">
                              {m.reply.mode === "gemini"
                                ? m.reply.model &&
                                  m.reply.model !== "gemini-3.5-flash-lite"
                                  ? `Gemini · ${m.reply.model}`
                                  : "Gemini 3.5 Flash-Lite"
                                : m.reply.mode === "gemini_embeddings"
                                  ? "Gemini Embeddings"
                                  : m.reply.mode === "openai"
                                    ? `AI ngoài${m.reply.model ? ` · ${m.reply.model}` : ""}`
                                    : m.reply.mode === "local_fallback"
                                      ? "Dự phòng nội bộ (local)"
                                      : m.reply.kind === "catalog"
                                        ? "Danh mục LabLink"
                                        : m.reply.kind === "conversation"
                                          ? "Hội thoại nội bộ"
                                          : "Truy xuất nội bộ (local)"}
                            </span>
                          )}
                          <button
                            type="button"
                            className="reply-copy-btn"
                            onClick={() => void copyAnswer(m.content, i)}
                          >
                            {copiedIdx === i ? (
                              <>
                                <Check size={12} aria-hidden="true" />
                                <span>Đã sao chép</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} aria-hidden="true" />
                                <span>Sao chép</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                    {m.time && <span className="chat-timestamp">{m.time}</span>}
                  </div>
                </article>
              );
            })}

            {busy && (
              <div className="chat-thinking" role="status">
                <LoaderCircle className="spin" size={15} aria-hidden="true" />
                <span>Đang soạn câu trả lời…</span>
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
                placeholder="Thử “Xin chào”, “RAG là gì?” hoặc hỏi về một phòng lab…"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
              />
              <div className="composer-toolbar">
                <div className="composer-tools-left">
                  {import.meta.env.VITE_HOSTED_DEMO !== "true" && (
                    <Link to="/profile" className="composer-chip-btn">
                      <Paperclip size={13} aria-hidden="true" />
                      <span>Đính kèm CV/Bảng điểm</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    className={`composer-chip-btn ${gpaFilter ? "active" : ""}`}
                    aria-pressed={gpaFilter}
                    onClick={() => setGpaFilter(!gpaFilter)}
                  >
                    <SlidersHorizontal size={13} aria-hidden="true" />
                    <span>Lọc GPA &gt;= 8.0</span>
                  </button>
                </div>
                <div className="composer-tools-right">
                  <span className="shift-hint">Shift + Enter để xuống dòng</span>
                  <button
                    type="submit"
                    className="send-button"
                    disabled={busy || !input.trim()}
                    aria-label="Gửi câu hỏi"
                  >
                    {busy ? (
                      <LoaderCircle size={16} className="spin" aria-hidden="true" />
                    ) : (
                      <Send size={15} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </section>

        <aside className="assistant-sidebar" aria-label="Thông tin ngữ cảnh">
          <div className="assistant-rail-section">
            <div className="assistant-rail-head">
              <h2>Hồ sơ của bạn</h2>
              <Link to="/profile" className="text-link">
                Chỉnh sửa
              </Link>
            </div>
            <div className="context-user-pill">
              <div className="context-user-left">
                <span className="avatar xs" aria-hidden="true">
                  {initials(user.name)}
                </span>
                <strong>{shortName}</strong>
              </div>
              <span className="context-gpa-badge">
                {user.gpa != null
                  ? `GPA ${user.gpa.toFixed(2)}`
                  : "Chưa có GPA"}
              </span>
            </div>
            <p className="context-counts-line">
              {userSkills.length} kỹ năng · {userInterests.length} chủ đề quan tâm
            </p>
          </div>

          <div className="assistant-rail-section">
            <div className="assistant-rail-head">
              <h2>Phạm vi truy xuất</h2>
              <ShieldCheck size={14} aria-hidden="true" />
            </div>
            <p className="policy-note-quiet">
              {lecturer
                ? "Truy xuất trực tiếp trên dữ liệu lab, công bố và CV đính kèm đơn chưa rút thuộc lab bạn quản lý; không đọc bảng điểm."
                : "Truy xuất trực tiếp trên dữ liệu lab và công bố UIT; không tự gửi tên, email hay CV ra ngoài."}
            </p>
            <Link to="/profile" className="text-link">
              Quản lý quyền dùng AI
            </Link>
          </div>

          {messages.length > 0 && dynamicPrompts.length > 0 && (
            <div className="assistant-rail-section">
              <div className="assistant-rail-head">
                <h2>Câu hỏi gợi ý</h2>
              </div>
              <div className="popular-questions-list">
                {dynamicPrompts.map((item) => (
                  <button
                    type="button"
                    key={item.q}
                    className="popular-q-btn"
                    disabled={busy}
                    onClick={() => void send(item.q)}
                  >
                    <strong>{item.q}</strong>
                    <small>{item.meta}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
