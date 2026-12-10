from datetime import date
from typing import Optional

from pydantic import BaseModel


class PeriodOut(BaseModel):
    start: date
    end: date

    model_config = {"from_attributes": True}


class PredictionOut(BaseModel):
    has_data: bool
    today: date
    cycle_day: Optional[int] = None
    current_phase: Optional[str] = None
    average_cycle_length: int
    average_period_length: int
    last_period_start: Optional[date] = None
    next_period_start: Optional[date] = None
    days_until_next_period: Optional[int] = None
    is_late: bool
    days_late: int
    ovulation_date: Optional[date] = None
    fertile_window_start: Optional[date] = None
    fertile_window_end: Optional[date] = None
    confidence: str
    cycles_tracked: int
    upcoming_periods: list[PeriodOut]

    model_config = {"from_attributes": True}


class CycleHistoryItem(BaseModel):
    start_date: date
    length: int


class MoodCount(BaseModel):
    mood: str
    count: int


class InsightsOut(BaseModel):
    has_data: bool
    cycles_tracked: int
    average_cycle_length: Optional[int] = None
    average_period_length: Optional[int] = None
    regularity: str  # unknown | regular | somewhat_irregular | irregular
    std_dev_days: Optional[float] = None
    cycle_history: list[CycleHistoryItem]
    top_moods: list[MoodCount]
    insight: str
