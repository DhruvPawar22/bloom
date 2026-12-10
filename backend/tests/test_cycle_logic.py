from datetime import date, timedelta

from server.logic.cycle import (
    Period, detect_periods, cycle_lengths, average_cycle_length, average_period_length,
)

D = date(2026, 6, 1)


def d(n: int) -> date:
    return D + timedelta(days=n)


def heavy(*offsets):
    return [(d(o), "heavy") for o in offsets]


def test_empty_input():
    assert detect_periods([]) == []


def test_spotting_only_is_not_a_period():
    assert detect_periods([(d(0), "spotting"), (d(1), "spotting"), (d(2), "none")]) == []


def test_one_five_day_period():
    periods = detect_periods(heavy(0, 1, 2, 3, 4))
    assert periods == [Period(d(0), d(4))]
    assert periods[0].length == 5


def test_gap_of_two_days_merges():
    # days 0 and 2: difference 2 -> same period
    assert detect_periods(heavy(0, 2)) == [Period(d(0), d(2))]


def test_gap_of_three_days_splits_when_a_cycle_apart():
    # a gap of 3+ days starts a new period once the starts are at least MIN_CYCLE (15) days apart
    assert detect_periods(heavy(0, 28)) == [Period(d(0), d(0)), Period(d(28), d(28))]


def test_pause_inside_a_period_is_one_period():
    # flow, 3-day pause, flow again: the restart is under 15 days after the start, so it is the same period
    assert detect_periods(heavy(0, 1, 2, 6, 7)) == [Period(d(0), d(7))]


def test_pause_does_not_create_a_fake_cycle():
    # starts at 0, 28 with a pause in the first period (day 6-7) -> one 28-day cycle, not 7 and 21
    periods = detect_periods(heavy(0, 1, 2, 6, 7, 28, 29, 30))
    assert periods == [Period(d(0), d(7)), Period(d(28), d(30))]
    assert cycle_lengths(periods) == [28]


def test_chain_of_bursts_merges_into_one_period():
    # bursts every 5 days: each is under 15 days from the period's start only up to day 14
    assert detect_periods(heavy(0, 5, 10, 14)) == [Period(d(0), d(14))]
    # the burst on day 15 is exactly MIN_CYCLE after the start, so it is a new period
    assert detect_periods(heavy(0, 5, 10, 15)) == [Period(d(0), d(10)), Period(d(15), d(15))]


def test_normal_monthly_data_is_unchanged():
    flow = heavy(0, 1, 2, 3, 4, 28, 29, 30, 31, 56, 57, 58)
    assert detect_periods(flow) == [Period(d(0), d(4)), Period(d(28), d(31)), Period(d(56), d(58))]


def test_unsorted_and_duplicate_input():
    flow = [(d(2), "heavy"), (d(0), "light"), (d(1), "medium"), (d(1), "medium"), (d(0), "light")]
    assert detect_periods(flow) == [Period(d(0), d(2))]


def test_accepts_enum_like_values():
    class E:
        value = "heavy"
    assert detect_periods([(d(0), E())]) == [Period(d(0), d(0))]


def test_cycle_lengths_drop_outliers():
    periods = [Period(d(0), d(0)), Period(d(10), d(10)), Period(d(38), d(38)), Period(d(108), d(108))]
    # gaps 10 (too short), 28 (ok), 70 (too long)
    assert cycle_lengths(periods) == [28]


def test_average_uses_last_six_only():
    starts = [0, 40, 80, 120, 160, 200, 240, 280]  # first gaps are 40, rest 40...
    # make the first gap very different so it must be ignored by the window
    starts = [0, 55] + [55 + 28 * k for k in range(1, 8)]
    periods = [Period(d(s), d(s)) for s in starts]
    assert len(cycle_lengths(periods)) == 8
    assert average_cycle_length(periods) == 28  # last six are all 28, the 55 is out of the window


def test_average_none_when_no_cycles():
    assert average_cycle_length([Period(d(0), d(4))]) is None
    assert average_cycle_length([]) is None


def test_rounding_half_up():
    periods = [Period(d(0), d(0)), Period(d(28), d(28)), Period(d(57), d(57))]  # 28, 29 -> 28.5
    assert average_cycle_length(periods) == 29


def test_period_length_average():
    periods = [Period(d(0), d(4)), Period(d(28), d(31))]  # 5 and 4 -> 4.5 -> 5
    assert average_period_length(periods) == 5


def test_ongoing_period_excluded_from_period_length():
    periods = [Period(d(0), d(4)), Period(d(28), d(29))]
    today = d(29)
    assert average_period_length(periods, today=today) == 5  # only the finished one counts
    assert average_period_length(periods, today=d(40)) == 4  # (5 + 2) / 2 = 3.5 -> 4
    assert average_period_length([Period(d(28), d(29))], today=today) is None
