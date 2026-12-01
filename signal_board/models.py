from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class AuthUser(BaseModel):
    id: str
    email: str | None = None
    name: str | None = None
    profile_pic_url: str | None = None


class UserProfile(BaseModel):
    id: str
    name: str | None = None
    profile_pic_url: str | None = None
    created_at: str | None = None
    is_following: bool = False


class DimensionRatingSummary(BaseModel):
    avg: float
    count: int


class RatingItem(BaseModel):
    id: str
    startup_id: str | None = None
    user_id: str
    dimension: str
    score: int = Field(ge=1, le=5)
    comment: str | None = None
    visibility: str = "public"
    created_at: str | None = None
    most_recent_from_user: bool = True


class Startup(BaseModel):
    id: str
    user_id: str
    name: str
    summary: str | None = None
    description: str | None = None
    tags: list[str] = Field(default_factory=list)
    logo_url: str | None = None
    website_url: str | None = None
    visibility: Literal["public", "invite-only", "private"] = "invite-only"
    status: str | None = None
    asks_and_opportunities: str | None = None
    your_involvement: str | None = None
    created_at: str | None = None
    updated_at: str | None = None

    # Enriched fields
    creator_name: str = "Unknown"
    avg_rating: float | None = None
    dimension_ratings: dict[str, DimensionRatingSummary] = Field(default_factory=dict)
    user_ratings: list[RatingItem] = Field(default_factory=list)
    saved: bool = False
    interested: bool = False


class StartupFilterOptions(BaseModel):
    q: str | None = None
    visibility: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    status: list[str] = Field(default_factory=list)
    user_only: bool = False
    min_rating: float | None = None
    max_rating: float | None = None
    sort_by: Literal["created_at", "avg_rating", "name"] = "created_at"
    sort_order: Literal["asc", "desc"] = "desc"


class CommentAuthor(BaseModel):
    id: str
    name: str | None = None
    profile_pic_url: str | None = None


class CommentNode(BaseModel):
    id: str
    startup_id: str
    user_id: str
    parent_comment_id: str | None = None
    content: str
    score: int = 0
    is_deleted: bool = False
    created_at: str
    updated_at: str | None = None
    author: CommentAuthor | None = None
    my_vote: Literal[-1, 0, 1] = 0
    children: list[CommentNode] = Field(default_factory=list)


class FeedItem(BaseModel):
    kind: Literal["startup", "rating", "comment"]
    id: str
    startup_id: str
    startup_name: str
    actor_name: str
    summary: str
    created_at: str
