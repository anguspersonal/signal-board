from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import Request, Response
from fastapi.responses import RedirectResponse
from starlette.middleware.base import BaseHTTPMiddleware

from signal_board.config import get_settings
from signal_board.models import AuthUser
from signal_board.supabase_client import SupabaseClient, SupabaseError

ACCESS_COOKIE = "sb_access_token"
REFRESH_COOKIE = "sb_refresh_token"

PROTECTED_PREFIXES = (
    "/startups",
    "/dashboard",
    "/feed",
    "/network",
    "/profile",
    "/settings",
    "/partials",
)


def set_session_cookies(
    response: Response,
    access_token: str,
    refresh_token: str | None = None,
    max_age: int = 3600,
) -> None:
    secure = get_settings().use_secure_cookies
    response.set_cookie(
        key=ACCESS_COOKIE,
        value=access_token,
        httponly=True,
        secure=secure,
        samesite="lax",
        max_age=max_age,
        path="/",
    )
    if refresh_token:
        response.set_cookie(
            key=REFRESH_COOKIE,
            value=refresh_token,
            httponly=True,
            secure=secure,
            samesite="lax",
            max_age=60 * 60 * 24 * 30,
            path="/",
        )


def clear_session_cookies(response: Response) -> None:
    response.delete_cookie(ACCESS_COOKIE, path="/")
    response.delete_cookie(REFRESH_COOKIE, path="/")


def _extract_user(user_payload: dict) -> AuthUser:
    meta = user_payload.get("user_metadata") or {}
    return AuthUser(
        id=str(user_payload["id"]),
        email=user_payload.get("email"),
        name=meta.get("name") or user_payload.get("name") or user_payload.get("email"),
        profile_pic_url=meta.get("avatar_url") or user_payload.get("profile_pic_url"),
    )


class SupabaseAuthMiddleware(BaseHTTPMiddleware):
    """Validates and refreshes Supabase session cookies and guards protected routes."""

    async def dispatch(
        self,
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        request.state.user = None
        request.state.access_token = None

        path = request.url.path
        if path.startswith("/static") or path in ("/healthz", "/favicon.ico"):
            return await call_next(request)

        sb: SupabaseClient = request.app.state.supabase
        access_token = request.cookies.get(ACCESS_COOKIE)
        refresh_token = request.cookies.get(REFRESH_COOKIE)
        refreshed_tokens: tuple[str, str | None, int] | None = None

        if access_token and sb.settings.is_configured:
            try:
                user_data = await sb.auth_get_user(access_token)
                request.state.user = _extract_user(user_data)
                request.state.access_token = access_token
            except SupabaseError:
                access_token = None

        if request.state.user is None and refresh_token and sb.settings.is_configured:
            try:
                session = await sb.auth_refresh_session(refresh_token)
                new_access = session.get("access_token")
                new_refresh = session.get("refresh_token")
                expires_in = int(session.get("expires_in") or 3600)
                user_data = session.get("user")
                if new_access and user_data:
                    request.state.user = _extract_user(user_data)
                    request.state.access_token = new_access
                    refreshed_tokens = (new_access, new_refresh, expires_in)
            except SupabaseError:
                pass

        if request.state.user is None and any(path.startswith(p) for p in PROTECTED_PREFIXES):
            if request.headers.get("HX-Request") == "true":
                resp = Response(status_code=204)
                resp.headers["HX-Redirect"] = "/"
                return resp
            return RedirectResponse(url="/", status_code=303)

        response = await call_next(request)
        if refreshed_tokens:
            set_session_cookies(
                response,
                access_token=refreshed_tokens[0],
                refresh_token=refreshed_tokens[1],
                max_age=refreshed_tokens[2],
            )
        return response
