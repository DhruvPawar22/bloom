import os

# Must be set before server modules are imported (utils.auth reads SECRET_KEY at import).
os.environ.setdefault("SECRET_KEY", "test-secret-key")
os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://test:test@localhost:5432/test_unused")
