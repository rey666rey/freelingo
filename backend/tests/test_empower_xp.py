from datetime import datetime
from types import SimpleNamespace

from app.services.empower_xp import calculate, share


def test_rewards_by_course_and_unit():
    now = datetime(2026, 12, 14)
    for count in (8, 11, 12, 14):
        units = [str(n) for n in range(count)]
        rows = [SimpleNamespace(unit_id=u, lesson_id=i, exercise_id=i,
                                answered_at=now, completed_at=now, score=0)
                for i, u in enumerate(units)]
        result = calculate(units, rows)
        assert result.total == 12000
        assert all(v["stars"] == 1 for v in result.lessons.values())
        if count == 12:
            assert set(result.units.values()) == {1000}
            assert result.lessons[0]["bonus"] == 200


def test_rounding_and_partial_answers():
    assert sum(share(500, i, 153) for i in range(153)) == 500
    assert sum(share(300, i, 9) for i in range(9)) == 300
    now = datetime(2026, 12, 14)
    rows = [SimpleNamespace(unit_id="1", lesson_id=1, exercise_id=i,
                            answered_at=now, completed_at=now, score=int(i < 6))
            for i in range(10)]
    assert calculate(["1"], rows).lessons[1]["stars"] == 2
    rows[-1].answered_at = None
    partial = calculate(["1"], rows)
    assert partial.total == 5400
    assert partial.lessons[1]["bonus"] == 0
