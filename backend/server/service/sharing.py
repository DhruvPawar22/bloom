import uuid

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from server.crud import sharing as crud
from server.crud import user as user_crud
from server.models.partner_share import PartnerShare
from server.models.user import User
from server.schemas.sharing import SharedWithMeOut


async def invite_partner(db: AsyncSession, owner: User, partner_email: str) -> PartnerShare:
    email = partner_email.strip().lower()
    if email == owner.email.lower():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You can't invite yourself")
    if await crud.get_share_by_owner_email(db, owner.id, email):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="You've already invited this email")
    return await crud.create_share(db, owner.id, email)


async def accept_invite(db: AsyncSession, current_user: User, token: str) -> SharedWithMeOut:
    share = await crud.get_share_by_token(db, token)
    if not share:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invite not found")
    if current_user.email.lower() != share.partner_email:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This invite was sent to a different email address")
    if share.accepted and share.partner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Invite already accepted")
    if not share.accepted:
        share = await crud.mark_accepted(db, share, current_user.id)

    owner = await user_crud.get_user_by_id(db, str(share.owner_id))
    return SharedWithMeOut(
        id=share.id,
        owner_id=share.owner_id,
        owner_email=owner.email,
        owner_display_name=owner.display_name,
        accepted_at=share.accepted_at,
    )


async def my_shares(db: AsyncSession, owner: User) -> list[PartnerShare]:
    return await crud.list_my_shares(db, owner.id)


async def shared_with_me(db: AsyncSession, partner: User) -> list[SharedWithMeOut]:
    rows = await crud.list_shared_with_me(db, partner.id)
    return [
        SharedWithMeOut(
            id=share.id,
            owner_id=share.owner_id,
            owner_email=owner.email,
            owner_display_name=owner.display_name,
            accepted_at=share.accepted_at,
        )
        for share, owner in rows
    ]


async def revoke_share(db: AsyncSession, current_user: User, share_id: uuid.UUID) -> None:
    share = await crud.get_share_by_id(db, share_id)
    # Same 404 for "missing" and "not yours", so existence isn't leaked.
    if not share or current_user.id not in (share.owner_id, share.partner_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Share not found")
    await crud.delete_share(db, share)
