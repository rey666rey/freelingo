"""Reconstruct lifetime Empower rewards from saved answers, including archived levels."""
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.lesson import Exercise, Lesson
from app.models.study_plan import StudyPlan

COURSES = {f"empower-{level.lower()}": level for level in ("A1", "A2", "B1", "B2")}
COURSE_XP = 12_000


def share(pool: int, index: int, count: int) -> int:
    """Allocate the rounding remainder by syllabus order, independent of answer order."""
    return pool * (index + 1) // count - pool * index // count


@dataclass
class Rewards:
    daily: dict[date, int] = field(default_factory=lambda: defaultdict(int))
    lessons: dict[int, dict] = field(default_factory=dict)
    units: dict[str, int] = field(default_factory=dict)

    @property
    def total(self) -> int:
        return sum(self.daily.values())


def calculate(units: list[str], rows: list) -> Rewards:
    result = Rewards()
    grouped = defaultdict(dict)
    for row in rows:
        grouped[row.unit_id].setdefault(row.lesson_id, []).append(row)
    for i, unit in enumerate(units):
        groups = grouped[unit]
        if not groups:
            continue
        budget = share(COURSE_XP, i, len(units))
        questions = budget // 2
        lessons = budget * 3 // 10
        bonus = budget - questions - lessons
        count = sum(len(items) for items in groups.values())
        index = 0
        earned = 0
        finished = []
        for j, (lid, items) in enumerate(groups.items()):
            worth = {}
            answered = 0
            correct = 0
            for row in items:
                value = share(questions, index, count)
                index += 1
                worth[row.exercise_id] = value
                if row.answered_at is not None:
                    result.daily[row.answered_at.date()] += value
                    answered += value
                    correct += int((row.score or 0) >= .5)
            completed = items[0].completed_at
            reward = 0
            stars = 0
            if completed and all(item.answered_at for item in items):
                reward = share(lessons, j, len(groups))
                result.daily[completed.date()] += reward
                finished.append((completed, lid))
                stars = 1 + int(correct * 10 >= 6 * len(items)) + int(correct * 10 >= 9 * len(items))
            result.lessons[lid] = dict(values=worth, exercises=answered, lesson=reward,
                                       bonus=0, stars=stars)
            earned += answered + reward
        if len(finished) == len(groups):
            when, lid = max(finished)
            result.daily[when.date()] += bonus
            result.lessons[lid]["bonus"] = bonus
            earned += bonus
        result.units[unit] = earned
    return result


@dataclass
class Journey:
    plans: dict[int, Rewards] = field(default_factory=dict)
    levels: dict[str, int] = field(default_factory=dict)

    @property
    def total(self) -> int:
        return sum(self.levels.values())


async def journey(db: AsyncSession, user_id: int) -> Journey:
    path = Journey()
    plans = await db.execute(select(StudyPlan.id, StudyPlan.generated_plan).where(
        StudyPlan.user_id == user_id, StudyPlan.target_language == "en-GB"
    ))
    for pid, plan in plans:
        level = COURSES.get((plan or {}).get("course_id"))
        if not level:
            continue
        units = [u["id"] for u in plan["roadmap_units"]]
        rows = await db.execute(
            select(Lesson.unit_id, Lesson.id.label("lesson_id"), Lesson.completed_at,
                   Exercise.id.label("exercise_id"), Exercise.answered_at, Exercise.score)
            .join(Exercise, Exercise.lesson_id == Lesson.id)
            .where(Lesson.study_plan_id == pid).order_by(Lesson.id, Exercise.id)
        )
        rewards = calculate(units, rows.all())
        path.plans[pid] = rewards
        # A re-enrolment cannot duplicate a previously earned course.
        path.levels[level] = max(path.levels.get(level, 0), rewards.total)
    return path
