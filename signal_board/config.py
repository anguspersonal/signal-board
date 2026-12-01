from __future__ import annotations

import os
from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings.

    Accepts both standard SUPABASE_* and legacy NEXT_PUBLIC_SUPABASE_* names
    so existing Vercel environment variables work without renaming.
    """

    model_config = SettingsConfigDict(
        env_file=(".env.local", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    supabase_url: str = Field(default="")
    supabase_anon_key: str = Field(default="")
    app_env: str = Field(default="development")
    cookie_secure: bool | None = Field(default=None)

    @property
    def resolved_supabase_url(self) -> str:
        val = self.supabase_url or os.getenv("NEXT_PUBLIC_SUPABASE_URL", "")
        return val.rstrip("/")

    @property
    def resolved_supabase_anon_key(self) -> str:
        return self.supabase_anon_key or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "")

    @property
    def is_configured(self) -> bool:
        return bool(self.resolved_supabase_url and self.resolved_supabase_anon_key)

    @property
    def use_secure_cookies(self) -> bool:
        if self.cookie_secure is not None:
            return self.cookie_secure
        return self.app_env == "production" or bool(os.getenv("VERCEL"))


@lru_cache
def get_settings() -> Settings:
    return Settings()
