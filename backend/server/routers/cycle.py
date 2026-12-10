import uuid
from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from server.database import get_db
from server.schemas.cycle import PredictionOut
from server.service.cycle import get_prediction
from server.utils.dependencies import get_data_owner_id

router = APIRouter(prefix="/cycle", tags=["cycle"])


@router.get("/prediction", response_model=PredictionOut)
async def prediction(
    today: date | None = None,
    db: AsyncSession = Depends(get_db),
    data_owner_id: uuid.UUID = Depends(get_data_owner_id),
):
    # The frontend sends its local date as `today`, so day boundaries match the user's timezone.
    return await get_prediction(db, data_owner_id, today or date.today())
