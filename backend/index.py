"""Vercel entrypoint. Vercel's FastAPI support looks for `app` in a root file like this one
and routes every request to it with the original path, so no rewrite rules are needed."""
from server.main import app  # noqa: F401
