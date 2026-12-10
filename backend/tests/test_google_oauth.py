from datetime import timedelta
from types import SimpleNamespace
from urllib.parse import parse_qs, urlparse

import pytest
from fastapi.testclient import TestClient

from server.main import app
from server.service import google_oauth
from server.utils.auth import create_access_token

client = TestClient(app, follow_redirects=False)


@pytest.fixture
def configured(monkeypatch):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "cid.apps.googleusercontent.com")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "secret")
    monkeypatch.setenv("GOOGLE_REDIRECT_URI", "http://localhost:8000/auth/google/callback")
    monkeypatch.setenv("FRONTEND_URL", "http://localhost:5173")


# --- state -------------------------------------------------------------------
def test_state_round_trip():
    assert google_oauth.verify_state(google_oauth.create_state()) is True


def test_state_rejects_expired_garbage_and_wrong_purpose():
    expired = create_access_token({"purpose": "google_oauth"}, expires_delta=timedelta(minutes=-1))
    assert google_oauth.verify_state(expired) is False
    assert google_oauth.verify_state("not-a-token") is False
    assert google_oauth.verify_state(None) is False
    # a normal login token must not work as state
    assert google_oauth.verify_state(create_access_token({"sub": "123"})) is False


def test_state_is_not_usable_as_login_token():
    r = client.get("/auth/me", headers={"authorization": f"Bearer {google_oauth.create_state()}"})
    assert r.status_code == 401


# --- user matching -----------------------------------------------------------
def test_choose_match():
    a, b = SimpleNamespace(name="a"), SimpleNamespace(name="b")
    assert google_oauth.choose_match(a, b) == ("google_id", a)
    assert google_oauth.choose_match(None, b) == ("email", b)
    assert google_oauth.choose_match(None, None) == ("new", None)


# --- endpoints ---------------------------------------------------------------
def test_login_returns_503_when_not_configured(monkeypatch):
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    monkeypatch.delenv("GOOGLE_CLIENT_SECRET", raising=False)
    r = client.get("/auth/google/login")
    assert r.status_code == 503
    assert r.json() == {"detail": "Google sign-in is not configured"}


def test_login_redirects_to_google(configured):
    r = client.get("/auth/google/login")
    assert r.status_code == 307
    url = urlparse(r.headers["location"])
    assert f"{url.scheme}://{url.netloc}{url.path}" == "https://accounts.google.com/o/oauth2/v2/auth"
    q = parse_qs(url.query)
    assert q["client_id"] == ["cid.apps.googleusercontent.com"]
    assert q["redirect_uri"] == ["http://localhost:8000/auth/google/callback"]
    assert q["response_type"] == ["code"] and q["scope"] == ["openid email profile"]
    assert q["prompt"] == ["select_account"]
    assert google_oauth.verify_state(q["state"][0])


def test_callback_bad_state_redirects(configured):
    r = client.get("/auth/google/callback?code=abc&state=bogus")
    assert r.status_code == 307
    assert r.headers["location"] == "http://localhost:5173/login?error=oauth_state"


def test_callback_google_error_redirects(configured):
    r = client.get(f"/auth/google/callback?error=access_denied&state={google_oauth.create_state()}")
    assert r.headers["location"] == "http://localhost:5173/login?error=oauth_failed"


def test_callback_exchange_failure_redirects(configured, monkeypatch):
    async def boom(code):
        raise google_oauth.GoogleOAuthError("nope")

    monkeypatch.setattr(google_oauth, "exchange_code", boom)
    r = client.get(f"/auth/google/callback?code=abc&state={google_oauth.create_state()}")
    assert r.headers["location"] == "http://localhost:5173/login?error=oauth_failed"


def test_callback_unverified_email_redirects(configured, monkeypatch):
    async def fake_exchange(code):
        return {"access_token": "tok"}

    async def fake_userinfo(token):
        return {"sub": "1", "email": "x@example.com", "email_verified": False}

    monkeypatch.setattr(google_oauth, "exchange_code", fake_exchange)
    monkeypatch.setattr(google_oauth, "fetch_userinfo", fake_userinfo)
    r = client.get(f"/auth/google/callback?code=abc&state={google_oauth.create_state()}")
    assert r.headers["location"] == "http://localhost:5173/login?error=oauth_failed"
