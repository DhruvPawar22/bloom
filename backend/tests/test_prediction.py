from datetime import date, timedelta

from server.logic.cycle import predict

TODAY = date(2026, 12, 10)


def ago(n: int) -> date:
    return TODAY - timedelta(days=n)


def period(start: date, pattern=("heavy", "heavy", "medium", "light", "spotting")):
    return [(start + timedelta(days=i), p) for i, p in enumerate(pattern)]


def seeder_flow():
    flow = []
    for n in (110, 82, 53, 25):
        flow += period(ago(n))
    return flow


def test_no_data():
    p = predict([], TODAY)
    assert p.has_data is False
    assert p.confidence == "none" and p.cycles_tracked == 0
    assert p.next_period_start is None and p.upcoming_periods == []
    assert (p.average_cycle_length, p.average_period_length) == (28, 5)


def test_one_period_only_is_low_confidence_with_defaults():
    p = predict(period(ago(10)), TODAY)
    assert p.has_data and p.confidence == "low" and p.cycles_tracked == 0
    assert p.average_cycle_length == 28
    assert p.next_period_start == ago(10) + timedelta(days=28)
    assert p.days_until_next_period == 18


def test_seeder_scenario():
    p = predict(seeder_flow(), TODAY)
    assert p.average_cycle_length == 28
    assert p.average_period_length == 4
    assert p.cycle_day == 26
    assert p.current_phase == "luteal"
    assert p.days_until_next_period == 3
    assert p.confidence == "medium"
    assert p.cycles_tracked == 3
    assert p.is_late is False
    assert p.next_period_start == TODAY + timedelta(days=3)
    assert [u.start for u in p.upcoming_periods] == [TODAY + timedelta(days=3 + 28 * k) for k in range(3)]
    assert p.upcoming_periods[0].end == p.upcoming_periods[0].start + timedelta(days=3)


def test_menstrual_phase_on_day_two():
    p = predict(period(ago(1), ("heavy",)), TODAY)
    assert p.cycle_day == 2 and p.current_phase == "menstrual"


def test_ovulation_phase_around_day_14():
    flow = period(ago(28 + 13)) + period(ago(13))  # L = 28, today = cycle day 14
    p = predict(flow, TODAY)
    assert p.average_cycle_length == 28
    assert p.cycle_day == 14
    assert p.current_phase == "ovulation"
    assert p.ovulation_date == ago(13) + timedelta(days=13)
    assert p.fertile_window_start == p.ovulation_date - timedelta(days=5)
    assert p.fertile_window_end == p.ovulation_date + timedelta(days=1)


def test_follicular_phase():
    flow = period(ago(28 + 7)) + period(ago(7))  # cycle day 8
    assert predict(flow, TODAY).current_phase == "follicular"


def test_late_period():
    flow = period(ago(28 + 35)) + period(ago(35))  # L = 28, last start 35 days ago -> due 7 days ago
    p = predict(flow, TODAY)
    assert p.is_late is True and p.days_late == 7
    assert p.days_until_next_period == 0
    assert p.current_phase == "luteal"
    assert p.upcoming_periods[0].start == TODAY


def test_irregular_cycles_lower_confidence():
    # cycle lengths 21, 45, 22, 44 (stdev > 4) -> would be "high" with 4 cycles, drops to "medium"
    starts = [0]
    for gap in (21, 45, 22, 44):
        starts.append(starts[-1] + gap)
    base = TODAY - timedelta(days=starts[-1] + 5)
    flow = []
    for s in starts:
        flow += period(base + timedelta(days=s))
    p = predict(flow, TODAY)
    assert p.cycles_tracked == 4
    assert p.confidence == "medium"


def test_four_regular_cycles_is_high_confidence():
    flow = []
    for k in range(5):
        flow += period(ago(5 + 28 * (4 - k)))
    assert predict(flow, TODAY).confidence == "high"


def test_future_dated_logs_are_ignored():
    flow = period(ago(10)) + period(TODAY + timedelta(days=5))
    p = predict(flow, TODAY)
    assert p.last_period_start == ago(10)
    assert p.cycles_tracked == 0
