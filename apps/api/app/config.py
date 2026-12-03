import os
from pathlib import Path

from dotenv import load_dotenv

API_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(API_ROOT / ".env")


def normalize_database_url(url: str) -> str:
    """Normalize Postgres scheme prefixes for SQLAlchemy + psycopg v3."""
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url.removeprefix("postgres://")
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url.removeprefix("postgresql://")
    return url


def _normalize_origin(value: str) -> str:
    cleaned = value.strip().rstrip("/")
    if not cleaned:
        return ""
    if not cleaned.startswith(("http://", "https://")):
        return f"https://{cleaned}"
    return cleaned


def resolve_frontend_origins(
    raw_origins: str | None,
    *,
    is_vercel: bool,
    vercel_hosts: tuple[str, ...] = (),
) -> list[str]:
    """Resolve allowed frontend origins for local, Docker/Render, and Vercel deployments."""
    explicit = [
        cleaned
        for item in (raw_origins or "").split(",")
        if (cleaned := item.strip().rstrip("/"))
    ]
    if is_vercel:
        combined: list[str] = []
        for origin in [*explicit, *(_normalize_origin(h) for h in vercel_hosts)]:
            if origin and origin not in combined:
                combined.append(origin)
        return combined
    if explicit:
        return explicit
    return ["http://localhost:5173", "http://127.0.0.1:5173"]


def _is_vercel_env() -> bool:
    return os.getenv("VERCEL", "").strip().lower() in {"1", "true", "yes"}


class Settings:
    is_vercel = _is_vercel_env()
    app_env = os.getenv("APP_ENV", "development")
    _default_db = (
        "sqlite:////tmp/lablink-vercel-demo.db"
        if is_vercel
        else f"sqlite:///{API_ROOT / 'data' / 'lablink.db'}"
    )
    database_url = normalize_database_url(
        os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL") or _default_db
    )
    ephemeral_sqlite_demo = is_vercel and database_url.startswith("sqlite")
    session_secret = (
        os.getenv("SESSION_SECRET")
        or os.getenv("VERCEL_DEPLOYMENT_ID")
        or os.getenv("VERCEL_PROJECT_PRODUCTION_URL")
        or "lablink-vercel-ephemeral-demo"
    )
    storage_dir = Path(
        os.getenv(
            "STORAGE_DIR",
            "/tmp/lablink-uploads" if is_vercel else str(API_ROOT / "data" / "uploads"),
        )
    )
    cookie_name = "lablink_session"
    cookie_secure = (
        os.getenv("COOKIE_SECURE", "true" if is_vercel else "false").lower() == "true"
    )
    session_hours = int(os.getenv("SESSION_HOURS", "24"))
    seed_demo = (
        os.getenv("SEED_DEMO", "true" if app_env == "development" else "false").lower()
        == "true"
    )
    enable_public_e2e = (
        os.getenv("ENABLE_PUBLIC_E2E", "false").strip().lower() in {"1", "true", "yes"}
    )
    frontend_origins = resolve_frontend_origins(
        os.getenv("FRONTEND_ORIGINS"),
        is_vercel=is_vercel,
        vercel_hosts=(
            os.getenv("VERCEL_PROJECT_PRODUCTION_URL", ""),
            os.getenv("VERCEL_BRANCH_URL", ""),
            os.getenv("VERCEL_URL", ""),
        ),
    )
    max_upload_bytes = 5 * 1024 * 1024


settings = Settings()
