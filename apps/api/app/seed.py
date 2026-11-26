"""Development catalogue seed; public UIT facts plus clearly marked demo accounts/settings."""
import json
from pathlib import Path
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.auth import hash_password
from app.models import Application, ApplicationEvent, Lab, User

DEMO_PASSWORD = "Demo@2026!"
CATALOGUE = json.loads(Path(__file__).with_name("uit_labs.json").read_text(encoding="utf-8"))
UIT_LABS_METADATA = CATALOGUE["groups"]
DEMO_NOTICE = "Thông tin tuyển (GPA, chỉ tiêu, trạng thái) và kỹ năng gợi ý phục vụ demo LabLink, chưa được nhóm nghiên cứu xác nhận."


def seed_uit_catalogue(db: Session, *, public_demo: bool = False) -> None:
    """Load directory groups and their demo accounts."""
    for item in UIT_LABS_METADATA:
        email = "lecturer@lablink.demo" if item["id"] == "nlpuit" else "lecturer2@lablink.demo" if item["id"] == "asic" else f"{item['id']}@lablink.demo"
        owner = db.scalar(select(User).where(User.email == email))
        if owner is None:
            name = f"Giảng viên demo · {item['id'].upper()}" if public_demo else item["supervisor"]
            bio = ("Tài khoản giả lập để trải nghiệm quy trình tuyển của LabLink." if public_demo
                   else f"Trưởng nhóm nghiên cứu {item['name']} tại Trường ĐH Công nghệ Thông tin (UIT).")
            owner = User(name=name, email=email, role="lecturer", password_hash=hash_password(DEMO_PASSWORD),
                         bio=bio,
                         skills=item["skills_suggested"], interests=[item["field"]], university="Trường ĐH Công nghệ Thông tin - ĐHQG-HCM", consent_ai=False)
            db.add(owner)
            db.flush()
        elif not public_demo and owner.name == "Tài khoản DEMO LabLink":
            owner.name = item["supervisor"]
            owner.bio = f"Trưởng nhóm nghiên cứu {item['name']} tại Trường ĐH Công nghệ Thông tin (UIT)."
            owner.university = "Trường ĐH Công nghệ Thông tin - ĐHQG-HCM"

        lab = db.scalar(select(Lab).where(Lab.slug == item["id"]))
        if lab is None:
            db.add(Lab(owner_id=owner.id, name=item["name"], slug=item["id"], summary=item.get("description", item["field"])[:500],
                       description=f"{item.get('description', item['field'])}\nTrưởng nhóm theo danh sách UIT: {item['supervisor']}\nĐịa điểm: {item.get('location', 'Trường ĐH Công nghệ Thông tin - ĐHQG-HCM')}\nNguồn: {item['source_url']}\n{DEMO_NOTICE}",
                       topics=[item["field"]], skills=item["skills_suggested"], min_gpa=float(item.get("min_gpa", 8.0)), capacity=item["demo_capacity"],
                       location=item.get("location", "Trường ĐH Công nghệ Thông tin - ĐHQG-HCM"), website=item["website"], is_open=True))
        else:
            lab.name = item["name"]
            lab.summary = item.get("description", item["field"])[:500]
            lab.description = f"{item.get('description', item['field'])}\nTrưởng nhóm theo danh sách UIT: {item['supervisor']}\nĐịa điểm: {item.get('location', 'Trường ĐH Công nghệ Thông tin - ĐHQG-HCM')}\nNguồn: {item['source_url']}\n{DEMO_NOTICE}"
            lab.min_gpa = float(item.get("min_gpa", 8.0))
            lab.location = item.get("location", "Trường ĐH Công nghệ Thông tin - ĐHQG-HCM")
            lab.website = item["website"]
    db.flush()


def seed_demo(db: Session, *, public_demo: bool = False) -> None:
    if db.scalar(select(User.id).limit(1)) is not None:
        return
    seed_uit_catalogue(db, public_demo=public_demo)
    students_data = [
        ("DEMO · Nguyễn Hoàng Nam", "student@lablink.demo", 8.5, ["Python", "ReactJS", "SQL", "PyTorch"], ["NLP", "Generative AI"], "Hồ sơ sinh viên giả lập để trình diễn tìm kiếm và ứng tuyển."),
        ("DEMO · Lê Thảo Vy", "vy@lablink.demo", 9.2, ["Python", "PyTorch", "NLP", "Hugging Face"], ["NLP", "Generative AI"], "Hồ sơ giả lập; dự án và thông tin trong hồ sơ không phải dữ liệu người thật."),
        ("DEMO · Phạm Đức Huy", "huy@lablink.demo", 8.0, ["Python", "OpenCV", "PyTorch"], ["Computer Vision", "Medical AI"], "Hồ sơ giả lập để minh họa lọc chủ đề nghiên cứu."),
        ("DEMO · Trần Ngọc Mai", "mai@lablink.demo", 8.8, ["ReactJS", "TypeScript", "Python", "Git"], ["Software Engineering", "Human Computer Interaction"], "Hồ sơ giả lập để minh họa gợi ý kỹ năng."),
        ("DEMO · Võ Minh Khoa", "khoa@lablink.demo", 7.8, ["Python", "SQL", "Pandas", "Statistics"], ["Data Science", "Machine Learning"], "Hồ sơ giả lập để minh họa lọc GPA và kỹ năng."),
        ("DEMO · Đặng Bảo Anh", "anh@lablink.demo", 9.5, ["Python", "PyTorch", "ReactJS", "NLP"], ["NLP", "AI"], "Hồ sơ giả lập để minh họa pipeline tuyển chọn."),
    ]
    students = []
    for name, email, gpa, skills, interests, bio in students_data:
        student = User(
            name=name,
            email=email,
            role="student",
            password_hash=hash_password(DEMO_PASSWORD),
            gpa=gpa,
            skills=skills,
            interests=interests,
            bio=bio,
            major="Công nghệ thông tin",
            year=3,
            university="Trường ĐH Công nghệ Thông tin - ĐHQG-HCM",
            consent_ai=False,
        )
        students.append(student)
        db.add(student)
    db.flush()

    labs = {lab.slug: lab for lab in db.scalars(select(Lab)).all()}
    apps_data = [(students[0], labs["nlpuit"], "reviewing"), (students[0], labs["b2dl"], "submitted"),
                 (students[1], labs["nlpuit"], "submitted"), (students[2], labs["nlpuit"], "reviewing"),
                 (students[3], labs["nlpuit"], "interview"), (students[4], labs["inseclab"], "accepted"),
                 (students[5], labs["nlpuit"], "submitted")]
    path = ["submitted", "reviewing", "interview", "accepted"]
    for student, lab, status in apps_data:
        application = Application(student_id=student.id, lab_id=lab.id, status=status,
                                  cover_letter=f"[DEMO] Em quan tâm đến {lab.name}. Em muốn tham gia nghiên cứu và hoàn thành các nhiệm vụ được giao.")
        db.add(application)
        db.flush()
        previous = None
        for step in path[:path.index(status) + 1]:
            db.add(ApplicationEvent(application_id=application.id, actor_id=student.id if step == "submitted" else lab.owner_id,
                                    from_status=previous, to_status=step, note="Tình huống tuyển chọn DEMO"))
            previous = step
    db.commit()
