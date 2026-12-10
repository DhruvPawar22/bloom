import uuid
from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from server.database import get_db
from server.schemas.cycle import InsightsOut, PredictionOut
from server.service.cycle import get_insights, get_prediction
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


@router.get("/insights", response_model=InsightsOut)
async def insights(
    today: date | None = None,
    db: AsyncSession = Depends(get_db),
    data_owner_id: uuid.UUID = Depends(get_data_owner_id),
):
    result = await get_insights(db, data_owner_id, today or date.today())
    return InsightsOut(
        has_data=result.has_data,
        cycles_tracked=result.cycles_tracked,
        average_cycle_length=result.average_cycle_length,
        average_period_length=result.average_period_length,
        regularity=result.regularity,
        std_dev_days=result.std_dev_days,
        cycle_history=[{"start_date": d, "length": n} for d, n in result.cycle_history],
        top_moods=[{"mood": m, "count": c} for m, c in result.top_moods],
        insight=result.insight,
    )
