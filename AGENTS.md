# AGENTS.md — FreeLingo

**Current version: 1.11.0**

## Project

- Monorepo: `backend/` (Python 3.14, FastAPI) and `frontend/` (Next.js 16 App Router), with PostgreSQL 16 and Redis 7.
- The backend owns business logic and proxies every external service; the frontend must not call LLM, TTS, or STT providers directly.
- The AI tutor persona is Lingu.
- Specifications describe current behavior. Release history belongs only in `CHANGELOG.md`.

## Starting a new session

- Read `README.md` for the fork's product scope and `DEVELOPMENT.md` for the local and production workflows. Check the current branch and working tree before changing files. A workstation may contain local changes and course assets outside Git.
- My Plan and lesson rendering live under `frontend/src/app/(app)/plan/` and `frontend/src/app/(app)/lesson/`. Start with `specs/study-plan.instructions.md`. The catalog enrollment API lives in `backend/app/routers/empower.py`. Empower A1 is opt-in from My Plan. Enrollment preserves the previous en-GB plan and its progress. Each learner owns their copy of the course plan.
- After-answer discussion lives in `frontend/src/components/lesson/ExerciseAnswerReview.tsx` and `backend/app/routers/lessons.py`. Use the persisted exercise and owning plan for context. Discussion must preserve answers, scores and progress.
- Curriculum Vocabulary lives under `backend/app/data/`, with British English sets under `backend/app/data/en_GB/`. The frontend entry points are `/vocabulary` and `/dictionary`. Vocabulary practice results are stored in the browser. My Dictionary entries belong to the learner's active plan. Saving a word from a lesson uses that lesson's persisted plan. See `specs/learning-resources.instructions.md`.
- For session changes, start with `specs/platform.instructions.md`. `frontend/src/lib/api.ts` coordinates refresh requests. The backend sets the HttpOnly refresh cookie and the frontend keeps the access token in memory.
- Local Empower source files and working notes may be present under the untracked `empower/` directory. When available, read `empower/digitized/authoring-guide.md` before editing the course. Keep publisher material, private course exports and learner data out of Git and container images. The production bundle is mounted separately, as described in `specs/docker.instructions.md`.

## Authoring Empower lessons

- Open grammar-focused units with a clear Russian explanation and short English examples. Include Writing with a model or visible criteria where needed. Keep Speaking and video-viewing or answer-checking prompts out of the authored exercises.
- Preserve the source images, labels and context needed to solve each exercise. Before skipping a preparatory step, check what the later tasks depend on. Include the missing clue without giving away the answer, or skip the dependent task if it cannot stand on its own.
- Match the category to the skill each exercise assesses. Naming objects is Vocabulary, choosing an inflection is Grammar, extracting information from a recording is Listening, and composing an answer is Writing.
- Check instructions, options, spelling masks, answer keys and media references against the source. Keep a themed Vocabulary list that covers the words and phrases taught or required by the unit, with Russian glosses and pronunciation where available.

## Non-negotiable invariants

- Users can learn multiple languages simultaneously. Each language has isolated plans, progress, flashcards, conversations, competencies, and learning attempts.
- Profile, settings, subscription, quotas, conversation limits, and LLM memories are global per user. `memories.study_plan_id` records provenance only.
- The canonical default target language is `en-GB`. `en-US` is supported but is never a fallback default.
- Resource-owned operations derive language and progress ownership from their persisted study plan, not mutable client state.
- Resource-owned STT requires a user-owned study plan and always sends an explicit recognition language.
- Access authorization is enforced by the backend. Frontend flags and route guards are presentation/navigation aids only.
- The backend auth design, refresh-token rotation, and storage rules in `specs/platform.instructions.md` must not be weakened.
- TTS and STT are required platform services; provider contracts live in `specs/speech-services.instructions.md`.

## Visual conventions

- Use the approved Obra-inspired neutral visual system, `fl-*` semantic tokens, existing theme behavior, and monochrome controls. Preserve functional status colors. Do not introduce dot grids or hero gradients.
- Treat button hover/active backgrounds and foregrounds as a contrast-safe pair in both themes.
- Use Geist Sans (`font-sans`) for interface and Latin learned-language text, and Geist Mono (`font-code`) for branding, versions, and technical text.
- Render learned-language content through `TargetLanguageText`; retain the established CJK fonts, spacing, and readable text sizing.
- Follow existing components and interaction patterns before creating new presentation abstractions.

## Documentation workflow

Any code change affecting behavior, models, endpoints, configuration, or dependencies requires the affected specifications and project documentation to stay synchronized.

1. Identify and list affected docs before closing the task.
2. State exactly which spec or Markdown files need changes and obtain explicit user approval before editing them.
3. Keep specs focused on current structure, behavior, invariants, and operating rules. Do not add release narratives or validation logs.
4. Record user-visible changes in `CHANGELOG.md`.
5. Follow `specs/version.md` when a version bump is warranted.
6. Do not use Markdown tables in long-form project docs or specs; use concise lists.

Common documentation targets:

- Endpoint or rate-limit changes: `api-endpoints.instructions.md`, `rate-limiting.instructions.md`.
- Model or migration changes: `database-models.instructions.md`, `architecture-backend.instructions.md`.
- Service, provider, or environment changes: `services.instructions.md`, `architecture-backend.instructions.md`, `docker.instructions.md`, and possibly `README.md`.
- Auth or cross-system flow changes: `platform.instructions.md`, `architecture.instructions.md`.
- Frontend structure changes: `architecture-frontend.instructions.md` and the affected domain spec.
- Study plan, lesson, or progress changes: `study-plan.instructions.md`, `learning-resources.instructions.md`, `api-endpoints.instructions.md`.
- New major domain: add a domain-oriented spec, then update `README.md`, this file, and `CHANGELOG.md` as applicable.

## Authoritative specifications

Use the narrowest relevant spec first:

- Architecture: `architecture.instructions.md`, `architecture-backend.instructions.md`, `architecture-frontend.instructions.md`.
- Platform and languages: `platform.instructions.md`, `target-language.instructions.md`, `multi-language.instructions.md`, `add-target-language.instructions.md`.
- Learning: `study-plan.instructions.md`, `learning-resources.instructions.md`, `listening.instructions.md`, `reading.instructions.md`.
- Speech and AI: `speech-services.instructions.md`, `voice-conversation.instructions.md`, `memories.instructions.md`, `prompts.instructions.md`, `llm-error-handling.instructions.md`.
- Access and community: `subscriptions-freemium.instructions.md`, `feedback.instructions.md`, `reviews.instructions.md`, `whats-new.instructions.md`.
- Contracts and operations: `database-models.instructions.md`, `services.instructions.md`, `api-endpoints.instructions.md`, `rate-limiting.instructions.md`, `docker.instructions.md`.
- Project maintenance: `testing.instructions.md`, `readme.instructions.md`, `changelog.instructions.md`, `version.md`.
- Future work: `family-plan.instructions.md` is not implemented.

## Development environment

- Docker is available on the current local workstation through the ignored `.vscode/local.ps1` setup. Local runtime checks are supported; keep local environment secrets and overrides untracked.
- Local validation includes backend tests/static checks, frontend lint/typecheck/unit tests, and browser review. Production deployment checks belong to the maintainer.
- Use the `run-tests` skill for requested targeted validation and the `pre-push` skill for final full validation.
- Ask before running tests, builds, linters, typechecks, formatters, or other validation. Do not launch full suites automatically.
- If a test fails, stop, report the failure, and ask before changing code or tests.
- Backend CI and images use Python 3.14 and pip 26.2.1. Keep `requirements.txt`, `constraints.txt`, Docker, CI, and cache inputs aligned.
- Frontend CI and Dockerfiles use Node 24 LTS and explicitly install npm 11. Generate `package-lock.json` with npm 11 and keep `@types/node` on major 24.
- Pushes to `main` run backend/frontend CI, build commit-addressed Linux `amd64` images in GHCR, and
  deploy the private server only after both checks and image builds pass. The server pulls images; it
  does not build production application images.
- The production deploy key is restricted to `deploy/github-actions-deploy.sh`; do not broaden it to an
  interactive shell or store deployment secrets in tracked files. GHCR authentication uses the
  workflow's short-lived `GITHUB_TOKEN` over SSH stdin and an ephemeral server-side Docker config.
- `develop` publishes Linux `amd64` and `arm64` images automatically. Production multi-architecture
  image publication is an explicit manual workflow using the same backend/frontend Dockerfile paths.

## Code conventions

- Prefer the smallest maintainable change and preserve existing architecture and naming.
- Python uses Ruff rules `E, W, F, I, UP, B, S, ANN`; `ANN101` is ignored, tests exclude `S` and `ANN`, and Black line length is 100.
- TypeScript uses no semicolons, single quotes, two-space indentation, ES5 trailing commas, ESLint, and Prettier with the Tailwind plugin.
- The canonical formatter is `./scripts/format.sh` from repository root.
- Do not add or update dependencies without explicit approval.
- Do not create migrations locally; migration generation and application run on the remote deployment environment.
