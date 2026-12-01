from __future__ import annotations

from fastapi import APIRouter, Form, Query, Request, Response
from fastapi.responses import HTMLResponse, RedirectResponse

from signal_board.middleware import clear_session_cookies, set_session_cookies
from signal_board.supabase_client import SupabaseClient, SupabaseError
from signal_board.templating import templates

router = APIRouter(tags=["auth"])


@router.get("/", response_class=HTMLResponse)
async def landing(request: Request) -> Response:
    if request.state.user is not None:
        return RedirectResponse(url="/dashboard", status_code=303)
    return templates.TemplateResponse(
        request=request,
        name="landing.html",
        context={
            "user": None,
            "error": request.query_params.get("error"),
            "notice": request.query_params.get("notice"),
        },
    )


@router.post("/login")
async def login(
    request: Request,
    email: str = Form(...),
    password: str = Form(...),
) -> Response:
    sb: SupabaseClient = request.app.state.supabase
    try:
        session = await sb.auth_sign_in_password(email.strip(), password)
    except SupabaseError as exc:
        return templates.TemplateResponse(
            request=request,
            name="landing.html",
            context={"user": None, "error": str(exc), "notice": None},
            status_code=400,
        )

    response = RedirectResponse(url="/dashboard", status_code=303)
    set_session_cookies(
        response,
        access_token=session["access_token"],
        refresh_token=session.get("refresh_token"),
        max_age=int(session.get("expires_in") or 3600),
    )
    return response


@router.post("/signup")
async def signup(
    request: Request,
    email: str = Form(...),
    password: str = Form(...),
    name: str = Form(""),
) -> Response:
    sb: SupabaseClient = request.app.state.supabase
    try:
        result = await sb.auth_sign_up(email.strip(), password, name=name.strip() or None)
    except SupabaseError as exc:
        return templates.TemplateResponse(
            request=request,
            name="landing.html",
            context={"user": None, "error": str(exc), "notice": None},
            status_code=400,
        )

    if result.get("access_token"):
        response = RedirectResponse(url="/dashboard", status_code=303)
        set_session_cookies(
            response,
            access_token=result["access_token"],
            refresh_token=result.get("refresh_token"),
            max_age=int(result.get("expires_in") or 3600),
        )
        return response

    return templates.TemplateResponse(
        request=request,
        name="landing.html",
        context={
            "user": None,
            "error": None,
            "notice": "Check your email to confirm your account before signing in.",
        },
    )


@router.post("/magic-link")
async def magic_link(
    request: Request,
    email: str = Form(...),
) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    callback_url = str(request.url_for("auth_callback"))
    try:
        await sb.auth_send_magic_link(email.strip(), redirect_to=callback_url)
    except SupabaseError as exc:
        return templates.TemplateResponse(
            request=request,
            name="landing.html",
            context={"user": None, "error": str(exc), "notice": None},
            status_code=400,
        )
    return templates.TemplateResponse(
        request=request,
        name="landing.html",
        context={
            "user": None,
            "error": None,
            "notice": "Magic link sent. Check your inbox.",
        },
    )


@router.get("/auth/callback", name="auth_callback")
async def auth_callback(
    request: Request,
    access_token: str | None = Query(default=None),
    refresh_token: str | None = Query(default=None),
) -> Response:
    if access_token:
        response = RedirectResponse(url="/dashboard", status_code=303)
        set_session_cookies(response, access_token=access_token, refresh_token=refresh_token)
        return response

    # Supabase magic links put tokens in the URL fragment (#access_token=...)
    return HTMLResponse(
        content="""<!doctype html>
<html><head><title>Signing in...</title></head>
<body>
<script>
const hash = new URLSearchParams(window.location.hash.slice(1));
const at = hash.get('access_token');
const rt = hash.get('refresh_token');
if (at) {
  const q = new URLSearchParams({ access_token: at });
  if (rt) q.set('refresh_token', rt);
  window.location.replace('/auth/callback?' + q.toString());
} else {
  window.location.replace('/?error=Sign-in+link+expired+or+invalid');
}
</script>
</body></html>"""
    )


@router.post("/logout")
async def logout(request: Request) -> RedirectResponse:
    sb: SupabaseClient = request.app.state.supabase
    token = getattr(request.state, "access_token", None)
    if token and sb.settings.is_configured:
        try:
            await sb.auth_sign_out(token)
        except SupabaseError:
            pass
    response = RedirectResponse(url="/", status_code=303)
    clear_session_cookies(response)
    return response
