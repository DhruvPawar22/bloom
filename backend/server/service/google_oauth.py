"""Google OAuth (authorization-code flow) helpers.

The two network calls (exchange_code, fetch_userinfo) are small module-level
functions so tests can monkeypatch them.
"""
import os
from datetime import timedelta
from urllib.parse import urlencode

import httpx
from jose import JWTError, jwt
from sqlalchemy.ext.asyncio import AsyncSession

from server.crud import user as crud
from server.models.user import User
from server.utils.auth import ALGORITHM, create_access_token

AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"
USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo"
STATE_PURPOSE = "google_oauth"
STATE_TTL = timedelta(minutes=10)


class GoogleOAuthError(Exception):
    pass


# Settings are read when used (not at import) so .env loading order doesn't matter.
def client_id() -> str | None:
    return os.getenv("GOOGLE_CLIENT_ID") or None


def client_secret() -> str | None:
    return os.getenv("GOOGLE_CLIENT_SECRET") or None


def redirect_uri() -> str:
    return os.getenv("GOOGLE_REDIRECT_URI", "http://localhost:8000/auth/google/callback")


def frontend_url() -> str:
    return os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")


def is_configured() -> bool:
    return bool(client_id() and client_secret())


# --- state (CSRF protection) -------------------------------------------------
def create_state() -> str:
    return create_access_token({"purpose": STATE_PURPOSE}, expires_delta=STATE_TTL)


def verify_state(state: str | None) -> bool:
    if not state:
        return False
    try:
        payload = jwt.decode(state, os.getenv("SECRET_KEY"), algorithms=[ALGORITHM])
    except JWTError:
        return False
    return payload.get("purpose") == STATE_PURPOSE


# --- Google calls ------------------------------------------------------------
def build_auth_url(state: str) -> str:
    params = {
        "client_id": client_id(),
        "redirect_uri": redirect_uri(),
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "prompt": "select_account",
    }
    return f"{AUTH_URL}?{urlencode(params)}"


async def exchange_code(code: str) -> dict:
    async with httpx.AsyncClient(timeout=10) as http:
        resp = await http.post(
            TOKEN_URL,
            data={
                "code": code,
                "client_id": client_id(),
                "client_secret": client_secret(),
                "redirect_uri": redirect_uri(),
                "grant_type": "authorization_code",
            },
        )
    if resp.status_code != 200:
        raise GoogleOAuthError(f"token exchange failed: {resp.status_code}")
    return resp.json()


async def fetch_userinfo(access_token: str) -> dict:
    async with httpx.AsyncClient(timeout=10) as http:
        resp = await http.get(USERINFO_URL, headers={"Authorization": f"Bearer {access_token}"})
    if resp.status_code != 200:
        raise GoogleOAuthError(f"userinfo failed: {resp.status_code}")
    return resp.json()


# --- matching Google identity to a Bloom user --------------------------------
def choose_match(by_google_id: User | None, by_email: User | None) -> tuple[str, User | None]:
    """Decide what to do with a Google sign-in: ("google_id" | "email" | "new", existing user)."""
    if by_google_id is not None:
        return "google_id", by_google_id
    if by_email is not None:
        return "email", by_email
    return "new", None


async def find_or_create_google_user(db: AsyncSession, info: dict) -> User:
    google_id = info["sub"]
    email = info["email"]
    by_google_id = await crud.get_user_by_google_id(db, google_id)
    by_email = None if by_google_id else await crud.get_user_by_email_ci(db, email)
    kind, user = choose_match(by_google_id, by_email)
    if kind == "google_id":
        return user
    if kind == "email":
        # Link: the user already has a Bloom account with this (Google-verified) email.
        return await crud.link_google_id(db, user, google_id)
    return await crud.create_oauth_user(db, email=email, google_id=google_id, display_name=info.get("name"))


def make_login_token(user: User) -> str:
    return create_access_token({"sub": str(user.id)})
