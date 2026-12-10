import uuid
from datetime import date, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from server.crud import cycle as crud
from server.logic.cycle import MOOD_WINDOW_DAYS, Insights, Prediction, compute_insights, predict


async def get_prediction(db: AsyncSession, user_id: uuid.UUID, today: date) -> Prediction:
    flow_days = await crud.get_flow_days(db, user_id)
    return predict(flow_days, today)


async def get_insights(db: AsyncSession, user_id: uuid.UUID, today: date) -> Insights:
    flow_days = await crud.get_flow_days(db, user_id)
    mood_days = await crud.get_mood_days(db, user_id, today - timedelta(days=MOOD_WINDOW_DAYS))
    return compute_insights(flow_days, mood_days, today)
