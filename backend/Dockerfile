# syntax=docker/dockerfile:1
# Bloom API image. Build from the backend/ folder:  docker build -t bloom-api backend
# Run:  docker run -p 8000:8000 -e DATABASE_URL=... -e SECRET_KEY=... bloom-api
# Migrate (one-off, not on every start):  docker run --rm -e DATABASE_URL=... bloom-api alembic upgrade head

# ---- Stage 1: turn poetry.lock into a pinned requirements.txt (production deps only) ----
FROM python:3.12-slim AS export
RUN pip install --no-cache-dir poetry poetry-plugin-export
WORKDIR /build
COPY pyproject.toml poetry.lock ./
RUN poetry export --only main --without-hashes -o requirements.txt

# ---- Stage 2: runtime ----
FROM python:3.12-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=8000

RUN useradd --create-home --uid 10001 app
WORKDIR /app

COPY --from=export /build/requirements.txt .
RUN pip install -r requirements.txt

COPY alembic.ini ./
COPY alembic ./alembic
COPY server ./server
RUN chown -R app:app /app
USER app

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD python -c "import os,sys,urllib.request; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:'+os.environ.get('PORT','8000')+'/health', timeout=4).status==200 else 1)"

# Most hosts inject $PORT; fall back to 8000. proxy-headers so redirects use the public scheme/host.
CMD ["sh", "-c", "exec uvicorn server.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips='*'"]
