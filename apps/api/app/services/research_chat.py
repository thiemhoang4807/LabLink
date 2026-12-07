"""Dispatch research chat without sending arbitrary chat text to an AI service."""
import os
import re

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Lab, User
from app.services.intelligence import OpenAIProvider, ProviderError, answer_query, extract_filters, matches_filters, normalize


GREETINGS = r"(?:(?:xin )?chao(?: ban| tro ly| lablink)?|hello(?: there)?|hi(?: there)?|hey|alo)"
SMALL_TALK = (
    (GREETINGS, "Chào người dùng thân thiện và mời họ đặt câu hỏi.",
     "Chào bạn! Bạn muốn tìm lab, tìm hiểu một chủ đề nghiên cứu hay cần hướng dẫn sử dụng LabLink?"),
    (r"(?:(?:xin )?cam on(?: ban| tro ly)?(?: nhieu)?|thanks(?: a lot)?|thank you)",
     "Đáp lại lời cảm ơn ngắn gọn và thân thiện.",
     "Rất vui được giúp bạn! Bạn cứ hỏi tiếp nếu cần nhé."),
    (r"(?:tam biet|hen gap lai|bye|goodbye)", "Chào tạm biệt người dùng.",
     "Tạm biệt bạn! Hẹn gặp lại trên LabLink."),
    (r"(?:ban khoe khong|how are you|hom nay ban the nao)",
     "Trả lời thân thiện khi người dùng hỏi trợ lý dạo này thế nào.",
     "Mình vẫn sẵn sàng giúp bạn. Hôm nay bạn muốn tìm hiểu điều gì?"),
    (r"(?:ke (?:cho minh |cho toi )?(?:mot )?(?:chuyen cuoi|cau chuyen cuoi))",
     "Kể một câu chuyện cười ngắn, nhẹ nhàng, dễ hiểu về học tập hoặc lập trình.",
     "Vì sao lập trình viên thích dùng Git? Vì lỡ làm sai còn có đường quay lại!"),
    (r"(?:ban la ai|ban ten gi|ban co the (?:lam gi|giup gi)|ban giup duoc gi|tro ly lam duoc gi|huong dan su dung(?: lablink)?|help)",
     "Giới thiệu LabLink có tra cứu lab và công trình, tìm lab đang tuyển, tìm ứng viên đã nộp đúng phạm vi của giảng viên và giải thích kiến thức phổ biến.",
     "Mình là Trợ lý nghiên cứu LabLink. Bạn có thể hỏi về phòng lab, công trình nghiên cứu hoặc cách chuẩn bị hồ sơ. Nếu là giảng viên, bạn có thể tìm các ứng viên đã nộp vào lab mình quản lý."),
)

# Keys and task text are server-authored. Never interpolate text captured from chat.
CONCEPTS = (
    (r"rag", "RAG", "RAG truy xuất tài liệu liên quan trước khi tạo câu trả lời. Ví dụ, trợ lý đọc thông tin lab đã lưu để trả lời về hướng nghiên cứu và dẫn nguồn."),
    (r"nlp|xu ly ngon ngu tu nhien", "xử lý ngôn ngữ tự nhiên (NLP)", "NLP nghiên cứu cách máy tính xử lý ngôn ngữ, chẳng hạn phân loại văn bản, dịch máy hoặc tóm tắt tài liệu."),
    (r"ai|tri tue nhan tao", "trí tuệ nhân tạo (AI)", "AI là lĩnh vực xây dựng các hệ thống có thể thực hiện những tác vụ như nhận diện ảnh, xử lý ngôn ngữ và dự đoán."),
    (r"machine learning|hoc may", "học máy", "Học máy dùng dữ liệu để học quy luật và áp dụng chúng vào ví dụ mới. Bạn có thể bắt đầu với bài toán phân loại đơn giản."),
    (r"computer vision|thi giac may tinh", "thị giác máy tính", "Thị giác máy tính giúp hệ thống xử lý ảnh và video, chẳng hạn nhận diện vật thể hoặc phân đoạn ảnh."),
    (r"python", "Python", "Python là ngôn ngữ lập trình thường dùng trong phân tích dữ liệu, tự động hóa và học máy."),
    (r"pytorch", "PyTorch", "PyTorch là thư viện dùng tensor và tính đạo hàm tự động để xây dựng, huấn luyện mô hình học sâu."),
    (r"react(?:js|\.js)?", "React", "React là thư viện JavaScript để xây dựng giao diện từ các thành phần có thể tái sử dụng."),
    (r"git", "Git", "Git lưu lịch sử thay đổi của dự án và hỗ trợ làm việc song song qua các nhánh."),
    (r"api", "API", "API là giao diện để các phần mềm trao đổi dữ liệu hoặc gọi chức năng của nhau theo quy ước."),
    (r"gpa|diem trung binh", "GPA", "GPA là điểm trung bình học tập. Khi xem điều kiện vào lab, nhớ kiểm tra thang điểm được yêu cầu."),
)

CANDIDATE_QUERY = r"\b(?:ung vien|tim sinh vien|tim nguoi|tim ho so|ho so da nop|ho so ung tuyen|ai co kinh nghiem)\b"
LAB_QUERY = r"\b(?:labs?|phong thi nghiem|nhom nghien cuu)\b"
RESEARCH_QUERY = r"\b(?:lablink|phu hop|bai bao|cong trinh|giang vien|chu de nghien cuu|huong nghien cuu)\b"


def _reply(answer: str, kind: str = "conversation", **extra) -> dict:
    return {"answer": answer, "kind": kind, "mode": "local", "sources": [], **extra}


def _converse(actor: User, task: str, fallback: str) -> dict:
    mode = os.getenv("AI_MODE", "local").strip().lower()
    if mode not in {"gemini", "openai"}:
        return _reply(fallback)
    if not actor.consent_ai:
        return _reply(fallback, warning="Bạn có thể bật AI bên ngoài nếu đồng ý tại Hồ sơ.")
    provider = OpenAIProvider()
    try:
        return {**_reply(provider.chat_text(task)), "mode": mode, "model": provider.chat_model}
    except ProviderError:
        return {**_reply(fallback), "mode": "local_fallback",
                "warning": "AI bên ngoài chưa khả dụng. LabLink đã trả lời bằng chế độ nội bộ."}


def _catalog_reply(db: Session, query: str, filters: dict) -> dict | None:
    labs = db.scalars(select(Lab).order_by(Lab.id)).all()
    matched = []
    for lab in labs:
        name = normalize(lab.name)
        aliases = [name, name.partition(" (")[0], lab.slug, *re.findall(r"\(([^()]+)\)", name)]
        if any(len(alias) >= 4 and re.search(r"(?<!\w)" + re.escape(alias) + r"(?!\w)", query) for alias in aliases):
            matched.append(lab)

    if not matched:
        if re.search(rf"\b(?:bao nhieu|tong so)\b.*{LAB_QUERY}", query):
            open_only = "dang tuyen" in query or "dang mo" in query
            count = sum(
                matches_filters({"topics": lab.topics, "skills": lab.skills}, filters)
                for lab in labs if lab.is_open or not open_only
            )
            suffix = " đang tuyển" if open_only else " trong danh mục"
            if any(filters.values()):
                suffix += " khớp tiêu chí"
            return _reply(f"LabLink hiện có {count} phòng lab{suffix}.", "catalog", filters=filters)
        return None

    matched = matched[:6]
    show_papers = bool(re.search(r"\b(?:bai bao|cong trinh|an pham|publications?)\b", query))
    if show_papers:
        ids = [lab.id for lab in matched]
        matched = db.scalars(select(Lab).where(Lab.id.in_(ids)).order_by(Lab.id).options(selectinload(Lab.publications))).all()

    sources, paragraphs = [], []
    for lab in matched:
        status = "Đang tuyển." if lab.is_open else "Hiện chưa tuyển."
        excerpt = " ".join(filter(None, [
            status, lab.summary or lab.description[:350],
            f"Địa điểm: {lab.location}." if lab.location else "",
            f"Hướng nghiên cứu: {', '.join(lab.topics)}." if lab.topics else "",
            f"Kỹ năng: {', '.join(lab.skills)}." if lab.skills else "",
            f"GPA tối thiểu: {lab.min_gpa:g}/10.",
        ]))
        sources.append({"id": f"lab:{lab.id}", "entity_id": lab.id, "title": lab.name,
                        "type": "lab", "url": None, "excerpt": excerpt})
        lines = [f"[{len(sources)}] {lab.name} — {excerpt}"]
        if show_papers:
            papers = sorted(lab.publications, key=lambda paper: (paper.year or 0, paper.id), reverse=True)
            if not papers:
                lines.append("LabLink chưa có bài báo của lab này trong danh mục.")
            for paper in papers[:5]:
                sources.append({"id": f"publication:{paper.id}", "title": paper.title,
                                "type": "publication", "url": paper.url, "excerpt": paper.abstract[:240]})
                year = f" ({paper.year})" if paper.year else ""
                lines.append(f"[{len(sources)}] {paper.title}{year}")
        paragraphs.append("\n".join(lines))
    return {**_reply("\n\n".join(paragraphs), "catalog"), "sources": sources}


def reply_to_chat(db: Session, actor: User, message: str, *, minimum_gpa: float | None = None) -> dict:
    query = normalize(message).strip(" \t\n,.?!…👋")
    for pattern, task, fallback in SMALL_TALK:
        if re.fullmatch(pattern, query):
            return _converse(actor, task, fallback)

    question = re.sub(rf"^{GREETINGS}\s*[,!:]+\s*", "", query)
    for aliases, name, fallback in CONCEPTS:
        if re.fullmatch(rf"(?:(?:hay )?giai thich (?:ve )?(?:{aliases})|(?:{aliases}) la gi)(?: vay| nhi)?", question):
            return _converse(actor, f"Giải thích khái niệm {name} cho người mới trong 1–3 câu, kèm ví dụ ngắn nếu phù hợp.", fallback)

    filters = extract_filters(message)
    candidates = bool(re.search(CANDIDATE_QUERY, query))
    lab_query = bool(re.search(LAB_QUERY, query))
    if not (candidates or "phu hop" in query or filters.get("gpa")):
        detail = _catalog_reply(db, query, filters)
        if detail:
            return detail

    search_terms = any(filters.values()) and not re.match(r"ai la\b", question)
    if candidates or lab_query or search_terms or re.search(RESEARCH_QUERY, query):
        if minimum_gpa is not None and not filters.get("gpa"):
            message = f"{message} (GPA >= {minimum_gpa:g})"
        return {**answer_query(db, actor, message, public_labs=lab_query and not candidates), "kind": "retrieval"}

    return _reply("Mình có thể giúp tìm phòng lab, tra cứu công trình và giải thích các khái niệm phổ biến như RAG, NLP hay Python. Bạn muốn tìm hiểu chủ đề nào?")
