---
description: "Current production and development Compose topology, images, persistence, CI deployment, environment propagation, and container startup behavior."
applyTo: "docker-compose*.yml, .env.example, .env.dev, backend/Dockerfile, frontend/Dockerfile*, deploy/github-actions-deploy.sh, .github/workflows/*.yml"
---

# Docker Runtime

## Empower course bundle

The production backend mounts `server-data/empower` at `/data/empower` in read-only mode.
Operators install `course.json` and the referenced files under directories `01` to `12`.
The bundle contains authored lesson data and media. Learner answers, account records and
publisher source archives stay outside the bundle. Deployment uses the existing runner-built
images and does not upload the bundle to GitHub or GHCR.

## Production topology

`docker-compose.yml` defines:

- `postgres`: PostgreSQL 16 with authenticated health check.
- `redis`: Redis 7 with password and authenticated health check.
- `backend`: published FreeLingo image; waits for PostgreSQL and Redis, applies existing Alembic
  revisions, then starts Uvicorn.
- `frontend`: published FreeLingo image; exposes port 3000 and talks to backend through private
  `BACKEND_URL`.
- `kokoro`: local TTS GPU image, required only when `TTS_PROVIDER=local`.
- `whisper`: local STT GPU image, required only when `STT_PROVIDER=local`.

Ollama is not a Compose service. The default configuration expects it on the host through
`host.docker.internal:11434`. The backend service declares the Linux host-gateway mapping.

`docker-compose.server.yml` is the private production-server stack. It requires the
`FREELINGO_IMAGE_TAG` environment variable and pulls commit-addressed backend and frontend images from
the repository owner's private GHCR namespace. It exposes them only on loopback ports `7446` and
`3000`, stores PostgreSQL and Redis in named volumes, and bind-mounts private avatar/audio/preview
directories below `server-data/`.

## Development topology

`docker-compose.dev.yml` defines PostgreSQL, Redis, a locally built backend with source mount and
Uvicorn reload, and a locally built frontend with source/message mounts and `npm run dev`.

It does not define Kokoro or Whisper. Development must therefore select external/cloud speech
providers or compose the missing local services separately. Its default local speech hostnames are not
services contained in that file.

`frontend/Dockerfile.dev` is used only by development Compose. Publishing workflows use the production
backend and frontend Dockerfiles.

## Images and publication

Backend images use Python 3.14 and pip 26.2.1 with `requirements.txt` plus `constraints.txt`.
Frontend production/development images use Node 24 LTS, explicitly install npm 11, and use the committed
lockfile through `npm ci`. Production uses Next.js standalone output.

Pushes to `develop` build and publish Linux `amd64` and `arm64` development images with `latest` and
short-SHA tags. The production multi-architecture image workflow is manual. The main CI/deploy
workflow additionally publishes Linux `amd64` production images under immutable full-commit tags for
the private server. All workflows publish under the current repository owner rather than an upstream
namespace.

## CI and private deployment

`.github/workflows/ci-deploy.yml` runs backend pytest and frontend lint, TypeScript, and Vitest for
pull requests targeting `main`, manual dispatches, and pushes to `main` that include at least one
non-documentation path. Pushes whose changes are limited to root or nested Markdown files and `specs/**` do not start the workflow,
build images, or deploy. The server checkout consequently remains at the last deployed runtime commit
until a later eligible push fast-forwards across the documentation commits. Pull requests run
validation only and never publish images or deploy. The production deploy job runs only for `main`
and requires both CI jobs to pass, then builds backend and frontend images in parallel on
GitHub-hosted runners. Deployment requires both image jobs to succeed and uses a concurrency group
that never cancels an in-progress workflow.

The deploy job pins the server host key and authenticates with a repository-specific private key held
only in GitHub Actions secrets. Its matching `authorized_keys` entry forces
`deploy/github-actions-deploy.sh` and disables interactive access and forwarding. The workflow passes
the requested commit and GitHub actor as a validated SSH original command, and sends the job's
short-lived `GITHUB_TOKEN` through stdin. The token is never a repository secret or command argument.

The forced SSH command is a root-owned wrapper at `/usr/local/libexec/freelingo-deploy` that
executes the versioned script in `/opt/freelingo/deploy/`. Personal SSH keys are unchanged.

The server script:

- holds an exclusive deployment lock;
- requires branch `main`, the expected private `origin`, and a clean working tree;
- fetches `origin/main` over HTTPS with the short-lived workflow token through a temporary
  askpass helper, without persisting a Git credential or disabling host verification;
- verifies that the requested commit belongs to `origin/main` and accepts only a fast-forward to
  that exact commit;
- authenticates to GHCR with an ephemeral Docker config, pulls both commit-addressed application
  images, deletes the temporary config on exit, and starts Compose with local builds disabled;
- leaves the ignored `.env` file and persistent data untouched;
- verifies the backend health endpoint and frontend HTTP response before reporting success.

## Persistence

The general production Compose file uses bind mounts below `DATA_PATH`. The private server stack uses
named volumes for PostgreSQL and Redis plus ignored `server-data/` bind mounts for application media.

- PostgreSQL: `${DATA_PATH}/postgres`.
- Redis: `${DATA_PATH}/redis`.
- Avatars: `${DATA_PATH}/avatars`.
- Generated audio: `${DATA_PATH}/audio`.
- TTS previews: `${DATA_PATH}/tts_previews`.

Private server equivalents are `postgres_data`, `redis_data`, and the
`server-data/{avatars,audio,tts_previews}` directories.

Avatar and media access remains controlled by backend endpoints; a host mount does not make files
public.

## Environment propagation

`.env.example` is the operator-facing deployment template. Compose explicitly forwards environment
values; a field present in backend `Settings` but absent from Compose is not configurable merely by
placing it in `.env`.

Operators must review database/data path, Redis password, JWT secret, CORS/cookie security,
registration, email, available languages, LLM/speech providers, quotas, Stripe/freemium, logging, and
analytics settings.

`BACKEND_URL` is the frontend's private backend-connectivity variable. The frontend also receives the
optional public Umami script and site identifiers.

The production and development Compose files currently inject an `AVAILABLE_TARGET_LANGUAGES`
fallback containing only `en-US` and `en-GB` when the variable is absent, while `Settings` and
`.env.example` default to the complete supported set. Operators should provide the explicit value from
`.env.example`; the injected Compose value takes precedence.

`ACCESS_TOKEN_EXPIRE_MINUTES`, `REFRESH_TOKEN_EXPIRE_DAYS`, `RATE_LIMIT_ENABLED`, and
`AUDIO_STORAGE_PATH` exist in backend Settings but are not forwarded by the current Compose contract.
Their in-code defaults therefore apply in containers.

## Startup and migrations

The backend startup command applies existing Alembic revisions before starting Uvicorn. This does not
create or review migration files. Migration generation/application outside normal startup belongs to
the remote deployment maintainer; migrations are not created locally.

## GPU and provider selection

Production Compose declares NVIDIA reservations for Kokoro and Whisper. CPU-only operation requires
an appropriate upstream CPU image and removal of the GPU reservation; exact upstream tags are not a
stable FreeLingo contract.

When TTS or STT uses OpenAI, the corresponding local speech service is unnecessary. LLM, TTS, STT,
recognition-language, and provider HTTP contracts belong to `services.instructions.md` and
`speech-services.instructions.md`.

## Host requirements

- Set `vm.overcommit_memory=1` for reliable Redis background persistence.
- Production voice conversation requires HTTPS and a reverse proxy that forwards `/ws/*` to backend.
- Keep provider API keys and `CHANGE_ME_*` secrets out of version control.
- Keep backend/frontend runtime and package-manager versions aligned with their PR/publish workflows
  when intentionally upgrading them.
- Keep the GitHub Actions SSH key restricted to the committed deployment script. Rotate the key by
  replacing both the repository secret and its single server `authorized_keys` entry.

## Related specifications

- `.env.example`: deployable value reference.
- `architecture.instructions.md`: runtime boundaries.
- `speech-services.instructions.md`: provider contracts.
- `subscriptions-freemium.instructions.md`: billing/access configuration.
- `testing.instructions.md`: CI and local validation workflows.

## Linger production profile

The server Compose file enables EMPOWER_ONLY for the backend. The legacy API groups and
general English vocabulary catalogs remain available to deployments without this flag.
The frontend reads ALLOW_REGISTRATION at runtime and defaults to closed registration in
server Compose. The backend enforces registration policy.

Keep the ten mascot videos in server-data/mascot, named 01-*.mp4 through 10-*.mp4.
Mount them read-only at /app/assets/MP4 for the frontend. The /mascot route reads
the authenticated progress summary and returns only the current level with private,
no-store caching. Keep videos, course bundles, backups and local browser extension
data outside the build context and Git.
