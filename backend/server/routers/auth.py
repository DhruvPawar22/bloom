import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from server.database import get_db
from server.utils.dependencies import get_current_user
from server.models.user import User
from server.schemas.user import UserCreate, UserLogin, UserOutput, Token
from server.service import google_oauth
from server.service.user import register_user, login_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserOutput, status_code=status.HTTP_201_CREATED)
async def register(user_input: UserCreate, db: AsyncSession = Depends(get_db)):
    return await register_user(db, user_input)

@router.post("/login", response_model=Token, status_code=status.HTTP_200_OK)
async def login(user_input: UserLogin, db: AsyncSession = Depends(get_db)):
    return await login_user(db, user_input)


@router.get("/me", response_model=UserOutput)
async def me(current_user: User = Depends(get_current_user)):
    return current_user



@router.get("/google/login")
async def google_login():
    if not google_oauth.is_configured():
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Google sign-in is not configured")
    url = google_oauth.build_auth_url(google_oauth.create_state())
    return RedirectResponse(url, status_code=status.HTTP_307_TEMPORARY_REDIRECT)


@router.get("/google/callback")
async def google_callback(
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    frontend = google_oauth.frontend_url()

    def to(path: str) -> RedirectResponse:
        return RedirectResponse(f"{frontend}{path}", status_code=status.HTTP_307_TEMPORARY_REDIRECT)

    if not google_oauth.verify_state(state):
        return to("/login?error=oauth_state")
    if error or not code:
        return to("/login?error=oauth_failed")
    try:
        token_data = await google_oauth.exchange_code(code)
        info = await google_oauth.fetch_userinfo(token_data["access_token"])
        if not info.get("email_verified") or not info.get("email") or not info.get("sub"):
            raise google_oauth.GoogleOAuthError("email not verified")
        user = await google_oauth.find_or_create_google_user(db, info)
    except (google_oauth.GoogleOAuthError, httpx.HTTPError, KeyError):
        return to("/login?error=oauth_failed")
    # The token goes in the URL fragment so it never reaches server logs.
    return to(f"/auth/callback#token={google_oauth.make_login_token(user)}")
