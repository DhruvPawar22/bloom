"""Turn whatever DATABASE_URL a host gives us into one SQLAlchemy + asyncpg can use.

Neon (and most hosts) hand out `postgresql://user:pass@host/db?sslmode=require&channel_binding=require`.
asyncpg doesn't understand `sslmode` (it wants `ssl`) or `channel_binding`, and SQLAlchemy needs the
`+asyncpg` driver in the scheme. This module has no side effects so it can be unit tested.
"""
import uuid
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

_DROP_PARAMS = {"channel_binding"}  # libpq-only options asyncpg rejects


def normalize_database_url(url: str) -> str:
    url = url.strip()
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            url = "postgresql+asyncpg://" + url[len(prefix):]
            break

    parts = urlsplit(url)
    query = []
    for key, value in parse_qsl(parts.query, keep_blank_values=True):
        if key in _DROP_PARAMS:
            continue
        query.append(("ssl" if key == "sslmode" else key, value))
    return urlunsplit(parts._replace(query=urlencode(query)))


def is_pooled_host(url: str) -> bool:
    """Neon's pooled endpoints (PgBouncer, transaction mode) have `-pooler` in the host name."""
    host = urlsplit(url).hostname or ""
    return "-pooler" in host


def engine_config(raw_url: str, serverless: bool) -> tuple[str, dict]:
    """Return (url, create_async_engine kwargs).

    - serverless: every invocation may be a fresh process, so don't keep a connection pool
      (the database's own pooler does that job).
    - pooled host / serverless: PgBouncer in transaction mode can't reuse prepared statements,
      so turn asyncpg's statement caching off.
    """
    url = normalize_database_url(raw_url)
    kwargs: dict = {}
    if serverless:
        from sqlalchemy.pool import NullPool

        kwargs["poolclass"] = NullPool
    else:
        kwargs["pool_pre_ping"] = True  # drop connections the database closed while idle

    if serverless or is_pooled_host(url):
        parts = urlsplit(url)
        query = parse_qsl(parts.query, keep_blank_values=True)
        query.append(("prepared_statement_cache_size", "0"))
        url = urlunsplit(parts._replace(query=urlencode(query)))
        kwargs["connect_args"] = {
            "statement_cache_size": 0,
            "prepared_statement_name_func": lambda: f"__asyncpg_{uuid.uuid4()}__",
        }
    return url, kwargs
