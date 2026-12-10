import os
from dotenv import load_dotenv
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base

from server.db_url import engine_config

load_dotenv()


DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise ValueError("DATABASE_URL environment variable is not set.")

# On Vercel (or when DB_SERVERLESS=1) there is no long-lived process, so no connection pool is kept.
SERVERLESS = os.getenv("DB_SERVERLESS", "").lower() in ("1", "true", "yes") or bool(os.getenv("VERCEL"))
_url, _engine_kwargs = engine_config(DATABASE_URL, SERVERLESS)
engine = create_async_engine(_url, **_engine_kwargs)

AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

Base = declarative_base()


async def get_db():
    async with AsyncSessionLocal() as session:
        yield session
