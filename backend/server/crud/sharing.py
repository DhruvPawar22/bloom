import secrets
import uuid
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from server.models.partner_share import PartnerShare
from server.models.user import User


async def get_share_by_owner_email(db: AsyncSession, owner_id: uuid.UUID, email: str) -> PartnerShare | None:
    result = await db.execute(
        select(PartnerShare).where(PartnerShare.owner_id == owner_id, PartnerShare.partner_email == email)
    )
    return result.scalar_one_or_none()


async def get_share_by_token(db: AsyncSession, token: str) -> PartnerShare | None:
    result = await db.execute(select(PartnerShare).where(PartnerShare.invite_token == token))
    return result.scalar_one_or_none()


async def get_share_by_id(db: AsyncSession, share_id: uuid.UUID) -> PartnerShare | None:
    result = await db.execute(select(PartnerShare).where(PartnerShare.id == share_id))
    return result.scalar_one_or_none()


async def get_accepted_share(db: AsyncSession, owner_id: uuid.UUID, partner_id: uuid.UUID) -> PartnerShare | None:
    result = await db.execute(
        select(PartnerShare).where(
            PartnerShare.owner_id == owner_id,
            PartnerShare.partner_id == partner_id,
            PartnerShare.accepted.is_(True),
        )
    )
    return result.scalar_one_or_none()


async def create_share(db: AsyncSession, owner_id: uuid.UUID, email: str) -> PartnerShare:
    share = PartnerShare(owner_id=owner_id, partner_email=email, invite_token=secrets.token_urlsafe(32))
    db.add(share)
    await db.commit()
    await db.refresh(share)
    return share


async def mark_accepted(db: AsyncSession, share: PartnerShare, partner_id: uuid.UUID) -> PartnerShare:
    share.partner_id = partner_id
    share.accepted = True
    share.accepted_at = datetime.utcnow()
    await db.commit()
    await db.refresh(share)
    return share


async def list_my_shares(db: AsyncSession, owner_id: uuid.UUID) -> list[PartnerShare]:
    result = await db.execute(
        select(PartnerShare).where(PartnerShare.owner_id == owner_id).order_by(PartnerShare.created_at.desc())
    )
    return list(result.scalars().all())


async def list_shared_with_me(db: AsyncSession, partner_id: uuid.UUID) -> list[tuple[PartnerShare, User]]:
    result = await db.execute(
        select(PartnerShare, User)
        .join(User, User.id == PartnerShare.owner_id)
        .where(PartnerShare.partner_id == partner_id, PartnerShare.accepted.is_(True))
        .order_by(PartnerShare.accepted_at.desc())
    )
    return [(share, owner) for share, owner in result.all()]


async def delete_share(db: AsyncSession, share: PartnerShare) -> None:
    await db.delete(share)
    await db.commit()
