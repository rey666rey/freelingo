import json

import pytest
from sqlalchemy import select

from app.models.lesson import Exercise, Lesson
from app.models.study_plan import StudyPlan
from app.routers import empower
from app.services.user_language_service import ensure_user_language


@pytest.fixture
def course_bundle(monkeypatch, tmp_path):
    course = {
        "roadmap": {
            "course_id": "empower-a1", "title": "Empower A1 Starter",
            "duration_weeks": 12, "roadmap_units": [{"id": "a1-unit-1"}],
            "weekly_plan": [],
        },
        "lessons": [{
            "title": "Greetings", "lesson_type": "grammar", "unit_id": "a1-unit-1",
            "week_number": 1, "day_number": 1, "explanation": {"text": "Say hello."},
            "exercises": [{
                "type": "multiple_choice", "question": "Choose a greeting.",
                "correct": "Hello.", "options": ["Hello.", "Goodbye."],
            }],
            "activities": [{"kind": "reading", "label": "Greetings",
                            "paragraphs": ["Hello."], "exercise_ids": [0]}],
            "exercise_categories": {"0": "grammar"}, "exercise_images": {}, "option_audio": {},
        }],
    }
    bundle = tmp_path / "course.json"
    bundle.write_text(json.dumps(course), encoding="utf-8")
    (tmp_path / "01").mkdir()
    (tmp_path / "01" / "greeting.mp3").write_bytes(b"audio")
    (tmp_path / "01" / "clip.mp4").write_bytes(b"0123456789")
    (tmp_path / "01" / "other.mp4").write_bytes(b"other video")
    monkeypatch.setattr(empower, "COURSE_ROOT", tmp_path)
    monkeypatch.setattr(empower, "COURSE_FILE", bundle)


@pytest.mark.asyncio
async def test_enrollment_preserves_previous_plan_and_resumes_course(
    client, test_user, db_session, course_bundle,
):
    user, headers = test_user
    language = await ensure_user_language(db_session, user.id, "en-GB")
    previous = StudyPlan(
        user_id=user.id, user_language_id=language.id, target_language="en-GB",
        cefr_level="B1", generated_plan={}, progress_day=7, is_active=True,
    )
    db_session.add(previous)
    await db_session.commit()

    opened = await client.post("/api/empower/enroll", headers=headers)
    assert opened.status_code == 200
    course_id = opened.json()["plan_id"]
    lesson = await db_session.scalar(select(Lesson).where(Lesson.study_plan_id == course_id))
    row = await db_session.scalar(select(Exercise).where(Exercise.lesson_id == lesson.id))
    assert lesson.content["activities"][0]["exercise_ids"] == [row.id]
    assert lesson.content["exercise_categories"] == {str(row.id): "grammar"}
    await db_session.refresh(previous)
    assert not previous.is_active
    assert previous.progress_day == 7

    restored = await client.post("/api/empower/restore-plan", headers=headers)
    assert restored.json() == {"plan_id": previous.id}
    reopened = await client.post("/api/empower/enroll", headers=headers)
    assert reopened.json() == {"plan_id": course_id}


@pytest.mark.asyncio
async def test_course_media_requires_authentication(client, test_user, course_bundle):
    _, headers = test_user
    url = "/api/empower/media/01/greeting.mp3"
    assert (await client.get(url)).status_code == 401
    assert (await client.get(url, headers=headers)).content == b"audio"
    assert (await client.get("/api/empower/media/13/greeting.mp3", headers=headers)).status_code == 404


@pytest.mark.asyncio
async def test_video_playback_grant_supports_ranges_and_requires_a_live_session(
    client, test_user, course_bundle, mock_redis,
):
    user, headers = test_user
    url = "/api/empower/playback/01/clip.mp4"
    await mock_redis.setex("refresh:media-test", 600, str(user.id))
    client.cookies.set("refresh_token", "media-test")

    assert (await client.get(url)).status_code == 401
    assert (await client.post(url)).status_code == 401
    assert (
        await client.post("/api/empower/playback/01/greeting.mp3", headers=headers)
    ).status_code == 404

    grant = await client.post(url, headers=headers)
    assert grant.status_code == 204
    assert f"Path={url}" in grant.headers["set-cookie"]
    assert "HttpOnly" in grant.headers["set-cookie"]
    assert (await client.head(url)).headers["accept-ranges"] == "bytes"

    part = await client.get(url, headers={"Range": "bytes=3-5"})
    assert part.status_code == 206
    assert part.content == b"345"
    assert part.headers["content-range"] == "bytes 3-5/10"
    assert (await client.get(url, headers={"Range": "bytes=50-"})).status_code == 416
    ticket = grant.cookies[empower.PLAYBACK_COOKIE]
    different = await client.get(
        "/api/empower/playback/01/other.mp4",
        headers={"Cookie": f"refresh_token=media-test; {empower.PLAYBACK_COOKIE}={ticket}"},
    )
    assert different.status_code == 401

    await mock_redis.delete("refresh:media-test")
    assert (await client.get(url)).status_code == 401
    await mock_redis.setex("refresh:media-new", 600, str(user.id))
    client.cookies.set("refresh_token", "media-new")
    assert (await client.get(url, headers={"Range": "bytes=0-1"})).content == b"01"
    await mock_redis.delete(f"empower:video:{ticket}")
    assert (await client.get(url)).status_code == 401


@pytest.mark.asyncio
async def test_empower_progress_from_saved_answers(client, test_user, db_session, course_bundle):
    from datetime import UTC, datetime

    user, headers = test_user
    await ensure_user_language(db_session, user.id, "en-GB")
    await db_session.commit()
    enrolled = await client.post("/api/empower/enroll", headers=headers)
    plan_id = enrolled.json()["plan_id"]
    lesson = await db_session.scalar(select(Lesson).where(Lesson.study_plan_id == plan_id))
    row = await db_session.scalar(select(Exercise).where(Exercise.lesson_id == lesson.id))
    complete = f"/api/lessons/{lesson.id}/complete"
    denied = await client.post(complete, headers=headers)
    assert denied.status_code == 409
    row.answered_at = datetime.now(UTC).replace(tzinfo=None)
    row.score = 1.0
    await db_session.commit()
    finished = await client.post(complete, headers=headers)
    assert finished.status_code == 200
    assert finished.json()["content"]["rewards"]["total"] == 12_000
    summary = await client.get("/api/progress/summary", headers=headers)
    assert summary.json()["course_xp"] == {"A1": 12_000}
    assert summary.json()["lesson_stars"] == {str(lesson.id): 3}
