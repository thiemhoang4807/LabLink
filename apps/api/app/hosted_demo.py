"""Host the React build and API together for the public SEApp demo."""

import os
from pathlib import Path
from urllib.parse import urlsplit

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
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


def _validate_public_demo_settings(
    *, require_sqlite: bool, require_origins: bool = True, allow_gemini: bool = False
) -> None:
    ai_mode = os.environ.get("AI_MODE", "local").strip().lower()
    allowed_ai_modes = (
        {"local", "gemini", "openai"} if settings.enable_public_e2e else {"local"}
    )
    if allow_gemini:
        allowed_ai_modes.add("gemini")
    if (
        settings.app_env != "development"
        or not settings.seed_demo
        or not settings.cookie_secure
        or ai_mode not in allowed_ai_modes
    ):
        raise RuntimeError(
            "Hosted demo requires development seed, Secure cookies and an allowed AI mode"
        )
    if require_sqlite and not settings.database_url.startswith("sqlite:///"):
        raise RuntimeError("Hosted demo requires SQLite")
    if require_origins and not settings.frontend_origins:
        raise RuntimeError("Hosted demo requires an HTTPS frontend origin")
    if any(
        urlsplit(origin).scheme != "https" or not urlsplit(origin).hostname
        for origin in settings.frontend_origins
    ):
        raise RuntimeError("Hosted demo requires an HTTPS frontend origin")


def apply_public_demo_restrictions(app: FastAPI, *, restrict_routes: bool = True) -> FastAPI:
    @app.middleware("http")
    async def restrict_public_demo(request: Request, call_next) -> Response:
        path = request.url.path.rstrip("/")
        if restrict_routes and (
            path == "/api/auth/register"
            or path == "/api/documents"
            or path.startswith("/api/documents/")
        ):
            response = JSONResponse(
                {"detail": "Bản demo công khai đã tắt đăng ký và truy cập CV/bảng điểm."},
                status_code=403,
                headers={"Cache-Control": "no-store"},
            )
        else:
            response = await call_next(request)
        response.headers["X-Robots-Tag"] = "noindex, nofollow"
        return response

    return app


def create_hosted_demo() -> FastAPI:
    _validate_public_demo_settings(require_sqlite=True, require_origins=True)

    web_dir = Path(os.environ.get("LABLINK_DEMO_WEB_DIR", "/app/web"))
    if not (web_dir / "index.html").is_file():
        raise RuntimeError("Build the React frontend before serving the demo")

    app = apply_public_demo_restrictions(
        create_app(public_demo=True),
        restrict_routes=not settings.enable_public_e2e,
    )
    app.mount("/", DemoWebFiles(directory=web_dir, html=True), name="demo-web")
    return app


def create_vercel_demo() -> FastAPI:
    _validate_public_demo_settings(require_sqlite=False, require_origins=False, allow_gemini=True)
    return apply_public_demo_restrictions(
        create_app(public_demo=True),
        restrict_routes=not settings.enable_public_e2e,
    )
