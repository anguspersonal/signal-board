from __future__ import annotations

from typing import Any

import httpx

from signal_board.config import Settings, get_settings


class SupabaseError(Exception):
    """Raised when a Supabase Auth, PostgREST, or Storage call fails."""

    def __init__(self, message: str, status_code: int = 500, code: str | None = None) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code


class SupabaseClient:
    """Lightweight async client for Supabase GoTrue, PostgREST, and Storage.

    Forwards the user's JWT as Authorization Bearer so Postgres RLS policies
    continue to enforce multi-tenant access rules.
    """

    def __init__(
        self,
        settings: Settings | None = None,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.settings = settings or get_settings()
        self._transport = transport

    @property
    def base_url(self) -> str:
        return self.settings.resolved_supabase_url

    @property
    def anon_key(self) -> str:
        return self.settings.resolved_supabase_anon_key

    def _ensure_configured(self) -> None:
        if not self.settings.is_configured:
            raise SupabaseError(
                "Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.",
                status_code=503,
            )

    def _headers(
        self,
        access_token: str | None = None,
        extra: dict[str, str] | None = None,
    ) -> dict[str, str]:
        token = access_token or self.anon_key
        headers = {
            "apikey": self.anon_key,
            "Authorization": f"Bearer {token}",
        }
        if extra:
            headers.update(extra)
        return headers

    def _client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(
            base_url=self.base_url,
            timeout=15.0,
            transport=self._transport,
        )

    @staticmethod
    def _parse_error(resp: httpx.Response) -> SupabaseError:
        try:
            body = resp.json()
            msg = (
                body.get("msg")
                or body.get("error_description")
                or body.get("message")
                or body.get("error")
                or resp.text
            )
            code = body.get("code")
        except Exception:
            msg = resp.text or f"HTTP {resp.status_code}"
            code = None
        return SupabaseError(str(msg), status_code=resp.status_code, code=code)

    # --- Auth (GoTrue) ---

    async def auth_sign_in_password(self, email: str, password: str) -> dict[str, Any]:
        self._ensure_configured()
        async with self._client() as client:
            resp = await client.post(
                "/auth/v1/token",
                params={"grant_type": "password"},
                headers=self._headers(extra={"Content-Type": "application/json"}),
                json={"email": email, "password": password},
            )
        if resp.status_code >= 400:
            raise self._parse_error(resp)
        return resp.json()

    async def auth_sign_up(
        self, email: str, password: str, name: str | None = None
    ) -> dict[str, Any]:
        self._ensure_configured()
        payload: dict[str, Any] = {"email": email, "password": password}
        if name:
            payload["data"] = {"name": name}
        async with self._client() as client:
            resp = await client.post(
                "/auth/v1/signup",
                headers=self._headers(extra={"Content-Type": "application/json"}),
                json=payload,
            )
        if resp.status_code >= 400:
            raise self._parse_error(resp)
        return resp.json()

    async def auth_send_magic_link(self, email: str, redirect_to: str) -> None:
        self._ensure_configured()
        async with self._client() as client:
            resp = await client.post(
                "/auth/v1/otp",
                headers=self._headers(extra={"Content-Type": "application/json"}),
                json={"email": email, "create_user": True, "email_redirect_to": redirect_to},
            )
        if resp.status_code >= 400:
            raise self._parse_error(resp)

    async def auth_refresh_session(self, refresh_token: str) -> dict[str, Any]:
        self._ensure_configured()
        async with self._client() as client:
            resp = await client.post(
                "/auth/v1/token",
                params={"grant_type": "refresh_token"},
                headers=self._headers(extra={"Content-Type": "application/json"}),
                json={"refresh_token": refresh_token},
            )
        if resp.status_code >= 400:
            raise self._parse_error(resp)
        return resp.json()

    async def auth_get_user(self, access_token: str) -> dict[str, Any]:
        self._ensure_configured()
        async with self._client() as client:
            resp = await client.get(
                "/auth/v1/user",
                headers=self._headers(access_token=access_token),
            )
        if resp.status_code >= 400:
            raise self._parse_error(resp)
        return resp.json()

    async def auth_sign_out(self, access_token: str) -> None:
        self._ensure_configured()
        async with self._client() as client:
            await client.post(
                "/auth/v1/logout",
                headers=self._headers(access_token=access_token),
            )

    # --- PostgREST ---

    async def rest_select(
        self,
        table: str,
        params: dict[str, Any] | list[tuple[str, str]] | None = None,
        access_token: str | None = None,
    ) -> list[dict[str, Any]]:
        self._ensure_configured()
        async with self._client() as client:
            resp = await client.get(
                f"/rest/v1/{table}",
                params=params,
                headers=self._headers(access_token=access_token),
            )
        if resp.status_code >= 400:
            raise self._parse_error(resp)
        data = resp.json()
        return data if isinstance(data, list) else [data]

    async def rest_insert(
        self,
        table: str,
        payload: dict[str, Any] | list[dict[str, Any]],
        access_token: str | None = None,
        upsert: bool = False,
        on_conflict: str | None = None,
    ) -> list[dict[str, Any]]:
        self._ensure_configured()
        prefer = "return=representation"
        if upsert:
            prefer = "resolution=merge-duplicates,return=representation"
        params = {"on_conflict": on_conflict} if on_conflict else None
        async with self._client() as client:
            resp = await client.post(
                f"/rest/v1/{table}",
                params=params,
                headers=self._headers(
                    access_token=access_token,
                    extra={"Content-Type": "application/json", "Prefer": prefer},
                ),
                json=payload,
            )
        if resp.status_code >= 400:
            raise self._parse_error(resp)
        if not resp.content:
            return []
        data = resp.json()
        return data if isinstance(data, list) else [data]

    async def rest_update(
        self,
        table: str,
        params: dict[str, Any] | list[tuple[str, str]],
        payload: dict[str, Any],
        access_token: str | None = None,
    ) -> list[dict[str, Any]]:
        self._ensure_configured()
        async with self._client() as client:
            resp = await client.patch(
                f"/rest/v1/{table}",
                params=params,
                headers=self._headers(
                    access_token=access_token,
                    extra={"Content-Type": "application/json", "Prefer": "return=representation"},
                ),
                json=payload,
            )
        if resp.status_code >= 400:
            raise self._parse_error(resp)
        if not resp.content:
            return []
        data = resp.json()
        return data if isinstance(data, list) else [data]

    async def rest_delete(
        self,
        table: str,
        params: dict[str, Any] | list[tuple[str, str]],
        access_token: str | None = None,
    ) -> None:
        self._ensure_configured()
        async with self._client() as client:
            resp = await client.delete(
                f"/rest/v1/{table}",
                params=params,
                headers=self._headers(access_token=access_token),
            )
        if resp.status_code >= 400:
            raise self._parse_error(resp)

    # --- Storage ---

    async def storage_upload(
        self,
        bucket: str,
        path: str,
        data: bytes,
        content_type: str,
        access_token: str | None = None,
    ) -> str:
        self._ensure_configured()
        async with self._client() as client:
            resp = await client.post(
                f"/storage/v1/object/{bucket}/{path}",
                headers=self._headers(
                    access_token=access_token,
                    extra={"Content-Type": content_type, "x-upsert": "true"},
                ),
                content=data,
            )
        if resp.status_code >= 400:
            raise self._parse_error(resp)
        return f"{self.base_url}/storage/v1/object/public/{bucket}/{path}"
