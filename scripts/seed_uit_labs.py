#!/usr/bin/env python3
"""
Seed all 24 official UIT Research Groups from apps/web/src/labsData.json into the LabLink database.
"""

import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

# Add apps/api to sys.path so we can import app modules directly
root = Path(__file__).resolve().parent.parent
import os
os.chdir(root / "apps" / "api")
sys.path.insert(0, str(root / "apps" / "api"))

from app.auth import hash_password
from app.database import SessionLocal
from app.models import Lab, User, Publication

DEMO_PASSWORD = "Demo@2026!"


def clean_slug(text: str) -> str:
    s = text.lower().strip()
    s = re.sub(r"[^\w\s-]", "", s)
    return re.sub(r"[\s_-]+", "-", s)[:160]


def seed_uit_labs():
    data_path = root / "apps" / "web" / "src" / "labsData.json"
    if not data_path.exists():
        print(f"Không tìm thấy file: {data_path}")
        return

    with open(data_path, "r", encoding="utf-8") as f:
        labs_data = json.load(f)

    db = SessionLocal()
    try:
        # Load existing labs by slug
        existing_labs = {l.slug: l for l in db.query(Lab).all()}
        existing_users = {u.email: u for u in db.query(User).all()}

        added_count = 0
        for item in labs_data:
            slug = clean_slug(item["id"])
            if slug in existing_labs:
                print(f"[Đã tồn tại] {item['name']} ({slug})")
                continue

            supervisor_name = item.get("supervisor", "Giảng viên UIT")
            # Create a deterministic email for the lecturer
            email_prefix = clean_slug(supervisor_name).replace("-", ".")
            lecturer_email = f"{email_prefix}@uit.edu.vn"

            lecturer = existing_users.get(lecturer_email)
            if not lecturer:
                lecturer = User(
                    name=supervisor_name,
                    email=lecturer_email,
                    role="lecturer",
                    password_hash=hash_password(DEMO_PASSWORD),
                    bio=f"Trưởng nhóm nghiên cứu {item['name']} tại Trường ĐH Công nghệ Thông tin (UIT).",
                    skills=item.get("tags", []),
                    interests=[item.get("field", "Công nghệ Thông tin")],
                    university="ĐH Công nghệ Thông tin - ĐHQG-HCM",
                    consent_ai=False,
                )
                db.add(lecturer)
                db.flush()
                existing_users[lecturer_email] = lecturer

            new_lab = Lab(
                owner_id=lecturer.id,
                name=item["name"],
                slug=slug,
                summary=item.get("description", "")[:500],
                description=f"Nhóm nghiên cứu {item['name']} thuộc Trường Đại học Công nghệ Thông tin (UIT).\nLĩnh vực: {item.get('field', '')}\nTrưởng nhóm: {supervisor_name}.\n{item.get('description', '')}",
                topics=[item.get("field", "Công nghệ Thông tin")],
                skills=item.get("tags", []),
                min_gpa=2.8,
                capacity=item.get("openPositions", 5),
                location=item.get("location", "ĐH Công nghệ Thông tin"),
                website=item.get("website", ""),
                is_open=item.get("isHiring", True),
            )
            db.add(new_lab)
            db.flush()

            # Add an initial publication
            pub = Publication(
                lab_id=new_lab.id,
                title=f"Nghiên cứu phát triển giải pháp {item['name']}",
                abstract=f"Công trình nghiên cứu ứng dụng thực tế trong lĩnh vực {item.get('field', '')} tại UIT.",
                year=2026,
                source="uit-official",
                topics=[item.get("field", "")],
                keywords=item.get("tags", []),
            )
            db.add(pub)

            existing_labs[slug] = new_lab
            added_count += 1
            print(f"[Đã thêm] {item['name']} -> {supervisor_name}")

        db.commit()
        print(f"\n=> Hoàn tất! Đã thêm mới {added_count} phòng lab UIT vào cơ sở dữ liệu.")
    finally:
        db.close()


if __name__ == "__main__":
    seed_uit_labs()
