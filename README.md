# FreeLingo — personal fork

![Version 1.11.0](https://img.shields.io/badge/version-1.11.0-blue)

This repository contains a personal, independently maintained derivative of
[FreeLingo](https://github.com/artcc/freelingo). It is used to experiment with the product,
adapt it for a private deployment, and develop features that may differ from the upstream project.

This repository is not the official FreeLingo project and is not affiliated with or endorsed by its
maintainers. The original project was created by
[Arturo Carretero Calvo](https://github.com/artcc).

## What it is

FreeLingo is a self-hosted language-learning application. This fork focuses on British English as
the default learning language and keeps study plans and progress separate for each language.
FreeLingo also supports generated lessons, reading and listening exercises, and text or voice
practice with the Lingu AI tutor. The fork has its own hosted installation.
[Open the fork's deployment](https://lang.reyrey.space)

- **My Plan** groups lessons by unit and shows their completion status. On installations with the
  optional Empower bundle, signed-in learners can start the 12-unit Empower A1 Starter course and
  switch back to their previous British English plan with their progress preserved.
- **Lesson review** shows Russian grammar rules with English examples where the course provides them.
  Learners can discuss a graded mistake with Lingu and ask follow-up questions inside the lesson.
- **Vocabulary** groups curriculum words by level, unit and topic. Sets offer flashcards and
  typed-answer practice. Entries with Russian glosses and pronunciation clips show them on the word
  cards.
- **My Dictionary** holds words saved to the active study plan. Add a word or phrase to look up its
  translation and an example. In a lesson, select a word or sentence for a Russian translation.
  An individual word can also be saved from the translation popover.

The application is a monorepo:

- `backend/` — FastAPI on Python 3.14
- `frontend/` — Next.js 16 App Router
- PostgreSQL 16 — persistent application data
- Redis 7 — caching, sessions, and transient state
- `specs/` — authoritative behavior and architecture specifications

The backend owns business logic and access control and proxies all LLM, TTS, and STT integrations.

## Start here when opening the project

- [AGENTS.md](AGENTS.md) has the repository rules and a map from product areas to the relevant code
  and specifications.
- [DEVELOPMENT.md](DEVELOPMENT.md) covers the macOS development environment and where the optional
  Empower files live.
- [Study plan and lessons](specs/study-plan.instructions.md) covers course enrollment, lesson formats
  and progress. [Learning resources](specs/learning-resources.instructions.md) covers Vocabulary
  and My Dictionary.
- [Docker runtime](specs/docker.instructions.md) covers deployment and the course bundle.
  [CHANGELOG.md](CHANGELOG.md) records released changes.

## Repository layout

```text
freelingo/
├── backend/                   FastAPI application and backend tests
├── frontend/                  Next.js application and frontend tests
├── messages/                  Interface translations
├── specs/                     Product and engineering specifications
├── deploy/                    Reverse-proxy configuration for the private deployment
├── UI_KIT_MIGRATION.md        Phased interface modernization plan
├── docker-compose.yml         General self-hosted stack
├── docker-compose.dev.yml     Development stack
└── docker-compose.server.yml  Private server stack
```

## Configuration

Copy the example environment file and supply your own credentials:

```bash
cp .env.example .env
```

At minimum, review the database and Redis credentials, `SECRET_KEY`, registration settings, and the
selected LLM, TTS, and STT providers. Never commit `.env`; it is intentionally ignored by Git.

For the fork's source-based development setup, follow [DEVELOPMENT.md](DEVELOPMENT.md).
The generic `docker-compose.yml` uses published upstream FreeLingo images and starts with:

```bash
docker compose up -d
```

The app is available on `http://localhost:3000` unless the deployment configuration or reverse proxy
uses a different address. Voice conversation requires HTTPS outside localhost and a reverse proxy
that forwards WebSocket requests under `/ws/` to the backend.

The planned interface modernization is tracked in [UI_KIT_MIGRATION.md](UI_KIT_MIGRATION.md).

## Automatic production deployment

Pushes to `main` that contain non-documentation changes run the backend test suite plus frontend lint,
type checking, and unit tests in GitHub Actions. After both CI jobs pass, GitHub Actions builds Linux
`amd64` backend and frontend images, publishes them privately to GHCR under immutable full-commit
tags, and begins production deployment only after both image builds succeed. Documentation-only
changes to Markdown or `specs/` stay in GitHub and do not run tests, build images, or deploy.

The deploy job connects with a repository-specific SSH key restricted to
`deploy/github-actions-deploy.sh`. The script advances the server checkout to the requested
`main` commit, pulls its prebuilt images, starts `docker-compose.server.yml` with local builds
disabled, and checks backend and frontend health. GHCR access uses the workflow's short-lived
`GITHUB_TOKEN`, delivered through SSH stdin and kept in a temporary Docker configuration.

The workflow requires repository secrets named `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, and
`DEPLOY_KNOWN_HOSTS`; no persistent registry token is required. Runtime credentials remain only in the
server's ignored `.env` file.

## Keeping the upstream connection

The intended remotes are:

```text
origin    https://github.com/rey666rey/freelingo.git
upstream  https://github.com/artcc/freelingo.git
```

Upstream changes can be reviewed and integrated deliberately rather than treating this repository as
an official GitHub fork.

## License and attribution

This derivative remains licensed under the
[GNU Affero General Public License v3.0](LICENSE), following the original project. Retain the license,
copyright notices, source history, and attribution when redistributing or operating a modified public
network service.

Original project: [artcc/freelingo](https://github.com/artcc/freelingo)  
Original author: [Arturo Carretero Calvo](https://github.com/artcc)
