---
description: "Current study-plan grid, language ownership, lazy lesson generation, day progression, skip/pending behavior, lesson lifecycle, progress, and frontend integration."
applyTo: "backend/app/{data/curriculum.py,models/{study_plan,lesson}.py,schemas/{study_plan,assessment,lessons}.py,routers/{study_plan,lessons,assessment}.py,services/{study_plan_generator,lesson_generator,progress_service}.py}, frontend/src/app/(app)/{dashboard,plan,lesson}/**, frontend/src/components/{plan,assessment}/**"
---

# Study Plan and Lessons

## Empower A1 Starter

When the operator installs the course bundle, signed-in learners can activate the 12-unit
British English A1 course from My Plan. Enrollment creates one user-owned course plan with
new lesson and exercise IDs. The previous en-GB plan is kept inactive and can be restored.
Reopening Empower reactivates the saved course plan and its lesson results. Plans for other
languages remain available.

Protected videos in lesson activities load when the learner selects Play. The native player
requests byte ranges for the selected MP4. Captions are loaded for that video once it is ready.

## Core model

Each target-language track can have one active `StudyPlan`. The owning `UserLanguage` and persisted
`StudyPlan.target_language` determine isolation; switching the active client language does not reassign
existing resources.

Assessment completion normally creates the plan. `POST /api/study-plan/generate` remains available as
an explicit plan-generation endpoint.

The plan stores a deterministic week/day grid in `generated_plan`; lesson content is generated lazily
and persisted when the current day is requested.

## Plan fields and constraints

Important persisted fields are:

- `user_id` and required `user_language_id` ownership.
- `cefr_level` and denormalized `target_language`.
- goals, `duration_weeks`, and `days_per_week`.
- `progress_day`, the zero-based count of completed/passed plan days.
- `generated_plan`, the complete scheduled grid.
- `is_active` and completion-test result fields.
- `current_unit`, initialized to the first curriculum unit.

The partial unique index on `user_language_id` where `is_active=true` enforces one active plan per
language track.

The UI offers duration presets 4, 8, 12, and 16 weeks and derives 5, 5, 4, and 3 days per week. Current
request schemas accept integers and do not enforce those closed sets.

`current_unit` is not advanced by current production flows and normally remains the first unit for the
life of a plan. The plan roadmap derives its active unit from the next incomplete `/today` lesson and
does not mark a unit as current when no actionable lesson is returned. Other consumers must not treat
the persisted field as reliable progress-derived state.

## Deterministic generation

`study_plan_generator.py` loads the selected language/level curriculum and traverses each unit's
declared `lesson_types`. It distributes one lesson slot per plan day and reserves the final slot for
the end-of-level test. It does not call an LLM.

Each slot contains week/day, type, localized title/objectives, estimated duration, unit ID, grammar
slugs, and vocabulary-set IDs. The generated grid is the source of scheduled future slots.

## `progress_day`

`progress_day=N` means N plan days have been completed or passed and the current absolute day index is
N. With `days_per_week`:

```text
week = (progress_day // days_per_week) + 1
day  = (progress_day % days_per_week) + 1
total_days = duration_weeks * days_per_week
```

The plan is exhausted when `progress_day >= total_days`.

## Lazy lesson generation

`GET /api/study-plan/today` is the central learning-loop endpoint:

1. Resolve the authenticated user's active-language plan or return 404.
2. Load existing lessons and index them by plan day.
3. Advance across consecutive current days that already contain generated lessons and whose lessons
   are all complete.
4. Persist `progress_day` if it advanced.
5. Count generated incomplete lessons from passed days as pending.
6. Return no current lessons when the plan is exhausted.
7. Locate the current scheduled slot and reuse a lesson with the same stable identity when present.
8. Otherwise generate lesson content through the LLM and persist the lesson and exercises.
9. On uniqueness race, roll back and load the row created by the competing request.
10. On other generation failure, log and exclude that slot from the response.

The response contains `plan_id`, `cefr_level`, `progress_day`, `total_days`, `pending_count`, and
`lessons`. Every returned lesson contains ID, schedule metadata, objectives, unit ID, and
`is_completed`.

A generation failure does not return a placeholder lesson with `id: null`. If every current slot fails,
`lessons` is empty and a later `/today` call can retry generation.

Auto-advance never crosses a day with no persisted lessons. An unvisited day must be generated and
completed or explicitly skipped.

## Skip and pending lessons

`POST /api/study-plan/skip-day` increments `progress_day` by one up to `total_days`. It does not create,
complete, or delete lessons.

`GET /api/study-plan/pending-lessons` returns generated, incomplete lessons whose absolute schedule day
is before `progress_day`. Ungenerated slots cannot be pending because no lesson row exists.

`GET /api/study-plan/lessons` returns lightweight metadata for every persisted lesson in the active
plan. It does not generate content, auto-advance, or mutate completion.

## Lesson persistence

A lesson row is unique by `(study_plan_id, week_number, day_number, title)`. Exercises belong to the
lesson and persist question, options, correct/user answer, score, feedback, explanation, optional
free-write corrections, and answer timestamp. Free-write correction JSON includes original and
corrected text, an explanation, and `major`, `minor`, or `style` severity. A successfully practised
major or minor correction additionally stores the new example, focused feedback, recovered score,
and completion time in that correction JSON. Older correction JSON without severity remains readable
as `minor`.

Generated lesson content stores richer structures including target-language explanation, optional
native explanation, exercise native explanation/hint, vocabulary support, grammar references, and unit
metadata. Explanation text is generated as short paragraphs. Listening lessons additionally store a
structured two-speaker `explanation.dialogue` whose turns contain speaker, female/male voice role, and
target-language text. Those turns are audio-source metadata, not learner-visible transcript content.

Existing lesson JSON with only the older core vocabulary/explanation fields remains readable. Runtime
response mapping must tolerate absent optional native-support, enriched-vocabulary, and dialogue
fields. The lesson frontend splits dense legacy target-language and native-language prose into short
paragraphs and extracts labelled inline dialogue when structured turns are absent.

Authored lessons may group consecutive exercises under a shared illustration with an `image` entry
in `lesson.content.activities`. The entry requires an illustration, a label and ordered exercise IDs.
The lesson displays the illustration once with all linked prompts and a group submission control.
An `anagram` prompt shows scrambled letters for a typed word or phrase. The server compares the
answer with the authored solution after collapsing whitespace and ignoring case. A spelling or
letter-order error remains incorrect. The normal post-answer explanation is available.

`word_completion` uses a single word template with fixed letters and one input per missing letter.
Typing advances to the next blank. Left and right arrows move between blanks, skipping fixed
letters. Backspace on an empty blank moves back and clears the previous blank. Pasted letters
fill successive blanks from the current position. An authored image group can show a
separate original illustration for each question through `lesson.content.exercise_images`.
The frontend sends the complete word and the server checks spelling against the stored answer,
ignoring case. The learner can play the answer audio after grading when a clip is available.

For authored Empower lessons, `lesson.content.exercise_categories` maps persisted exercise IDs
to `grammar`, `vocabulary`, `reading`, `listening`, or `writing`. Each exercise is assigned the
skill it measures. The interaction format, lesson type, and medium do not determine that skill.
The lesson screen shows the categories present and labels individual exercises or activity groups.
Existing answers and scores retain their exercise IDs when categories are added. Lesson detail
returns a null category for exercises without a stored assignment. Progress totals currently use
the existing scoring and aggregation rules.

Authored Empower grammar appears before the exercises as short Russian rules and distinct English
examples. Unit 1B includes definitions of full and contracted forms for existing course copies.
Selected exercises include a short authored review rule. Learners can discuss saved answers
scored below full credit with Lingu. The tutor uses the question, expected answer, saved response
and available lesson context. Follow-up questions stay in the lesson and leave scores, XP and
progress unchanged.

Selecting learned-language text in a lesson opens a Russian translation beside the selection.
This applies to words, phrases, and sentences in prompts, options, reading passages, transcripts,
and other marked lesson text, including selected text in answer fields. Selection does not choose
an answer or submit it. Word-bank tiles retain click placement and use a grip for dragging so
their text remains selectable. The backend uses the lesson owner's persisted study-plan language
and returns the translation without changing lesson or progress data. A single-word selection also offers
a compact action to save the word in My Dictionary for that lesson’s study plan.

## Lesson lifecycle

1. `/today` materializes the current slot as lesson and exercise rows.
2. `GET /api/lessons/{id}` verifies ownership and returns detail.
3. The frontend submits answers through `/api/lessons/exercises/{id}/answer`. Before completing the
   lesson, it may submit a new example for one major or minor writing correction through
   `/api/lessons/exercises/{id}/remediation`.
4. Optional native explanation/hint and invalid-exercise regeneration endpoints update generated JSON
   and, for regeneration, the existing exercise row.
5. `POST /api/lessons/{id}/complete` locks the lesson and atomically persists first completion,
   progress, XP, and competencies.
6. A later `/today` call advances the completed day.

`POST /api/lessons/{id}/start` exists but only verifies ownership and returns the lesson; the current
lesson page does not call it and no in-progress state is persisted.

Completion retries are idempotent. An already-completed row is returned before freemium quota checks
and does not change timestamps, progress, XP, competencies, or quota. Freemium usage is recorded
best-effort after the database transaction succeeds.

## Exercise evaluation

Multiple-choice answers are deterministic. Fill-blank can use normalized/LLM evaluation.
Free-write and pronunciation use LLM-backed evaluation with unavailable fallbacks defined by the
Lesson/API contracts. Free-write options are visible grading criteria and may only restate requirements
already present in the question; exercises without visible criteria receive no hidden defaults. The LLM
identifies unmet explicit requirements and classifies corrections, while the backend calculates the
score deterministically: overall task failure deducts 0.30, each unmet criterion deducts 0.20 up to
0.40, and the larger requirement deduction applies; major corrections deduct 0.20 each up to 0.40,
minor corrections deduct 0.05 each up to 0.15, and style corrections do not deduct. The score is
clamped to 0-1 and rounded to two decimals. Before scoring or persistence, the backend removes a
correction that only adds a terminal full stop at the end of the answer or a line-separated short
response. It retains missing punctuation needed to separate same-line sentences or convey grammatical
meaning. Usable corrections persist for reload and review.

Each major or minor free-write correction can be practised once successfully before lesson completion.
The learner supplies a genuinely new example, and the evaluator checks only the selected correction.
A successful example restores 0.10 for a major correction or 0.03 for a minor correction, capped at a
final exercise score of 0.98. It updates the persisted exercise score and skill estimate but does not
count another exercise or award XP. Failed examples are not persisted and can be retried. Style
suggestions are not practisable because they never deducted points. Completed-lesson review shows
persisted remediation results but cannot start new remediation.

Listening lessons expose their explanation only through audio playback: target-language turns,
native-language explanation, key points, and examples remain hidden so the learner cannot use them as
a transcript before or during the exercise. The audio player sends only utterance text to TTS, never
speaker labels, and alternates available female and male provider voices. A listening lesson without
recognizable dialogue still exposes single-voice playback for its explanation text. Evaluated
pronunciation targets use the same persisted 0.5 pass threshold as progress credit and display an
explicit green success or red failure state.

One unanswered technically invalid exercise can be regenerated in place. Regeneration must preserve
exercise type and synchronize the relational row with `lesson.content.exercises`.

## Progress and competencies

Lesson completion applies daily XP and skill progress to the lesson's owning plan. Unit competencies
use the mean answered-exercise score, or the established fallback when none is available, and update by
EMA. Detailed XP and mastery rules live in `learning-resources.instructions.md`.

## Frontend integration

Dashboard loads progress and `/today` in parallel. It chooses the first returned incomplete lesson as
the next action, exposes generated pending lessons, and offers skip when current lessons exist.

Current Dashboard code treats any non-success `/today` response as `hasPlan=false`, not only 404. This
can show Assessment after a server error and must not be interpreted as a backend absence guarantee.

My Plan combines scheduled slots from `generated_plan` with persisted `/lessons`, `/today`, and
`/pending-lessons` metadata. Current generated lessons can start, passed incomplete lessons can resume,
completed lessons open read-only review, and ungenerated future slots have no action. The roadmap CTA
belongs to the unit containing the next incomplete `/today` lesson. It says Start for an untouched unit
and Resume when that unit has competency progress, a completed lesson, or a pending lesson. The page
renders its usable roadmap from `/current`, curriculum, `/lessons`, and `/pending-lessons` without
waiting for the potentially generative `/today` request; `/today` then refreshes the active lesson and
unit in the background.

The lesson page disables answer/regeneration/completion controls for completed lessons. After first
completion it refreshes `/today`, can show day-complete state, refreshes freemium status, and may trigger
the review prompt when the next returned lesson belongs to another unit or the plan is exhausted.
First-time exercise results show the awarded 5 XP for a passing answer or 1 XP for an attempt. The
completion screen shows the 20 XP lesson award and links to Progress; review mode does not present a
new XP award.

## Related specifications

- `multi-language.instructions.md`: active language and plan isolation.
- `learning-resources.instructions.md`: competencies, assessment, and level test.
- `database-models.instructions.md`: exact persisted fields and constraints.
- `api-endpoints.instructions.md`: endpoint contracts and errors.
- `prompts.instructions.md`: lesson generation/evaluation prompt composition.
