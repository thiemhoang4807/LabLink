"""Host the React build and API together for a password-protected SEApp demo."""

import base64
import os
import secrets
from pathlib import Path
from urllib.parse import urlsplit

from fastapi import FastAPI, Request, Response
from fastapi.responses import PlainTextResponse
from starlette.datastructures import Headers
from starlette.exceptions import HTTPException
from starlette.staticfiles import StaticFiles
from starlette.types import Scope

from app.config import settings
from app.main import create_app


class DemoWebFiles(StaticFiles):
    async def get_response(self, path: str, scope: Scope) -> Response:
        request_path = scope["path"].lstrip("/")
        if request_path == "api" or request_path.startswith("api/"):
            raise HTTPException(404)
        try:
            return await super().get_response(path, scope)
        except HTTPException as error:
            is_page = (
                "text/html" in Headers(scope=scope).get("accept", "")
                and not request_path.startswith("assets/")
                and not Path(request_path).suffix
            )
            if error.status_code != 404 or not is_page:
                raise
            return await super().get_response("index.html", scope)


def create_hosted_demo() -> FastAPI:
    password = os.environ.get("DEMO_ACCESS_PASSWORD", "")
    if len(password) < 16 or not all(33 <= ord(char) <= 126 for char in password):
        raise RuntimeError("Set DEMO_ACCESS_PASSWORD to at least 16 printable ASCII characters without spaces")
    if (
        settings.app_env != "development"
        or not settings.seed_demo
        or not settings.cookie_secure
        or not settings.database_url.startswith("sqlite:///")
        or os.environ.get("AI_MODE", "local").lower() != "local"
    ):
        raise RuntimeError("Hosted demo requires SQLite, development seed, Secure cookies and local AI")
    if not settings.frontend_origins or any(
        urlsplit(origin).scheme != "https" or not urlsplit(origin).hostname
        for origin in settings.frontend_origins
    ):
        raise RuntimeError("Hosted demo requires an HTTPS frontend origin")

    web_dir = Path(os.environ.get("LABLINK_DEMO_WEB_DIR", "/app/web"))
    if not (web_dir / "index.html").is_file():
        raise RuntimeError("Build the React frontend before serving the demo")

    expected = base64.b64encode(f"lablink:{password}".encode("ascii"))
    app = create_app()

    @app.middleware("http")
    async def require_demo_password(request: Request, call_next) -> Response:
        health_check = request.method in {"GET", "HEAD"} and request.url.path == "/api/health"
        if not health_check:
            scheme, _, token = request.headers.get("authorization", "").partition(" ")
            if scheme.lower() != "basic" or not secrets.compare_digest(token.encode("latin-1"), expected):
                return PlainTextResponse("Bản demo SEApp cần mật khẩu truy cập.", status_code=401, headers={
                    "WWW-Authenticate": 'Basic realm="LabLink SEApp Demo"',
                    "Cache-Control": "no-store",
                    "X-Robots-Tag": "noindex, nofollow",
                })
        response = await call_next(request)
        response.headers["X-Robots-Tag"] = "noindex, nofollow"
        return response

    app.mount("/", DemoWebFiles(directory=web_dir, html=True), name="demo-web")
    return app
