from __future__ import annotations

from fastapi import APIRouter, File, Form, Request, UploadFile
from fastapi.responses import HTMLResponse, RedirectResponse

from signal_board.services import feed as feed_svc
from signal_board.services import network as network_svc
from signal_board.services import profile as profile_svc
from signal_board.services import startups as startup_svc
from signal_board.supabase_client import SupabaseClient
from signal_board.templating import templates

router = APIRouter(tags=["pages"])


@router.get("/dashboard", response_class=HTMLResponse)
async def dashboard(request: Request) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    buckets = await startup_svc.get_dashboard_buckets(
        sb, request.state.user.id, request.state.access_token
    )
    return templates.TemplateResponse(
        request=request,
        name="dashboard.html",
        context={
            "user": request.state.user,
            "active_nav": "dashboard",
            "buckets": buckets,
        },
    )


@router.get("/feed", response_class=HTMLResponse)
async def feed(request: Request) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    items = await feed_svc.get_activity_feed(sb, request.state.access_token)
    return templates.TemplateResponse(
        request=request,
        name="feed.html",
        context={
            "user": request.state.user,
            "active_nav": "feed",
            "items": items,
        },
    )


@router.get("/network", response_class=HTMLResponse)
async def network(request: Request) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    members = await network_svc.list_network_users(
        sb, request.state.user.id, request.state.access_token
    )
    return templates.TemplateResponse(
        request=request,
        name="network.html",
        context={
            "user": request.state.user,
            "active_nav": "network",
            "members": members,
        },
    )


@router.post("/partials/network/{member_id}/follow", response_class=HTMLResponse)
async def network_toggle_follow(request: Request, member_id: str) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    is_following = await network_svc.toggle_follow(
        sb,
        follower_id=request.state.user.id,
        followee_id=member_id,
        access_token=request.state.access_token,
    )
    return templates.TemplateResponse(
        request=request,
        name="partials/follow_button.html",
        context={"member_id": member_id, "is_following": is_following},
    )


@router.get("/profile", response_class=HTMLResponse)
async def profile_page(request: Request) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    profile = await profile_svc.get_profile(sb, request.state.user.id, request.state.access_token)
    return templates.TemplateResponse(
        request=request,
        name="profile.html",
        context={
            "user": request.state.user,
            "active_nav": "profile",
            "profile": profile,
            "saved": request.query_params.get("saved") == "1",
        },
    )


@router.post("/profile")
async def profile_update(
    request: Request,
    name: str = Form(...),
    avatar: UploadFile | None = File(default=None),
) -> RedirectResponse:
    sb: SupabaseClient = request.app.state.supabase
    avatar_url: str | None = None
    if avatar and avatar.filename:
        data = await avatar.read()
        if data:
            avatar_url = await profile_svc.upload_avatar(
                sb,
                request.state.user.id,
                avatar.filename,
                data,
                avatar.content_type or "image/png",
                request.state.access_token,
            )
    await profile_svc.upsert_profile(
        sb,
        user_id=request.state.user.id,
        name=name,
        profile_pic_url=avatar_url,
        access_token=request.state.access_token,
    )
    return RedirectResponse(url="/profile?saved=1", status_code=303)


@router.get("/settings", response_class=HTMLResponse)
async def settings_page(request: Request) -> HTMLResponse:
    return templates.TemplateResponse(
        request=request,
        name="settings.html",
        context={
            "user": request.state.user,
            "active_nav": "settings",
        },
    )
