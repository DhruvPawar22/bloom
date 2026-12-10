"""Vercel entrypoint: exposes the FastAPI app as a serverless function (all routes rewrite here)."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from server.main import app  # noqa: E402,F401
