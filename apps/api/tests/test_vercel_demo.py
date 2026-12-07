import os
import subprocess
import sys
from pathlib import Path

from app.config import normalize_database_url, resolve_frontend_origins


def test_normalize_database_url():
    assert (
        normalize_database_url("postgres://user:pass@ep-demo.ap-southeast-1.aws.neon.tech/neondb?sslmode=require")
        == "postgresql+psycopg://user:pass@ep-demo.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
    )
    assert (
        normalize_database_url("postgresql://user:pass@host/db")
        == "postgresql+psycopg://user:pass@host/db"
    )
    assert (
        normalize_database_url("postgresql+psycopg://user:pass@host/db")
        == "postgresql+psycopg://user:pass@host/db"
    )
    assert normalize_database_url("sqlite:////tmp/demo.db") == "sqlite:////tmp/demo.db"


def test_resolve_frontend_origins():
    assert resolve_frontend_origins(None, is_vercel=False) == [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    assert resolve_frontend_origins(
        "https://custom.example.com/",
        is_vercel=False,
    ) == ["https://custom.example.com"]

    assert resolve_frontend_origins(
        None,
        is_vercel=True,
        vercel_hosts=(
            "lablink-demo.vercel.app",
            "https://lablink-git-main.vercel.app/",
            "lablink-demo.vercel.app",
            "",
        ),
    ) == [
        "https://lablink-demo.vercel.app",
        "https://lablink-git-main.vercel.app",
    ]

    assert resolve_frontend_origins(
        "https://portal.lablink.example/",
        is_vercel=True,
        vercel_hosts=("lablink-demo.vercel.app",),
    ) == [
        "https://portal.lablink.example",
        "https://lablink-demo.vercel.app",
    ]


def test_vercel_entrypoint_smoke(tmp_path):
    repo_root = Path(__file__).resolve().parents[3]
    db_file = (tmp_path / "vercel-smoke.db").as_posix()
    script = """
import importlib.util
from pathlib import Path
from fastapi.testclient import TestClient

entrypoint = Path("apps/api/vercel_index.py").resolve()
spec = importlib.util.spec_from_file_location("vercel_api_index", str(entrypoint))
module = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(module)

from app.catalogue import demo_owner_email
from app.services.intelligence import OpenAIProvider

provider_calls = []

def fake_gemini(_provider, endpoint, payload):
    assert endpoint == "/chat/completions"
    provider_calls.append(payload)
    return {"choices": [{"message": {"content": "Xin chào từ Gemini!"}}]}

OpenAIProvider.call = fake_gemini

with TestClient(module.app, base_url="https://testserver", headers={"X-Requested-With": "LabLink"}) as client:
    health = client.get("/api/health")
    assert health.status_code == 200, health.text
    assert health.json()["status"] == "ok"
    assert health.headers.get("X-Robots-Tag") == "noindex, nofollow"

    labs = client.get("/api/labs")
    assert labs.status_code == 200, labs.text
    assert len(labs.json()) == 24

    login_ok = client.post(
        "/api/auth/login",
        json={"email": "student@lablink.demo", "password": "Demo@2026!"},
        headers={"Origin": "https://lablink-demo.vercel.app"},
    )
    assert login_ok.status_code == 200, login_ok.text
    set_cookie = login_ok.headers.get("set-cookie", "")
    assert "Secure" in set_cookie or "secure" in set_cookie.lower()

    alias_origin = client.post(
        "/api/auth/login",
        json={"email": "student@lablink.demo", "password": "Demo@2026!"},
        headers={
            "Origin": "https://lablink-custom-alias.vercel.app",
            "Host": "lablink-custom-alias.vercel.app",
        },
    )
    assert alias_origin.status_code == 200, alias_origin.text

    evil_origin = client.post(
        "/api/auth/login",
        json={"email": "student@lablink.demo", "password": "Demo@2026!"},
        headers={
            "Origin": "https://evil.example",
            "Host": "lablink-demo.vercel.app",
        },
    )
    assert evil_origin.status_code == 403

    register_res = client.post(
        "/api/auth/register",
        json={
            "name": "Test User",
            "email": "new@lablink.demo",
            "password": "Password123!",
            "role": "student",
        },
        headers={"Origin": "https://lablink-demo.vercel.app"},
    )
    assert register_res.status_code == 403

    docs_res = client.get("/api/documents")
    assert docs_res.status_code == 403

    def chat(message):
        result = client.post("/api/ai/chat", json={"message": message})
        assert result.status_code == 200, result.text
        return result.json()

    assert chat("Xin chào")["mode"] == "local"
    assert not provider_calls
    consent = client.patch("/api/profile", json={"consent_ai": True})
    assert consent.status_code == 200, consent.text
    assert chat("Xin chào")["mode"] == "gemini"
    assert len(provider_calls) == 1
    catalog = chat("Giới thiệu NLP@UIT")
    assert catalog["kind"] == "catalog"
    assert "NLP@UIT" in catalog["sources"][0]["title"]
    assert len(provider_calls) == 1

    assert client.post("/api/auth/logout").status_code == 200
    lecturer = client.post("/api/auth/login", json={
        "email": demo_owner_email("nlpuit"), "password": "Demo@2026!",
    })
    assert lecturer.status_code == 200, lecturer.text
    matches = chat("Tìm ứng viên có kỹ năng Python, PyTorch và GPA >= 8.0 phù hợp với The UIT Natural Language Processing Group (NLP@UIT)")
    assert matches["kind"] == "retrieval"
    assert matches["sources"]
    assert all(source["type"] == "student" for source in matches["sources"])
    assert len(provider_calls) == 1
"""
    env = os.environ.copy()
    env.update(
        {
            "VERCEL": "1",
            "VERCEL_PROJECT_PRODUCTION_URL": "lablink-demo.vercel.app",
            "DATABASE_URL": f"sqlite:///{db_file}",
            "STORAGE_DIR": str(tmp_path / "uploads"),
            "APP_ENV": "development",
            "SEED_DEMO": "true",
            "COOKIE_SECURE": "true",
            "AI_MODE": "gemini",
            "ENABLE_PUBLIC_E2E": "false",
        }
    )
    env.pop("FRONTEND_ORIGINS", None)
    subprocess.run(
        [sys.executable, "-c", script],
        cwd=str(repo_root),
        env=env,
        check=True,
    )


def test_vercel_entrypoint_imports_without_vercel_urls(tmp_path):
    repo_root = Path(__file__).resolve().parents[3]
    db_file = (tmp_path / "vercel-buildtime.db").as_posix()
    script = """
import importlib.util
from pathlib import Path
from fastapi.testclient import TestClient

entrypoint = Path("apps/api/vercel_index.py").resolve()
spec = importlib.util.spec_from_file_location("vercel_api_index_build", str(entrypoint))
module = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(module)

with TestClient(module.app, base_url="https://testserver", headers={"X-Requested-With": "LabLink"}) as client:
    same_host = client.post(
        "/api/auth/login",
        json={"email": "student@lablink.demo", "password": "Demo@2026!"},
        headers={
            "Origin": "https://preview-123.vercel.app",
            "X-Forwarded-Host": "preview-123.vercel.app",
        },
    )
    assert same_host.status_code == 200, same_host.text
"""
    env = os.environ.copy()
    env.update(
        {
            "VERCEL": "1",
            "DATABASE_URL": f"sqlite:///{db_file}",
            "STORAGE_DIR": str(tmp_path / "uploads"),
            "APP_ENV": "development",
            "SEED_DEMO": "true",
            "COOKIE_SECURE": "true",
            "AI_MODE": "local",
        }
    )
    for key in (
        "FRONTEND_ORIGINS",
        "VERCEL_PROJECT_PRODUCTION_URL",
        "VERCEL_BRANCH_URL",
        "VERCEL_URL",
    ):
        env.pop(key, None)
    subprocess.run(
        [sys.executable, "-c", script],
        cwd=str(repo_root),
        env=env,
        check=True,
    )


def test_vercel_ephemeral_session_survives_missing_db_row(tmp_path):
    repo_root = Path(__file__).resolve().parents[3]
    db_file = (tmp_path / "vercel-ephemeral.db").as_posix()
    script = """
import importlib.util
from pathlib import Path
from fastapi.testclient import TestClient
from sqlalchemy import delete

entrypoint = Path("apps/api/vercel_index.py").resolve()
spec = importlib.util.spec_from_file_location("vercel_api_index_ephemeral", str(entrypoint))
module = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(module)

from app.database import SessionLocal
from app.models import LoginSession

with TestClient(module.app, base_url="https://testserver", headers={"X-Requested-With": "LabLink"}) as client:
    login = client.post(
        "/api/auth/login",
        json={"email": "student@lablink.demo", "password": "Demo@2026!"},
    )
    assert login.status_code == 200, login.text

    with SessionLocal() as db:
        db.execute(delete(LoginSession))
        db.commit()

    me = client.get("/api/auth/me")
    assert me.status_code == 200, me.text
    assert me.json()["user"]["email"] == "student@lablink.demo"

    client.cookies.set("lablink_session", "v1.tampered.invalid")
    bad = client.get("/api/auth/me")
    assert bad.status_code == 401
"""
    env = os.environ.copy()
    env.update(
        {
            "VERCEL": "1",
            "VERCEL_DEPLOYMENT_ID": "dpl_test_ephemeral_123",
            "DATABASE_URL": f"sqlite:///{db_file}",
            "STORAGE_DIR": str(tmp_path / "uploads"),
            "APP_ENV": "development",
            "SEED_DEMO": "true",
            "COOKIE_SECURE": "true",
            "AI_MODE": "local",
        }
    )
    subprocess.run(
        [sys.executable, "-c", script],
        cwd=str(repo_root),
        env=env,
        check=True,
    )


def test_vercel_public_e2e_mode_allows_register_and_db_blob_documents(tmp_path):
    repo_root = Path(__file__).resolve().parents[3]
    db_file = (tmp_path / "vercel-e2e.db").as_posix()
    script = """
import importlib.util
import io
from pathlib import Path
from fastapi.testclient import TestClient
from pypdf import PdfWriter

entrypoint = Path("apps/api/vercel_index.py").resolve()
spec = importlib.util.spec_from_file_location("vercel_api_index_e2e", str(entrypoint))
module = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(module)

buf = io.BytesIO()
writer = PdfWriter()
writer.add_blank_page(width=612, height=792)
writer.write(buf)
pdf_bytes = buf.getvalue()

with TestClient(
    module.app,
    base_url="https://lablink-demo.vercel.app",
    headers={"X-Requested-With": "LabLink", "Origin": "https://lablink-demo.vercel.app"},
) as client:
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "E2E Vercel Student",
            "email": "e2e-vercel@example.test",
            "password": "E2E-Password-2026!",
            "role": "student",
        },
    )
    assert reg.status_code == 201, reg.text

    uploaded = client.post(
        "/api/documents",
        data={"kind": "cv"},
        files={"file": ("Hồ sơ CV.pdf", pdf_bytes, "application/pdf")},
    )
    assert uploaded.status_code == 201, uploaded.text
    doc_id = uploaded.json()["id"]

    downloaded = client.get(f"/api/documents/{doc_id}/download")
    assert downloaded.status_code == 200, downloaded.text
    assert downloaded.content == pdf_bytes
    assert downloaded.headers["content-disposition"].startswith("attachment;")

    deleted = client.delete(f"/api/documents/{doc_id}")
    assert deleted.status_code == 200, deleted.text
    assert client.get(f"/api/documents/{doc_id}/download").status_code == 404

    chat = client.post("/api/ai/chat", json={"message": "Tìm lab NLP Python"})
    assert chat.status_code == 200, chat.text
    assert chat.json()["mode"] in {"local", "local_fallback"}
"""
    env = os.environ.copy()
    env.update(
        {
            "VERCEL": "1",
            "VERCEL_PROJECT_PRODUCTION_URL": "lablink-demo.vercel.app",
            "ENABLE_PUBLIC_E2E": "true",
            "DATABASE_URL": f"sqlite:///{db_file}",
            "STORAGE_DIR": str(tmp_path / "uploads"),
            "APP_ENV": "development",
            "SEED_DEMO": "true",
            "COOKIE_SECURE": "true",
            "AI_MODE": "gemini",
        }
    )
    subprocess.run(
        [sys.executable, "-c", script],
        cwd=str(repo_root),
        env=env,
        check=True,
    )
