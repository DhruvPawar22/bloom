from server.models.user import User
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
    result = await db.execute(select(User).where(User.email == email))
    return result.scalar_one_or_none()


async def get_user_by_id(db: AsyncSession, user_id: str) -> User | None:
    result = await db.execute(select(User).where(User.id == user_id))
    return result.scalar_one_or_none()


async def create_user(db: AsyncSession, email: str, hashed_password: str, display_name: str | None = None) -> User:
    new_user = User(email=email, hashed_password=hashed_password, display_name=display_name)
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    return new_user

async def get_user_by_email_ci(db: AsyncSession, email: str) -> User | None:
    """Case-insensitive email lookup (Google returns the address in its own casing)."""
    result = await db.execute(select(User).where(func.lower(User.email) == email.lower()))
    return result.scalars().first()


async def get_user_by_google_id(db: AsyncSession, google_id: str) -> User | None:
    result = await db.execute(select(User).where(User.google_id == google_id))
    return result.scalar_one_or_none()


async def create_oauth_user(db: AsyncSession, email: str, google_id: str, display_name: str | None) -> User:
    user = User(
        email=email.lower(),
        hashed_password=None,
        google_id=google_id,
        display_name=display_name,
        auth_provider="google",
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def link_google_id(db: AsyncSession, user: User, google_id: str) -> User:
    """Attach a Google account to an existing user; auth_provider stays as it was."""
    user.google_id = google_id
    await db.commit()
    await db.refresh(user)
    return user
