from __future__ import annotations

import asyncio
import logging
import os
import random
import re
from dataclasses import dataclass
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.listening import ListeningAttempt, ListeningExercise
from app.schemas.listening import ListeningGenerationResponse
from app.services.language_helpers import (
    get_comprehension_length_guidance,
    get_language_name,
)
from app.services.llm_adapter import LLMResponseError, llm_adapter
from app.services.progress_service import update_daily_progress
from app.services.prompts.common import get_language_prompt_overlay
from app.services.prompts.comprehension import build_listening_generation_prompt

logger = logging.getLogger(__name__)

XP_PER_CORRECT_ANSWER = 10

# Valid exercise types per CEFR level — exactly 5 per level, may repeat across levels
_TYPES_BY_LEVEL: dict[str, list[str]] = {
    "A1": ["monologue", "announcement", "voicemail", "dialogue", "story"],
    "A2": ["monologue", "announcement", "voicemail", "dialogue", "story"],
    "B1": ["announcement", "voicemail", "story", "dialogue", "podcast"],
    "B2": ["voicemail", "story", "podcast", "interview", "news"],
    "C1": ["story", "podcast", "interview", "news", "monologue"],
    "C2": ["story", "podcast", "interview", "news", "monologue"],
}

_WORD_COUNT_BY_LEVEL: dict[str, int] = {
    "A1": 80,
    "A2": 120,
    "B1": 180,
    "B2": 250,
    "C1": 350,
    "C2": 450,
}

_TYPE_DESCRIPTIONS: dict[str, str] = {
    "monologue": "a first-person narrative or personal account",
    "announcement": "a public announcement (e.g. at an airport, shop, or office)",
    "voicemail": "someone leaving a recorded voice message",
    "story": "a short narrative with characters and plot",
    "podcast": "an informal presentation or opinion piece by a single speaker",
    "dialogue": "a short informal conversation between two people",
    "interview": "a structured interview or Q&A between a host and a guest",
    "news": "a short news broadcast or report segment",
}

_DIALOGUE_TYPES = frozenset({"dialogue", "interview"})
_FEMALE_VOICES = ("eve", "ara", "nova", "coral", "shimmer", "sage", "af_heart")
_MALE_VOICES = ("leo", "rex", "sal", "onyx", "echo", "ash", "fable", "am_michael")
_SPEAKER_RE = re.compile(r"(?<!\S)(?P<speaker>[^\W\d_][\w'’.-]{0,30}):\s*", re.UNICODE)


@dataclass(frozen=True)
class DialogueTurn:
    speaker: str
    text: str


def parse_dialogue_turns(text: str) -> list[DialogueTurn]:
    """Extract labelled dialogue turns without including speaker names in spoken text."""
    matches = list(_SPEAKER_RE.finditer(text))
    if len(matches) < 2:
        return []

    turns: list[DialogueTurn] = []
    for index, match in enumerate(matches):
        end = matches[index + 1].start() if index + 1 < len(matches) else len(text)
        turn_text = text[match.end() : end].strip()
        if turn_text:
            turns.append(DialogueTurn(speaker=match.group("speaker"), text=turn_text))

    return turns if len({turn.speaker for turn in turns}) >= 2 else []


def _voice_gender(voice: str) -> str | None:
    if voice in _FEMALE_VOICES or voice.startswith(("af_", "bf_", "jf_", "zf_")):
        return "female"
    if voice in _MALE_VOICES or voice.startswith(("am_", "bm_", "jm_", "zm_")):
        return "male"
    return None


def _dialogue_voice_pair(tts_service: Any, requested_voice: str = "") -> tuple[str, str]:
    allowed = tuple(getattr(tts_service, "allowed_voices", None) or ())
    configured = str(getattr(tts_service, "voice", "") or "")
    if allowed:
        available = allowed
    elif _voice_gender(configured) is not None and "_" in configured:
        available = (configured, "af_heart", "am_michael")
    else:
        available = (*_FEMALE_VOICES, *_MALE_VOICES)

    female = next((voice for voice in _FEMALE_VOICES if voice in available), configured)
    male = next((voice for voice in _MALE_VOICES if voice in available), configured)
    preferred = requested_voice if requested_voice in available else configured
    preferred_gender = _voice_gender(preferred)
    if preferred_gender == "female":
        female = preferred
    elif preferred_gender == "male":
        male = preferred
    return female, male


async def synthesize_listening_audio(
    text: str,
    exercise_type: str,
    tts_service: Any,
    requested_voice: str = "",
) -> tuple[bytes, bool]:
    """Synthesize one narrator or a two-voice dialogue with labels removed."""
    turns = parse_dialogue_turns(text) if exercise_type in _DIALOGUE_TYPES else []
    if not turns:
        return await tts_service.synthesize(text, requested_voice or None), False

    female_voice, male_voice = _dialogue_voice_pair(tts_service, requested_voice)
    speakers: dict[str, str] = {}
    for turn in turns:
        if turn.speaker not in speakers:
            speakers[turn.speaker] = female_voice if len(speakers) % 2 == 0 else male_voice

    chunks = await asyncio.gather(
        *(tts_service.synthesize(turn.text, speakers[turn.speaker]) for turn in turns)
    )
    return b"".join(chunks), True


async def get_available_exercise(
    level: str,
    target_language: str,
    user_id: int,
    db: AsyncSession,
) -> ListeningExercise | None:
    """Return an uncompleted exercise for this user at the given level, or None."""
    completed_subq = (
        select(ListeningAttempt.exercise_id)
        .where(ListeningAttempt.user_id == user_id)
        .scalar_subquery()
    )
    result = await db.execute(
        select(ListeningExercise)
        .where(
            ListeningExercise.level == level,
            ListeningExercise.target_language == target_language,
            ListeningExercise.id.not_in(completed_subq),
        )
        .order_by(ListeningExercise.created_at.asc())
        .limit(1)
    )
    return result.scalar_one_or_none()


async def generate_and_save_exercise(
    level: str,
    target_language: str,
    db: AsyncSession,
    tts_service: Any,
    storage_path: str,
    voice: str = "",
) -> ListeningExercise:
    """
    Generate exercise text via LLM, synthesise audio via TTS, persist both.

    Raises ValueError on LLM JSON failure after 2 attempts.
    Raises any exception from tts_service.synthesize on TTS failure.
    """
    exercise_type = random.choice(_TYPES_BY_LEVEL.get(level, ["monologue", "story"]))
    word_count = _WORD_COUNT_BY_LEVEL.get(level, 200)

    prompt = build_listening_generation_prompt(
        level=level,
        target_language_name=get_language_name(target_language),
        exercise_type=exercise_type,
        exercise_type_desc=_TYPE_DESCRIPTIONS[exercise_type],
        word_count=word_count,
        length_guidance=get_comprehension_length_guidance(target_language, word_count),
        language_prompt_overlay=get_language_prompt_overlay(target_language),
    )
    messages = [{"role": "user", "content": prompt}]

    try:
        parsed = await llm_adapter.structured_output(messages, ListeningGenerationResponse)
    except LLMResponseError as exc:
        raise ValueError(f"LLM failed to produce valid listening exercise JSON: {exc}") from exc

    topic = parsed.topic
    text = parsed.text
    questions = [question.model_dump() for question in parsed.questions]

    # Dialogue/interview speakers alternate female and male voices. Speaker labels are
    # retained in the transcript but are never sent to TTS.
    audio_bytes, is_multivoice = await synthesize_listening_audio(
        text, exercise_type, tts_service, voice
    )

    # Prepare audio directory
    audio_dir = os.path.join(storage_path, "listening")
    os.makedirs(audio_dir, exist_ok=True)

    # Flush to DB first so exercise.id is assigned by PostgreSQL sequence
    exercise = ListeningExercise(
        level=level,
        target_language=target_language,
        exercise_type=exercise_type,
        topic=topic,
        text=text,
        audio_path="",  # set after ID is known
        questions=questions,
    )
    db.add(exercise)
    await db.flush()  # assigns exercise.id without committing the transaction

    # Write MP3 with the exercise ID as filename
    audio_path = os.path.join(audio_dir, f"{exercise.id}.mp3")
    with open(audio_path, "wb") as fh:
        fh.write(audio_bytes)
    if is_multivoice:
        marker_path = os.path.join(audio_dir, f"{exercise.id}.multivoice")
        with open(marker_path, "wb"):
            pass

    exercise.audio_path = audio_path
    await db.commit()
    await db.refresh(exercise)
    return exercise


def calculate_score(questions: list[dict[str, Any]], answers: dict[str, str]) -> tuple[int, int]:
    """Return (score 0–5, xp_earned). Pure function — no DB access."""
    score = sum(
        1 for q in questions if answers.get(str(q["index"]), "").upper() == q["correct"].upper()
    )
    return score, score * XP_PER_CORRECT_ANSWER


async def submit_attempt(
    exercise_id: int,
    user_id: int,
    answers: dict[str, str],
    db: AsyncSession,
    is_replay: bool = False,
    study_plan_id: int | None = None,
) -> tuple[ListeningAttempt, ListeningExercise]:
    """
    Score answers, persist attempt, increment play_count, award XP.
    Returns (attempt, exercise).
    Raises ValueError("exercise_not_found") if exercise_id is invalid.
    Raises ValueError("already_attempted") if user already submitted for this exercise
    and is_replay is False.
    When is_replay=True the duplicate guard is skipped and xp_earned is forced to 0
    (spec: replaying an exercise from history awards no additional XP).
    """
    exercise = await db.get(ListeningExercise, exercise_id)
    if exercise is None:
        raise ValueError("exercise_not_found")

    if not is_replay:
        # Guard against duplicate submissions on first attempt
        existing = await db.execute(
            select(ListeningAttempt).where(
                ListeningAttempt.user_id == user_id,
                ListeningAttempt.exercise_id == exercise_id,
            )
        )
        if existing.scalar_one_or_none() is not None:
            raise ValueError("already_attempted")

    score, xp_earned = calculate_score(exercise.questions, answers)
    if is_replay:
        xp_earned = 0  # replays never award XP

    attempt = ListeningAttempt(
        user_id=user_id,
        exercise_id=exercise_id,
        study_plan_id=study_plan_id,
        answers=answers,
        score=score,
        xp_earned=xp_earned,
    )
    db.add(attempt)

    exercise.play_count += 1

    await db.commit()
    await db.refresh(attempt)

    # Award XP via the shared progress service (creates today's row if missing)
    if xp_earned > 0:
        await update_daily_progress(db, user_id, xp=xp_earned, study_plan_id=study_plan_id)

    return attempt, exercise


async def get_user_history(
    user_id: int,
    db: AsyncSession,
    skip: int = 0,
    limit: int = 10,
    *,
    target_language: str | None = None,
) -> tuple[list[tuple[ListeningAttempt, ListeningExercise]], int]:
    """Return (rows, total) for paginated attempt history, newest first."""
    base_where = [ListeningAttempt.user_id == user_id]
    if target_language is not None:
        base_where.append(ListeningExercise.target_language == target_language)

    total_result = await db.execute(
        select(func.count(ListeningAttempt.id))
        .join(ListeningExercise, ListeningAttempt.exercise_id == ListeningExercise.id)
        .where(*base_where)
    )
    total: int = total_result.scalar_one()

    rows_result = await db.execute(
        select(ListeningAttempt, ListeningExercise)
        .join(ListeningExercise, ListeningAttempt.exercise_id == ListeningExercise.id)
        .where(*base_where)
        .order_by(ListeningAttempt.completed_at.desc())
        .offset(skip)
        .limit(limit)
    )
    return list(rows_result.all()), total
