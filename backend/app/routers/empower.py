"""Authenticated access to the owner-installed Empower A1 course bundle."""

import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import FileResponse
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.limiter import limiter
from app.models.lesson import Exercise, Lesson
from app.models.study_plan import StudyPlan
from app.models.user import User
from app.models.user_language import UserLanguage
from app.schemas.lessons import LessonContent, validate_lesson_activities
from app.services.user_language_service import ensure_user_language

router = APIRouter(prefix="/api/empower", tags=["study-plan"])

COURSE_ROOT = Path("/data/empower")
COURSE_FILE = COURSE_ROOT / "course.json"
COURSE_ID = "empower-a1"
MEDIA_PREFIX = "/api/empower/media/"
LOCAL_MEDIA_PREFIX = "/local-empower-unit-"
MEDIA_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".mp3": "audio/mpeg",
    ".mp4": "video/mp4",
    ".vtt": "text/vtt",
}
CurrentUser = Annotated[User, Depends(get_current_user)]
Database = Annotated[AsyncSession, Depends(get_db)]


def course_available() -> bool:
    return COURSE_FILE.is_file()


def vocabulary_audio_url(src: str | None) -> str | None:
    if src and src.startswith(LOCAL_MEDIA_PREFIX) and course_available():
        return MEDIA_PREFIX + src.removeprefix(LOCAL_MEDIA_PREFIX)
    return src


@lru_cache(maxsize=1)
def _load_course(_revision: int) -> dict[str, Any]:
    with COURSE_FILE.open(encoding="utf-8") as file:
        return json.load(file)


@router.get("/status")
@limiter.limit("30/minute")
async def course_status(request: Request, current_user: CurrentUser, db: Database) -> dict[str, bool]:
    available = course_available()
    if not available:
        return {"available": False, "active": False, "previous_plan": False}
    records = (await db.execute(
        select(StudyPlan, UserLanguage.is_active).join(UserLanguage).where(
            StudyPlan.user_id == current_user.id, StudyPlan.target_language == "en-GB",
        )
    )).all()
    active = any(
        language_active and plan.is_active and plan.generated_plan.get("course_id") == COURSE_ID
        for plan, language_active in records
    )
    previous_plan = any(plan.generated_plan.get("course_id") != COURSE_ID for plan, _ in records)
    return {"available": True, "active": active, "previous_plan": previous_plan}


async def _create_plan(
    db: AsyncSession, user_id: int, language_id: int, bundle: dict[str, Any],
) -> StudyPlan:
    roadmap = bundle["roadmap"]
    plan = StudyPlan(
        user_id=user_id, user_language_id=language_id, target_language="en-GB",
        cefr_level="A1", duration_weeks=roadmap["duration_weeks"], days_per_week=4,
        current_unit=roadmap["roadmap_units"][0]["id"], generated_plan=roadmap, is_active=True,
    )
    db.add(plan)
    await db.flush()
    records = [
        Lesson(
            study_plan_id=plan.id, cefr_level="A1", content={},
            **{field: item[field] for field in (
                "title", "lesson_type", "week_number", "day_number", "unit_id",
            )},
        )
        for item in bundle["lessons"]
    ]
    db.add_all(records)
    await db.flush()
    content_rows = [
        LessonContent(
            lesson_type=lesson.lesson_type, title=lesson.title, cefr_level="A1",
            unit_id=lesson.unit_id, explanation=item["explanation"], exercises=item["exercises"],
        ).model_dump()
        for lesson, item in zip(records, bundle["lessons"], strict=True)
    ]
    exercise_rows = [
        [
            Exercise(
                lesson_id=lesson.id, exercise_type=item["type"], question=item["question"],
                options=item["options"], correct_answer=item["correct"],
                explanation=item["explanation"],
            )
            for item in content["exercises"]
        ]
        for lesson, content in zip(records, content_rows, strict=True)
    ]
    db.add_all(row for rows in exercise_rows for row in rows)
    await db.flush()
    for lesson, item, content, rows in zip(
        records, bundle["lessons"], content_rows, exercise_rows, strict=True,
    ):
        ids = [row.id for row in rows]
        activities = [
            {**activity, "exercise_ids": [ids[index] for index in activity["exercise_ids"]]}
            for activity in item["activities"]
        ]
        lesson.content = {
            **content, "authored": True, "activities": validate_lesson_activities(activities, ids),
            **{
                name: {str(ids[int(index)]): value for index, value in item[name].items()}
                for name in ("exercise_categories", "exercise_images", "option_audio")
            },
        }
    return plan


@router.post("/enroll")
@limiter.limit("5/minute")
async def enroll(request: Request, current_user: CurrentUser, db: Database) -> dict[str, int]:
    if not course_available():
        raise HTTPException(404, "Empower A1 is unavailable")
    bundle = _load_course(COURSE_FILE.stat().st_mtime_ns)
    # Lock the user even if an en-GB language row does not exist yet.
    await db.execute(select(User.id).where(User.id == current_user.id).with_for_update())
    language = await ensure_user_language(db, current_user.id, "en-GB")
    plans = (await db.scalars(select(StudyPlan).where(
        StudyPlan.user_language_id == language.id,
    ).order_by(StudyPlan.created_at.desc()))).all()
    course = next((p for p in plans if p.generated_plan.get("course_id") == COURSE_ID), None)
    if course is None or not course.is_active:
        await db.execute(update(StudyPlan).where(
            StudyPlan.user_language_id == language.id, StudyPlan.is_active.is_(True),
        ).values(is_active=False))
        if course is None:
            course = await _create_plan(db, current_user.id, language.id, bundle)
        else:
            course.is_active = True
    if not language.is_active:
        await db.execute(update(UserLanguage).where(
            UserLanguage.user_id == current_user.id, UserLanguage.is_active.is_(True),
        ).values(is_active=False))
        language.is_active = True
    plan_id = course.id
    await db.commit()
    return {"plan_id": plan_id}


@router.post("/restore-plan")
@limiter.limit("5/minute")
async def restore_plan(request: Request, current_user: CurrentUser, db: Database) -> dict[str, int]:
    await db.execute(select(User.id).where(User.id == current_user.id).with_for_update())
    language = await db.scalar(select(UserLanguage).where(
        UserLanguage.user_id == current_user.id, UserLanguage.target_language == "en-GB",
    ).with_for_update())
    if language is None:
        raise HTTPException(404, "No previous en-GB plan")
    plans = (await db.scalars(select(StudyPlan).where(
        StudyPlan.user_language_id == language.id,
    ).order_by(StudyPlan.created_at.desc()).with_for_update())).all()
    active = next((p for p in plans if p.is_active), None)
    if active is not None and active.generated_plan.get("course_id") != COURSE_ID:
        return {"plan_id": active.id}
    previous = next((p for p in plans if p.generated_plan.get("course_id") != COURSE_ID), None)
    if active is None or previous is None:
        raise HTTPException(404, "No previous en-GB plan")
    active.is_active = False
    await db.flush()
    previous.is_active = True
    plan_id = previous.id
    await db.commit()
    return {"plan_id": plan_id}


@router.get("/media/{unit}/{asset:path}")
@limiter.limit("120/minute")
async def course_media(request: Request, unit: str, asset: str, current_user: CurrentUser) -> FileResponse:
    if not course_available() or not re.fullmatch(r"0[1-9]|1[0-2]", unit):
        raise HTTPException(404, "Media not found")
    folder = (COURSE_ROOT / unit).resolve()
    path = (folder / asset).resolve()
    content_type = MEDIA_TYPES.get(path.suffix)
    if not content_type or not path.is_relative_to(folder) or not path.is_file():
        raise HTTPException(404, "Media not found")
    return FileResponse(path, media_type=content_type, headers={"Cache-Control": "private, no-store"})
