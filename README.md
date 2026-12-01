# FreeLingo — personal fork

![Version 1.10.0](https://img.shields.io/badge/version-1.10.0-blue)

This repository contains a personal, independently maintained derivative of
[FreeLingo](https://github.com/artcc/freelingo). It is used to experiment with the product,
adapt it for a private deployment, and develop features that may differ from the upstream project.

This repository is not the official FreeLingo project and is not affiliated with or endorsed by its
maintainers. The original project was created by
[Arturo Carretero Calvo](https://github.com/artcc).

## What it is

FreeLingo is a self-hosted language-learning application with personalized study plans, generated
lessons, reading and listening exercises, flashcards, and text or voice practice with the Lingu AI
tutor.

The application is a monorepo:

- `backend/` — FastAPI on Python 3.14
- `frontend/` — Next.js 16 App Router
- PostgreSQL 16 — persistent application data
- Redis 7 — caching, sessions, and transient state
- `specs/` — authoritative behavior and architecture specifications

The backend owns business logic and access control and proxies all LLM, TTS, and STT integrations.
The frontend does not contact AI providers directly.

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

The default production stack can then be started with Docker Compose:

```bash
docker compose up -d --build
```

The app is available on `http://localhost:3000` unless the deployment configuration or reverse proxy
uses a different address. Voice conversation requires HTTPS outside localhost and a reverse proxy
that forwards WebSocket requests under `/ws/` to the backend.

For development details, see [DEVELOPMENT.md](DEVELOPMENT.md). Current behavior and operating rules
are documented in [specs/](specs/). The planned interface modernization is tracked separately in
[UI_KIT_MIGRATION.md](UI_KIT_MIGRATION.md).

## Automatic production deployment

Pushes to `main` that contain non-documentation changes run the backend test suite plus frontend lint,
type checking, and unit tests in GitHub Actions. After both CI jobs pass, GitHub Actions builds Linux
`amd64` backend and frontend images, publishes them privately to GHCR under immutable full-commit
tags, and begins production deployment only after both image builds succeed. Documentation-only
changes to Markdown or `specs/` stay in GitHub and do not run tests, build images, or deploy.

The deploy job connects with a repository-specific SSH key and invokes only
`deploy/github-actions-deploy.sh`. The matching server key is restricted to that command, with shell,
PTY, agent forwarding, and port forwarding disabled. The script refuses dirty, unexpected, or
non-fast-forward server state, updates `/home/rey/freelingo` to the requested `main` commit, pulls its
prebuilt images, starts `docker-compose.server.yml` with local builds disabled, and checks both backend
and frontend health. GHCR access uses the workflow's short-lived `GITHUB_TOKEN`, delivered through SSH
stdin and kept only in a temporary Docker configuration for the duration of the pull.

The workflow requires repository secrets named `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, and
`DEPLOY_KNOWN_HOSTS`; no persistent registry token is required. Runtime credentials remain only in the
server's ignored `.env` file.

## Keeping the upstream connection

The intended remotes are:

```text
origin    private personal repository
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
