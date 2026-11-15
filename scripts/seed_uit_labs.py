"""Import the UIT catalogue, or replace an untouched legacy SQLite demo with a backup."""
import argparse
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "apps" / "api"))
from sqlalchemy import select
from app.config import settings
from app.database import Base, SessionLocal, engine
from app.models import Application, Document, Lab, Publication, User
from app.seed import seed_demo, seed_uit_catalogue

LEGACY_SLUGS = {"language-knowledge", "vision-intelligence", "human-ai", "software-systems", "data-decision", "secure-computing"}


def replace_legacy_demo() -> Path:
    if settings.app_env != "development" or engine.dialect.name != "sqlite":
        raise ValueError("Replacement is limited to a local SQLite development demo")
    with SessionLocal() as db:
        users = db.scalars(select(User)).all()
        labs = db.scalars(select(Lab)).all()
        docs = db.scalars(select(Document)).all()
        papers = db.scalars(select(Publication)).all()
        apps = db.scalars(select(Application)).all()
        if (len(users) != 8 or any(not u.email.endswith("@lablink.demo") for u in users)
                or {lab.slug for lab in labs} != LEGACY_SLUGS or len(labs) != 6
                or docs or len(papers) != 7 or len(apps) != 7
                or any(p.source != "demo-fictional" for p in papers)):
            raise ValueError("Database is not the legacy demo. Existing records were preserved; use import without --replace-legacy-demo")
    database_path = Path(engine.url.database).resolve()
    backup = database_path.with_name(f"{database_path.stem}.before-uit-{datetime.now(timezone.utc):%Y%m%dT%H%M%S%fZ}.db")
    # SQLite backup includes committed WAL data. The original records remain recoverable.
    with sqlite3.connect(database_path) as src, sqlite3.connect(backup) as dst:
        src.backup(dst)
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed_demo(db)
    return backup


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--replace-legacy-demo", action="store_true", help="Stop the API first; back up and replace only the legacy 6-lab demo")
    args = parser.parse_args()
    if settings.app_env != "development":
        raise ValueError("Demo account import is only allowed in development")
    if args.replace_legacy_demo:
        print(f"Replaced the legacy demo with 24 UIT groups. Backup: {replace_legacy_demo()}")
    else:
        Base.metadata.create_all(engine)
        with SessionLocal() as db:
            seed_uit_catalogue(db)
            db.commit()
        print("Imported missing UIT groups; existing data was preserved")


if __name__ == "__main__":
    main()
