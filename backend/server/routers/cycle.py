from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from server.database import get_db
from server.models.user import User
from server.schemas.cycle import PredictionOut
from server.service.cycle import get_prediction
from server.utils.dependencies import get_current_user

router = APIRouter(prefix="/cycle", tags=["cycle"])


@router.get("/prediction", response_model=PredictionOut)
async def prediction(
    today: date | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # The frontend sends its local date as `today`, so day boundaries match the user's timezone.
    return await get_prediction(db, current_user.id, today or date.today())
