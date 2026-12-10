import uuid
from datetime import date

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from server.models.daily_log import DailyLog, LogFlowEntry


async def get_flow_days(db: AsyncSession, user_id: uuid.UUID) -> list[tuple[date, str]]:
    result = await db.execute(
        select(DailyLog.date, LogFlowEntry.intensity)
        .join(LogFlowEntry, LogFlowEntry.log_id == DailyLog.id)
        .where(DailyLog.user_id == user_id)
    )
    return [(d, intensity.value) for d, intensity in result.all()]
