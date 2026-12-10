import uuid
from datetime import date

from sqlalchemy.ext.asyncio import AsyncSession

from server.crud import cycle as crud
from server.logic.cycle import Prediction, predict


async def get_prediction(db: AsyncSession, user_id: uuid.UUID, today: date) -> Prediction:
    flow_days = await crud.get_flow_days(db, user_id)
    return predict(flow_days, today)
