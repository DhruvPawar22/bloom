from sqlalchemy.pool import NullPool

from server.db_url import engine_config, is_pooled_host, normalize_database_url
from server.main import allowed_origins

NEON = "postgresql://user:p%40ss@ep-cool-123-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"


def test_neon_url_is_made_asyncpg_friendly():
    url = normalize_database_url(NEON)
    assert url.startswith("postgresql+asyncpg://user:p%40ss@ep-cool-123-pooler.eu-central-1.aws.neon.tech/neondb")
    assert "ssl=require" in url
    assert "sslmode" not in url and "channel_binding" not in url


def test_heroku_style_scheme_and_already_correct_urls():
    assert normalize_database_url("postgres://u:p@h/db").startswith("postgresql+asyncpg://u:p@h/db")
    local = "postgresql+asyncpg://dhruv:dhruv@localhost:5432/bloom_db"
    assert normalize_database_url(local) == local


def test_pooled_host_detection():
    assert is_pooled_host(NEON)
    assert not is_pooled_host("postgresql://u:p@ep-cool-123.eu-central-1.aws.neon.tech/db")


def test_local_engine_keeps_a_pool_and_pre_pings():
    url, kwargs = engine_config("postgresql+asyncpg://u:p@localhost/db", serverless=False)
    assert kwargs == {"pool_pre_ping": True} and "prepared_statement_cache_size" not in url


def test_serverless_engine_has_no_pool_and_no_statement_cache():
    url, kwargs = engine_config(NEON, serverless=True)
    assert kwargs["poolclass"] is NullPool
    assert kwargs["connect_args"]["statement_cache_size"] == 0
    assert "prepared_statement_cache_size=0" in url and "ssl=require" in url


def test_pooled_host_disables_statement_cache_even_with_a_pool():
    _, kwargs = engine_config(NEON, serverless=False)
    assert kwargs["connect_args"]["statement_cache_size"] == 0 and "poolclass" not in kwargs


def test_cors_defaults_to_any_origin_for_local_dev(monkeypatch):
    monkeypatch.delenv("CORS_ORIGINS", raising=False)
    monkeypatch.setenv("FRONTEND_URL", "http://localhost:5173")
    assert allowed_origins() == ["*"]


def test_cors_is_restricted_when_configured(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", "https://bloom.example.com/, https://preview.example.com")
    monkeypatch.setenv("FRONTEND_URL", "https://bloom.example.com")
    assert allowed_origins() == ["https://bloom.example.com", "https://preview.example.com"]
