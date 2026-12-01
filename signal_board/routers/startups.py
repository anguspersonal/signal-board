from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import HTMLResponse, RedirectResponse

from signal_board.models import StartupFilterOptions
from signal_board.services import comments as comment_svc
from signal_board.services import engagements as engagement_svc
from signal_board.services import ratings as rating_svc
from signal_board.services import startups as startup_svc
from signal_board.supabase_client import SupabaseClient
from signal_board.templating import templates

router = APIRouter(tags=["startups"])


def _parse_tags(raw: str) -> list[str]:
    return [t.strip() for t in raw.split(",") if t.strip()]


def _build_filters(
    q: str | None = None,
    visibility: list[str] | None = None,
    status: list[str] | None = None,
    tag: str | None = None,
    min_rating: str | None = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    user_only: bool = False,
) -> StartupFilterOptions:
    parsed_min = float(min_rating) if min_rating else None
    safe_sort_by: Literal["created_at", "avg_rating", "name"] = (
        sort_by if sort_by in ("created_at", "avg_rating", "name") else "created_at"
    )
    safe_sort_order: Literal["asc", "desc"] = "asc" if sort_order == "asc" else "desc"
    return StartupFilterOptions(
        q=q or None,
        visibility=[v for v in (visibility or []) if v],
        status=[s for s in (status or []) if s],
        tags=[tag] if tag else [],
        user_only=user_only,
        min_rating=parsed_min,
        sort_by=safe_sort_by,
        sort_order=safe_sort_order,
    )


@router.get("/startups", response_class=HTMLResponse)
async def startups_list(
    request: Request,
    q: str | None = Query(default=None),
    visibility: list[str] | None = Query(default=None),
    status: list[str] | None = Query(default=None),
    tag: str | None = Query(default=None),
    min_rating: str | None = Query(default=None),
    sort_by: str = Query(default="created_at"),
    sort_order: str = Query(default="desc"),
    user_only: bool = Query(default=False),
) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    filters = _build_filters(q, visibility, status, tag, min_rating, sort_by, sort_order, user_only)
    startups = await startup_svc.list_startups(
        sb, request.state.user.id, request.state.access_token, filters
    )
    return templates.TemplateResponse(
        request=request,
        name="startups/list.html",
        context={
            "user": request.state.user,
            "active_nav": "startups",
            "startups": startups,
            "filters": filters,
        },
    )


@router.get("/partials/startups/grid", response_class=HTMLResponse)
async def startups_grid_partial(
    request: Request,
    q: str | None = Query(default=None),
    visibility: list[str] | None = Query(default=None),
    status: list[str] | None = Query(default=None),
    tag: str | None = Query(default=None),
    min_rating: str | None = Query(default=None),
    sort_by: str = Query(default="created_at"),
    sort_order: str = Query(default="desc"),
    user_only: bool = Query(default=False),
) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    filters = _build_filters(q, visibility, status, tag, min_rating, sort_by, sort_order, user_only)
    startups = await startup_svc.list_startups(
        sb, request.state.user.id, request.state.access_token, filters
    )
    return templates.TemplateResponse(
        request=request,
        name="partials/startup_grid.html",
        context={"user": request.state.user, "startups": startups},
    )


@router.get("/startups/new", response_class=HTMLResponse)
async def startup_new_form(request: Request) -> HTMLResponse:
    return templates.TemplateResponse(
        request=request,
        name="startups/form.html",
        context={
            "user": request.state.user,
            "active_nav": "startups",
            "startup": None,
            "action_url": "/startups/new",
            "submit_label": "Create startup",
        },
    )


@router.post("/startups/new")
async def startup_create(
    request: Request,
    name: str = Form(...),
    summary: str = Form(""),
    description: str = Form(""),
    website_url: str = Form(""),
    visibility: str = Form("invite-only"),
    status: str = Form("Discovery"),
    tags: str = Form(""),
    asks_and_opportunities: str = Form(""),
    your_involvement: str = Form(""),
    logo: UploadFile | None = File(default=None),
) -> RedirectResponse:
    sb: SupabaseClient = request.app.state.supabase
    logo_url: str | None = None
    if logo and logo.filename:
        data = await logo.read()
        if data:
            logo_url = await startup_svc.upload_startup_logo(
                sb,
                request.state.user.id,
                logo.filename,
                data,
                logo.content_type or "image/png",
                request.state.access_token,
            )

    created = await startup_svc.create_startup(
        sb,
        request.state.user.id,
        request.state.access_token,
        name=name,
        summary=summary,
        description=description,
        website_url=website_url,
        visibility=visibility,
        status=status,
        tags=_parse_tags(tags),
        asks_and_opportunities=asks_and_opportunities,
        your_involvement=your_involvement,
        logo_url=logo_url,
    )
    return RedirectResponse(url=f"/startups/{created['id']}", status_code=303)


@router.get("/startups/{startup_id}", response_class=HTMLResponse)
async def startup_detail(
    request: Request,
    startup_id: str,
    comment_sort: Literal["top", "new", "old"] = Query(default="top"),
) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    startup = await startup_svc.get_startup_by_id(
        sb, startup_id, request.state.user.id, request.state.access_token
    )
    if startup is None:
        raise HTTPException(status_code=404, detail="Startup not found")

    comments = await comment_svc.get_comment_tree(
        sb, startup_id, request.state.user.id, request.state.access_token, sort=comment_sort
    )
    return templates.TemplateResponse(
        request=request,
        name="startups/detail.html",
        context={
            "user": request.state.user,
            "active_nav": "startups",
            "startup": startup,
            "comments": comments,
            "comment_sort": comment_sort,
        },
    )


@router.get("/partials/startups/{startup_id}/drawer", response_class=HTMLResponse)
async def startup_drawer(request: Request, startup_id: str) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    startup = await startup_svc.get_startup_by_id(
        sb, startup_id, request.state.user.id, request.state.access_token
    )
    if startup is None:
        raise HTTPException(status_code=404, detail="Startup not found")
    return templates.TemplateResponse(
        request=request,
        name="partials/startup_drawer.html",
        context={"user": request.state.user, "startup": startup},
    )


@router.get("/startups/{startup_id}/edit", response_class=HTMLResponse)
async def startup_edit_form(request: Request, startup_id: str) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    startup = await startup_svc.get_startup_by_id(
        sb, startup_id, request.state.user.id, request.state.access_token
    )
    if startup is None:
        raise HTTPException(status_code=404, detail="Startup not found")
    if startup.user_id != request.state.user.id:
        raise HTTPException(status_code=403, detail="Only the creator can edit this startup")

    return templates.TemplateResponse(
        request=request,
        name="startups/form.html",
        context={
            "user": request.state.user,
            "active_nav": "startups",
            "startup": startup,
            "action_url": f"/startups/{startup_id}/edit",
            "submit_label": "Save changes",
        },
    )


@router.post("/startups/{startup_id}/edit")
async def startup_update(
    request: Request,
    startup_id: str,
    name: str = Form(...),
    summary: str = Form(""),
    description: str = Form(""),
    website_url: str = Form(""),
    visibility: str = Form("invite-only"),
    status: str = Form("Discovery"),
    tags: str = Form(""),
    asks_and_opportunities: str = Form(""),
    your_involvement: str = Form(""),
    logo: UploadFile | None = File(default=None),
) -> RedirectResponse:
    sb: SupabaseClient = request.app.state.supabase
    updates: dict[str, object] = {
        "name": name.strip(),
        "summary": summary.strip() or None,
        "description": description.strip() or None,
        "website_url": website_url.strip() or None,
        "visibility": visibility,
        "status": status or None,
        "tags": _parse_tags(tags),
        "asks_and_opportunities": asks_and_opportunities.strip() or None,
        "your_involvement": your_involvement.strip() or None,
    }
    if logo and logo.filename:
        data = await logo.read()
        if data:
            updates["logo_url"] = await startup_svc.upload_startup_logo(
                sb,
                request.state.user.id,
                logo.filename,
                data,
                logo.content_type or "image/png",
                request.state.access_token,
            )

    await startup_svc.update_startup(
        sb, startup_id, request.state.user.id, request.state.access_token, updates
    )
    return RedirectResponse(url=f"/startups/{startup_id}", status_code=303)


@router.post("/startups/{startup_id}/delete")
async def startup_delete(request: Request, startup_id: str) -> RedirectResponse:
    sb: SupabaseClient = request.app.state.supabase
    await startup_svc.delete_startup(
        sb, startup_id, request.state.user.id, request.state.access_token
    )
    return RedirectResponse(url="/dashboard", status_code=303)


# --- HTMX Partials: Ratings, Engagements, Comments ---


@router.post("/partials/startups/{startup_id}/ratings", response_class=HTMLResponse)
async def startup_submit_rating(
    request: Request,
    startup_id: str,
    dimension: str = Form(...),
    score: int = Form(...),
    comment: str = Form(""),
    visibility: str = Form("public"),
) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    await rating_svc.submit_rating(
        sb,
        startup_id=startup_id,
        user_id=request.state.user.id,
        dimension=dimension,
        score=score,
        comment=comment,
        visibility=visibility,
        access_token=request.state.access_token,
    )
    startup = await startup_svc.get_startup_by_id(
        sb, startup_id, request.state.user.id, request.state.access_token
    )
    return templates.TemplateResponse(
        request=request,
        name="partials/rating_section.html",
        context={"user": request.state.user, "startup": startup, "just_saved": True},
    )


@router.post("/partials/startups/{startup_id}/engage/{engagement_type}", response_class=HTMLResponse)
async def startup_toggle_engagement(
    request: Request,
    startup_id: str,
    engagement_type: Literal["saved", "interest"],
) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    await engagement_svc.toggle_engagement(
        sb,
        startup_id=startup_id,
        user_id=request.state.user.id,
        engagement_type=engagement_type,
        access_token=request.state.access_token,
    )
    startup = await startup_svc.get_startup_by_id(
        sb, startup_id, request.state.user.id, request.state.access_token
    )
    return templates.TemplateResponse(
        request=request,
        name="partials/engagement_buttons.html",
        context={"user": request.state.user, "startup": startup},
    )


@router.get("/partials/startups/{startup_id}/comments", response_class=HTMLResponse)
async def startup_comments_partial(
    request: Request,
    startup_id: str,
    sort: Literal["top", "new", "old"] = Query(default="top"),
) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    comments = await comment_svc.get_comment_tree(
        sb, startup_id, request.state.user.id, request.state.access_token, sort=sort
    )
    return templates.TemplateResponse(
        request=request,
        name="partials/comment_thread.html",
        context={
            "user": request.state.user,
            "startup_id": startup_id,
            "comments": comments,
            "comment_sort": sort,
        },
    )


@router.post("/partials/startups/{startup_id}/comments", response_class=HTMLResponse)
async def startup_comment_create(
    request: Request,
    startup_id: str,
    content: str = Form(...),
    parent_comment_id: str = Form(""),
    sort: Literal["top", "new", "old"] = Form("top"),
) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    await comment_svc.create_comment(
        sb,
        startup_id=startup_id,
        user_id=request.state.user.id,
        content=content,
        parent_comment_id=parent_comment_id or None,
        access_token=request.state.access_token,
    )
    comments = await comment_svc.get_comment_tree(
        sb, startup_id, request.state.user.id, request.state.access_token, sort=sort
    )
    return templates.TemplateResponse(
        request=request,
        name="partials/comment_thread.html",
        context={
            "user": request.state.user,
            "startup_id": startup_id,
            "comments": comments,
            "comment_sort": sort,
        },
    )


@router.post("/partials/startups/{startup_id}/comments/{comment_id}/vote", response_class=HTMLResponse)
async def startup_comment_vote(
    request: Request,
    startup_id: str,
    comment_id: str,
    value: int = Form(...),
    sort: Literal["top", "new", "old"] = Form("top"),
) -> HTMLResponse:
    if value not in (-1, 1):
        raise HTTPException(status_code=422, detail="Vote must be -1 or 1")
    vote_val: Literal[-1, 1] = 1 if value == 1 else -1
    sb: SupabaseClient = request.app.state.supabase
    await comment_svc.vote_comment(
        sb,
        comment_id=comment_id,
        user_id=request.state.user.id,
        value=vote_val,
        access_token=request.state.access_token,
    )
    comments = await comment_svc.get_comment_tree(
        sb, startup_id, request.state.user.id, request.state.access_token, sort=sort
    )
    return templates.TemplateResponse(
        request=request,
        name="partials/comment_thread.html",
        context={
            "user": request.state.user,
            "startup_id": startup_id,
            "comments": comments,
            "comment_sort": sort,
        },
    )


@router.post("/partials/startups/{startup_id}/comments/{comment_id}/delete", response_class=HTMLResponse)
async def startup_comment_delete(
    request: Request,
    startup_id: str,
    comment_id: str,
    sort: Literal["top", "new", "old"] = Form("top"),
) -> HTMLResponse:
    sb: SupabaseClient = request.app.state.supabase
    await comment_svc.soft_delete_comment(
        sb,
        comment_id=comment_id,
        user_id=request.state.user.id,
        access_token=request.state.access_token,
    )
    comments = await comment_svc.get_comment_tree(
        sb, startup_id, request.state.user.id, request.state.access_token, sort=sort
    )
    return templates.TemplateResponse(
        request=request,
        name="partials/comment_thread.html",
        context={
            "user": request.state.user,
            "startup_id": startup_id,
            "comments": comments,
            "comment_sort": sort,
        },
    )
