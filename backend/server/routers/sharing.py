import uuid

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from server.database import get_db
from server.models.user import User
from server.schemas.sharing import InviteCreate, ShareOut, SharedWithMeOut
from server.service import sharing as service
from server.utils.dependencies import get_current_user

router = APIRouter(prefix="/sharing", tags=["sharing"])


@router.post("/invite", response_model=ShareOut, status_code=status.HTTP_201_CREATED)
async def invite(
    data: InviteCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await service.invite_partner(db, current_user, data.partner_email)


@router.post("/accept/{token}", response_model=SharedWithMeOut)
async def accept(
    token: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await service.accept_invite(db, current_user, token)


@router.get("/my-shares", response_model=list[ShareOut])
async def my_shares(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await service.my_shares(db, current_user)


@router.get("/shared-with-me", response_model=list[SharedWithMeOut])
async def shared_with_me(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await service.shared_with_me(db, current_user)


@router.delete("/{share_id}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke(
    share_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await service.revoke_share(db, current_user, share_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
