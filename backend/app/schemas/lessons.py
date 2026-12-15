from __future__ import annotations

import json
from collections import Counter
from datetime import datetime
from typing import Annotated, Literal, Self

from pydantic import (
    BaseModel,
    Field,
    SerializerFunctionWrapHandler,
    StringConstraints,
    TypeAdapter,
    field_serializer,
    field_validator,
    model_serializer,
    model_validator,
)


ActivityText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
ActivityPath = Annotated[
    str,
    StringConstraints(pattern=r"^/(?:[\w-]+/)*[\w.-]+\.(?:mp3|mp4|vtt|ogg|wav|webm)$"),
]


class LessonIllustration(BaseModel):
    src: Annotated[
        str, StringConstraints(pattern=r"^/(?:[\w-]+/)*[\w.-]+\.(?:jpe?g|png|webp)$")
    ]
    alt: ActivityText
    width: Annotated[int, Field(gt=0)]
    height: Annotated[int, Field(gt=0)]
    caption: ActivityText | None = None


class LessonActivitySource(BaseModel):
    label: ActivityText
    exercise_ids: list[Annotated[int, Field(gt=0)]] = Field(min_length=1)
    illustration: LessonIllustration | None = None


class LessonReadingActivity(LessonActivitySource):
    kind: Literal["reading"]
    paragraphs: list[ActivityText] = Field(min_length=1)


class LessonImageActivity(LessonActivitySource):
    kind: Literal["image"]
    illustration: LessonIllustration


class LessonActivityCaptions(BaseModel):
    src: ActivityPath
    language: ActivityText
    label: ActivityText


class LessonMediaActivity(LessonActivitySource):
    kind: Literal["audio", "video"]
    src: ActivityPath
    captions: LessonActivityCaptions | None = None


LessonActivity = Annotated[
    LessonReadingActivity | LessonImageActivity | LessonMediaActivity,
    Field(discriminator="kind"),
]
_lesson_activities = TypeAdapter(list[LessonActivity])


def validate_lesson_activities(activities: list[dict], exercise_ids: list[int]) -> list[dict]:
    """Validate authored materials against the lesson's ordered exercise rows."""
    parsed = _lesson_activities.validate_python(activities)
    positions = {exercise_id: index for index, exercise_id in enumerate(exercise_ids)}
    assigned: set[int] = set()
    for activity in parsed:
        indices = [positions.get(exercise_id, -1) for exercise_id in activity.exercise_ids]
        if (
            indices[0] < 0
            or indices != list(range(indices[0], indices[0] + len(indices)))
            or assigned.intersection(activity.exercise_ids)
        ):
            raise ValueError("Each lesson activity must reference its own consecutive exercises")
        assigned.update(activity.exercise_ids)
    return _lesson_activities.dump_python(parsed, mode="json", exclude_none=True)


def word_bank_solution(question: str, options: list | None, correct: str) -> list[str]:
    solution = json.loads(correct)
    blanks = question.count("___")
    if (
        not blanks
        or not isinstance(solution, list)
        or len(solution) != blanks
        or not all(isinstance(word, str) and word.strip() for word in solution)
        or not options
        or not all(isinstance(word, str) and word.strip() for word in options)
        or Counter(solution) - Counter(options)
    ):
        raise ValueError("Word bank needs one available word for each blank")
    return solution


def matches_word_completion(pattern: str, word: str) -> bool:
    return (
        "_" in pattern
        and any(letter.isalpha() for letter in pattern)
        and len(pattern) == len(word)
        and all(
            letter.isalpha() and (hint == "_" or hint.casefold() == letter.casefold())
            for hint, letter in zip(pattern, word, strict=True)
        )
    )


class ExerciseContent(BaseModel):
    type: str
    question: str
    options: list[str] | None = None
    correct: str
    explanation: str | None = None
    native_explanation: str | None = None
    native_hint: str | None = None

    @model_validator(mode="after")
    def validate_exercise_content(self) -> Self:
        if not self.question.strip():
            raise ValueError("exercises must include a question")
        if not self.correct.strip():
            raise ValueError("exercises must include a correct answer")
        if self.type == "word_bank":
            word_bank_solution(self.question, self.options, self.correct)
            return self
        if self.type == "word_completion":
            if self.options or not matches_word_completion(self.question, self.correct):
                raise ValueError("Word completion needs fixed letters and a matching solution")
            return self
        if self.type == "fill_blank" and "___" not in self.question:
            if self.explanation and "___" in self.explanation:
                self.question, self.explanation = self.explanation, self.question
            else:
                raise ValueError("fill_blank exercises must include ___ in the question")
        if self.type != "multiple_choice":
            return self
        options = [option for option in (self.options or []) if option.strip()]
        if len(options) < 2:
            raise ValueError("multiple_choice exercises must include at least two options")
        if self.correct not in options:
            raise ValueError("multiple_choice correct answer must match one option exactly")
        self.options = options
        return self


class LessonVocabularyItem(BaseModel):
    word: str
    definition: str
    example: str
    translation: str | None = None
    example_translation: str | None = None
    note: str | None = None
    reading: str | None = None


class LessonContent(BaseModel):
    lesson_type: str
    title: str
    cefr_level: str
    explanation: dict
    native_explanation: dict | None = None
    exercises: list[ExerciseContent]
    vocabulary: list[LessonVocabularyItem] | None = None
    grammar_refs: list[str] = []
    unit_id: str | None = None


class LessonResponse(BaseModel):
    id: int
    study_plan_id: int
    title: str
    lesson_type: str
    cefr_level: str
    week_number: int
    day_number: int
    content: dict
    is_completed: bool
    completed_at: datetime | None = None

    model_config = {"from_attributes": True}

    @field_serializer("completed_at")
    def serialize_completed_at(self, v: datetime | None, _info):
        return v.isoformat() if v else None


ExerciseCategory = Literal["grammar", "vocabulary", "reading", "listening", "writing"]


class ExerciseReviewRule(BaseModel):
    name: str
    text: str
    example: str


class ExerciseResponse(BaseModel):
    id: int
    lesson_id: int
    exercise_type: str
    category: ExerciseCategory | None = None
    question: str
    options: list | None = None
    correct_answer: str
    user_answer: str | None = None
    score: float | None = None
    feedback: str | None = None
    corrections: list[PersistedFreeWriteCorrection] | None = None
    explanation: str | None = None
    native_explanation: str | None = None
    native_hint: str | None = None
    review_rule: ExerciseReviewRule | None = None
    answered_at: datetime | None = None

    model_config = {"from_attributes": True}

    @field_serializer("answered_at")
    def serialize_answered_at(self, v: datetime | None, _info):
        return v.isoformat() if v else None


class LessonDetailResponse(BaseModel):
    lesson: LessonResponse
    exercises: list[ExerciseResponse]


class ExerciseAnswerRequest(BaseModel):
    answer: str
    retry: bool = False


class FreeWriteCorrection(BaseModel):
    original: str
    corrected: str
    explanation: str = ""
    severity: Literal["major", "minor", "style"] = "minor"


class PersistedFreeWriteCorrection(FreeWriteCorrection):
    remediated: bool = False
    remediation_answer: str | None = None
    remediation_feedback: str | None = None
    remediation_score_recovery: float = 0.0
    remediated_at: str | None = None

    @model_serializer(mode="wrap")
    def serialize_remediation(
        self, handler: SerializerFunctionWrapHandler
    ) -> dict[str, object]:
        data = handler(self)
        if not self.remediated:
            for field in (
                "remediated",
                "remediation_answer",
                "remediation_feedback",
                "remediation_score_recovery",
                "remediated_at",
            ):
                data.pop(field, None)
        return data


class ExerciseAnswerResponse(BaseModel):
    id: int
    score: float
    feedback: str
    correct_answer: str
    corrections: list[PersistedFreeWriteCorrection] | None = None


class RemediationRequest(BaseModel):
    correction_index: int = Field(ge=0)
    answer: str = Field(min_length=1, max_length=5000)

    @field_validator("answer")
    @classmethod
    def answer_must_not_be_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("answer must not be blank")
        return value


class RemediationEvaluation(BaseModel):
    is_correct: bool
    feedback: str
    suggested_answer: str | None = None


class RemediationResponse(RemediationEvaluation):
    correction_index: int
    previous_score: float
    new_score: float
    score_recovery: float
    xp_earned: int = 0


def _is_usable_correction(item: object) -> bool:
    if isinstance(item, FreeWriteCorrection):
        return bool(item.original.strip()) and bool(item.corrected.strip())
    if not isinstance(item, dict):
        return False
    original = item.get("original")
    corrected = item.get("corrected")
    return (
        isinstance(original, str)
        and bool(original.strip())
        and isinstance(corrected, str)
        and bool(corrected.strip())
    )


class FreeWriteEvaluation(BaseModel):
    # The evaluator describes the answer; lesson_generator computes the score
    # deterministically and overwrites this compatibility default.
    score: float = 1.0
    feedback: str
    corrections: list[FreeWriteCorrection]
    task_fulfilled: bool = True
    unmet_criteria: list[int] = Field(default_factory=list)

    @field_validator("corrections", mode="before")
    @classmethod
    def drop_unusable_corrections(cls, value: object) -> object:
        """Discard LLM correction objects without a nonblank original/corrected pair.

        The prompt is answered in plain JSON mode, so a malformed entry is only
        detected here; dropping it keeps the rest of the evaluation usable instead
        of failing the whole response and falling back to an unevaluated score.
        """
        if not isinstance(value, list):
            return value
        return [item for item in value if _is_usable_correction(item)]


class FillBlankEvaluation(BaseModel):
    is_correct: bool
    score: float
    feedback: str


class PronunciationEvaluation(BaseModel):
    score: float
    feedback: str
    is_correct: bool


class NativeExplanationResponse(BaseModel):
    text: str
    key_points: list[str]
    examples: list[dict]
    common_traps: list[dict] | None = None
    mini_glossary: list[dict] | None = None


class SelectionTranslationRequest(BaseModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=600)]
    context: str = Field(default="", max_length=800)


class SelectionTranslationResponse(BaseModel):
    translation: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class ExerciseDiscussionTurn(BaseModel):
    question: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    reply: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1800)]


class ExerciseDiscussionRequest(BaseModel):
    question: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    history: list[ExerciseDiscussionTurn] = Field(default_factory=list, max_length=4)


class ExerciseDiscussionResponse(BaseModel):
    reply: str


class NativeExerciseExplanationResponse(BaseModel):
    native_explanation: str


class NativeExerciseHintResponse(BaseModel):
    native_hint: str
