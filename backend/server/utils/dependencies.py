import uuid

from fastapi import Depends, HTTPException, Query, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession

from server.crud import sharing as sharing_crud
from server.crud import user as crud
from server.database import get_db
from server.models.user import User
from server.utils.auth import decode_access_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    payload = decode_access_token(token)
    user_id: str = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    user = await crud.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    return user



async def get_data_owner_id(
    owner_id: uuid.UUID | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> uuid.UUID:
    """Whose data a read endpoint should return.

    No owner_id (or your own id) -> your data. Someone else's id -> only if they've shared with you.
    """
    if owner_id is None or owner_id == current_user.id:
        return current_user.id
    if await sharing_crud.get_accepted_share(db, owner_id, current_user.id):
        return owner_id
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have access to this user's data")
