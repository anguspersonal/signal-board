from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from signal_board.config import Settings, get_settings
from signal_board.middleware import SupabaseAuthMiddleware
from signal_board.routers import auth, pages, startups
from signal_board.supabase_client import SupabaseClient, SupabaseError
from signal_board.templating import STATIC_DIR, templates

PUBLIC_DIR = Path(__file__).resolve().parent.parent / "public"


def create_app(
    settings: Settings | None = None,
    supabase_client: SupabaseClient | None = None,
) -> FastAPI:
    resolved_settings = settings or get_settings()
    app = FastAPI(title="Signal Board", version="0.2.0")
    app.state.settings = resolved_settings
    app.state.supabase = supabase_client or SupabaseClient(settings=resolved_settings)

    app.add_middleware(SupabaseAuthMiddleware)

    if STATIC_DIR.exists():
        app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

    app.include_router(auth.router)
    app.include_router(startups.router)
    app.include_router(pages.router)

    @app.get("/healthz")
    async def healthz() -> dict[str, object]:
        return {
            "status": "ok",
            "runtime": "python-fastapi",
            "supabase_configured": resolved_settings.is_configured,
        }

    @app.get("/favicon.ico", include_in_schema=False)
    async def favicon() -> Response:
        ico = PUBLIC_DIR / "favicon.ico"
        if ico.exists():
            return FileResponse(ico)
        return Response(status_code=204)

    @app.exception_handler(404)
    async def not_found_handler(request: Request, _exc: Exception) -> HTMLResponse:
        return templates.TemplateResponse(
            request=request,
            name="not_found.html",
            context={"user": getattr(request.state, "user", None), "active_nav": None},
            status_code=404,
        )

    @app.exception_handler(SupabaseError)
    async def supabase_error_handler(request: Request, exc: SupabaseError) -> Response:
        if "application/json" in request.headers.get("accept", ""):
            return JSONResponse({"detail": str(exc)}, status_code=exc.status_code)
        return HTMLResponse(
            content=f"<div class='p-4 text-sm text-red-600'>{exc}</div>",
            status_code=exc.status_code,
        )

    return app


app = create_app()
