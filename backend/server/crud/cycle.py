import uuid
from datetime import date

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from server.models.daily_log import DailyLog, LogFlowEntry, LogMood


async def get_flow_days(db: AsyncSession, user_id: uuid.UUID) -> list[tuple[date, str]]:
    result = await db.execute(
        select(DailyLog.date, LogFlowEntry.intensity)
        .join(LogFlowEntry, LogFlowEntry.log_id == DailyLog.id)
        .where(DailyLog.user_id == user_id)
    )
    return [(d, intensity.value) for d, intensity in result.all()]


async def get_mood_days(db: AsyncSession, user_id: uuid.UUID, since: date) -> list[tuple[date, str]]:
    result = await db.execute(
        select(DailyLog.date, LogMood.mood)
        .join(LogMood, LogMood.log_id == DailyLog.id)
        .where(DailyLog.user_id == user_id, DailyLog.date >= since)
    )
    return [(d, mood.value) for d, mood in result.all()]
