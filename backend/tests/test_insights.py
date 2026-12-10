from datetime import date, timedelta

from server.logic.cycle import compute_insights

TODAY = date(2026, 12, 10)


def ago(n: int) -> date:
    return TODAY - timedelta(days=n)


def period(start: date, pattern=("heavy", "heavy", "medium", "light", "spotting")):
    return [(start + timedelta(days=i), p) for i, p in enumerate(pattern)]


def flow_with_cycles(*lengths: int, last_start_ago: int = 5):
    """Period starts spaced by `lengths`, the most recent starting `last_start_ago` days ago."""
    starts = [ago(last_start_ago)]
    for n in reversed(lengths):
        starts.insert(0, starts[0] - timedelta(days=n))
    flow = []
    for s in starts:
        flow += period(s)
    return flow


def test_no_data():
    r = compute_insights([], [], TODAY)
    assert r.has_data is False and r.cycles_tracked == 0
    assert r.average_cycle_length is None and r.average_period_length is None
    assert r.regularity == "unknown" and r.std_dev_days is None
    assert r.cycle_history == [] and r.top_moods == []
    assert "insights will show up" in r.insight


def test_one_period_is_not_enough_for_regularity():
    r = compute_insights(period(ago(10)), [], TODAY)
    assert r.has_data and r.cycles_tracked == 0
    assert r.regularity == "unknown"
    assert "couple of full cycles" in r.insight


def test_regular_cycles():
    r = compute_insights(flow_with_cycles(28, 28, 29, 27), [], TODAY)
    assert r.cycles_tracked == 4
    assert r.average_cycle_length == 28
    assert r.regularity == "regular"
    assert r.std_dev_days is not None and r.std_dev_days <= 2
    assert [n for _, n in r.cycle_history] == [28, 28, 29, 27]
    assert "steady" in r.insight


def test_regular_with_some_variation_mentions_the_spread():
    r = compute_insights(flow_with_cycles(26, 30, 26, 30), [], TODAY)  # std dev 2.0
    assert r.regularity == "regular" and "about 2 days" in r.insight


def test_very_consistent_cycles_never_say_zero_days():
    r = compute_insights(flow_with_cycles(28, 28, 28), [], TODAY)
    assert r.regularity == "regular" and r.std_dev_days == 0
    assert "0 days" not in r.insight and "very consistent" in r.insight


def test_somewhat_irregular_and_irregular():
    somewhat = compute_insights(flow_with_cycles(25, 31, 26, 32), [], TODAY)
    assert somewhat.regularity == "somewhat_irregular"
    irregular = compute_insights(flow_with_cycles(21, 40, 24, 45), [], TODAY)
    assert irregular.regularity == "irregular"
    assert "doctor" in irregular.insight


def test_history_is_last_six_oldest_first_with_start_dates():
    r = compute_insights(flow_with_cycles(28, 28, 28, 28, 28, 28, 28, 30), [], TODAY)
    assert len(r.cycle_history) == 6
    assert r.cycle_history[-1][1] == 30
    starts = [d for d, _ in r.cycle_history]
    assert starts == sorted(starts)


def test_outlier_cycles_are_left_out_of_history():
    r = compute_insights(flow_with_cycles(28, 90, 28), [], TODAY)
    assert [n for _, n in r.cycle_history] == [28, 28]


def test_future_flow_days_are_ignored():
    flow = flow_with_cycles(28, 28) + period(TODAY + timedelta(days=20))
    assert compute_insights(flow, [], TODAY).cycles_tracked == 2


def test_top_moods_counts_last_90_days_and_breaks_ties_alphabetically():
    moods = (
        [(ago(i), "happy") for i in range(5)]
        + [(ago(i), "calm") for i in range(3)]
        + [(ago(10), "tired"), (ago(11), "anxious")]
        + [(ago(200), "sad")] * 9  # too old
        + [(TODAY + timedelta(days=1), "sad")] * 9  # in the future
    )
    r = compute_insights([], moods, TODAY)
    assert r.top_moods == [("happy", 5), ("calm", 3), ("anxious", 1)]


def test_mood_window_boundary():
    on_edge = [(ago(90), "happy")]  # exactly 90 days ago is outside the window
    inside = [(ago(89), "calm")]
    assert compute_insights([], on_edge + inside, TODAY).top_moods == [("calm", 1)]
