"""Pure cycle maths: no database or FastAPI imports, so it is easy to test."""
import statistics
from dataclasses import dataclass, field
from datetime import date, timedelta

PERIOD_INTENSITIES = {"light", "medium", "heavy"}  # spotting does NOT count
MAX_GAP_DAYS = 2  # period days at most 2 days apart belong to the same period
MIN_CYCLE, MAX_CYCLE = 15, 60  # cycle lengths outside this are ignored as outliers
WINDOW = 6  # average over the most recent 6 valid values
DEFAULT_CYCLE, DEFAULT_PERIOD = 28, 5


@dataclass(frozen=True)
class Period:
    start: date
    end: date

    @property
    def length(self) -> int:
        return (self.end - self.start).days + 1


def _intensity_value(intensity) -> str:
    return getattr(intensity, "value", intensity)


def _round_half_up(x: float) -> int:
    return int(x + 0.5)


def detect_periods(flow_days: list[tuple[date, str]]) -> list[Period]:
    days = sorted({d for d, intensity in flow_days if _intensity_value(intensity) in PERIOD_INTENSITIES})
    periods: list[Period] = []
    for day in days:
        if periods and (day - periods[-1].end).days <= MAX_GAP_DAYS:
            periods[-1] = Period(periods[-1].start, day)
        else:
            periods.append(Period(day, day))
    # A "period" that starts less than MIN_CYCLE days after the previous one is a pause and restart of the
    # same period, not a new cycle. Merging it stops a fake short cycle from skewing the next real one.
    merged: list[Period] = []
    for p in periods:
        if merged and (p.start - merged[-1].start).days < MIN_CYCLE:
            merged[-1] = Period(merged[-1].start, p.end)
        else:
            merged.append(p)
    return merged


def cycle_lengths(periods: list[Period]) -> list[int]:
    lengths = [(b.start - a.start).days for a, b in zip(periods, periods[1:])]
    return [x for x in lengths if MIN_CYCLE <= x <= MAX_CYCLE]


def average_cycle_length(periods: list[Period]) -> int | None:
    lengths = cycle_lengths(periods)[-WINDOW:]
    if not lengths:
        return None
    return _round_half_up(sum(lengths) / len(lengths))


def average_period_length(periods: list[Period], today: date | None = None) -> int | None:
    usable = list(periods)
    # The latest period may still be going on, so its length isn't final yet.
    if today is not None and usable and usable[-1].end >= today - timedelta(days=1):
        usable = usable[:-1]
    usable = usable[-WINDOW:]
    if not usable:
        return None
    return _round_half_up(sum(p.length for p in usable) / len(usable))


@dataclass
class Prediction:
    has_data: bool
    today: date
    cycle_day: int | None
    current_phase: str | None  # "menstrual" | "follicular" | "ovulation" | "luteal"
    average_cycle_length: int
    average_period_length: int
    last_period_start: date | None
    next_period_start: date | None
    days_until_next_period: int | None  # 0 when due today or late
    is_late: bool
    days_late: int
    ovulation_date: date | None
    fertile_window_start: date | None
    fertile_window_end: date | None
    confidence: str  # "none" | "low" | "medium" | "high"
    cycles_tracked: int
    upcoming_periods: list[Period] = field(default_factory=list)  # next 3 predicted periods


def _confidence(lengths: list[int]) -> str:
    n = len(lengths)
    if n <= 1:
        level = 0
    elif n <= 3:
        level = 1
    else:
        level = 2
    if n >= 2 and statistics.pstdev(lengths) > 4:
        level = max(level - 1, 0)
    return ["low", "medium", "high"][level]


def predict(flow_days: list[tuple[date, str]], today: date) -> Prediction:
    usable = [(d, i) for d, i in flow_days if d <= today]
    periods = detect_periods(usable)
    L = average_cycle_length(periods) or DEFAULT_CYCLE
    P = average_period_length(periods, today) or DEFAULT_PERIOD

    if not periods:
        return Prediction(
            has_data=False, today=today, cycle_day=None, current_phase=None,
            average_cycle_length=L, average_period_length=P,
            last_period_start=None, next_period_start=None, days_until_next_period=None,
            is_late=False, days_late=0, ovulation_date=None,
            fertile_window_start=None, fertile_window_end=None,
            confidence="none", cycles_tracked=0, upcoming_periods=[],
        )

    last = periods[-1].start
    cycle_day = (today - last).days + 1

    next_start = last + timedelta(days=L)
    is_late = next_start < today
    if is_late:
        days_late = (today - next_start).days
        days_until = 0
    else:
        days_late = 0
        days_until = (next_start - today).days

    ov_day = max(L - 14, P + 1)  # a cycle-day number
    ovulation = last + timedelta(days=ov_day - 1)
    fertile_start = ovulation - timedelta(days=5)
    fertile_end = ovulation + timedelta(days=1)

    if today <= periods[-1].end or cycle_day <= P:
        phase = "menstrual"
    elif cycle_day < ov_day - 1:
        phase = "follicular"
    elif cycle_day <= ov_day + 1:
        phase = "ovulation"
    else:
        phase = "luteal"  # also when late

    lengths = cycle_lengths(periods)[-WINDOW:]
    confidence = _confidence(lengths)

    s0 = max(next_start, today) if is_late else next_start
    upcoming = []
    for k in range(3):
        start = s0 + timedelta(days=k * L)
        upcoming.append(Period(start, start + timedelta(days=P - 1)))

    return Prediction(
        has_data=True, today=today, cycle_day=cycle_day, current_phase=phase,
        average_cycle_length=L, average_period_length=P,
        last_period_start=last, next_period_start=next_start,
        days_until_next_period=days_until, is_late=is_late, days_late=days_late,
        ovulation_date=ovulation, fertile_window_start=fertile_start, fertile_window_end=fertile_end,
        confidence=confidence, cycles_tracked=len(lengths), upcoming_periods=upcoming,
    )


# ---------------------------------------------------------------------------
# Insights: statistics shown on the Insights page
# ---------------------------------------------------------------------------
MOOD_WINDOW_DAYS = 90
TOP_MOODS = 3
REGULAR_MAX_STD, SOMEWHAT_MAX_STD = 2.0, 4.0  # std dev of cycle length, in days


@dataclass
class Insights:
    has_data: bool
    cycles_tracked: int
    average_cycle_length: int | None
    average_period_length: int | None
    regularity: str  # "unknown" | "regular" | "somewhat_irregular" | "irregular"
    std_dev_days: float | None
    cycle_history: list[tuple[date, int]] = field(default_factory=list)  # (cycle start, length), oldest first
    top_moods: list[tuple[str, int]] = field(default_factory=list)  # (mood, times logged), most first
    insight: str = ""


def _regularity(lengths: list[int]) -> tuple[str, float | None]:
    if len(lengths) < 2:
        return "unknown", None
    std = statistics.pstdev(lengths)
    if std <= REGULAR_MAX_STD:
        label = "regular"
    elif std <= SOMEWHAT_MAX_STD:
        label = "somewhat_irregular"
    else:
        label = "irregular"
    return label, round(std, 1)


def _days(n: float) -> str:
    n = int(round(n))
    return f"{n} day" if n == 1 else f"{n} days"


def _insight_text(has_data: bool, tracked: int, regularity: str, std: float | None) -> str:
    if not has_data:
        return "Log your period for a few months and your insights will show up here."
    if regularity == "unknown":
        return "Keep logging. After a couple of full cycles we can show how regular yours are."
    if regularity == "regular":
        if std is not None and std < 1:
            return "Your cycle length is very consistent, so predicted dates should be steady."
        return f"Your cycle length varies by about {_days(std)}, so predicted dates should be fairly steady."
    if regularity == "somewhat_irregular":
        return f"Your cycle length varies by about {_days(std)}, so treat predicted dates as a rough guide."
    return (
        f"Your cycle length varies by about {_days(std)}, so predictions are rough. "
        "If that is new for you, it may be worth mentioning to a doctor."
    )


def compute_insights(
    flow_days: list[tuple[date, str]],
    moods: list[tuple[date, str]],
    today: date,
) -> Insights:
    usable = [(d, i) for d, i in flow_days if d <= today]
    periods = detect_periods(usable)
    lengths = cycle_lengths(periods)[-WINDOW:]
    regularity, std = _regularity(lengths)

    history = [
        (a.start, (b.start - a.start).days)
        for a, b in zip(periods, periods[1:])
        if MIN_CYCLE <= (b.start - a.start).days <= MAX_CYCLE
    ][-WINDOW:]

    since = today - timedelta(days=MOOD_WINDOW_DAYS)
    counts: dict[str, int] = {}
    for d, mood in moods:
        if since < d <= today:
            counts[mood] = counts.get(mood, 0) + 1
    top = sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:TOP_MOODS]

    has_data = bool(periods)
    return Insights(
        has_data=has_data,
        cycles_tracked=len(lengths),
        average_cycle_length=average_cycle_length(periods),
        average_period_length=average_period_length(periods, today),
        regularity=regularity,
        std_dev_days=std,
        cycle_history=history,
        top_moods=top,
        insight=_insight_text(has_data, len(lengths), regularity, std),
    )
