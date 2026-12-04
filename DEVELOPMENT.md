# Development

## Requirements

- [OrbStack](https://orbstack.dev/) or [Colima](https://github.com/abiosoft/colima) with Docker CLI.
- The Compose stack provides its own runtimes. For checks run directly on the workstation, use
  Python 3.14 and Node.js 24 LTS with npm 11. The repository workflows are in
  [testing.instructions.md](specs/testing.instructions.md) and `.opencode/skills/`.

## Setup (one time)

### 1. Store secrets in macOS Keychain

```bash
security add-generic-password -a openai    -s freelingo -w "sk-your-key"
security add-generic-password -a postgres  -s freelingo -w "devpass"
security add-generic-password -a redis     -s freelingo -w "devpass"
security add-generic-password -a secretkey -s freelingo -w "$(openssl rand -hex 32)"
```

### 2. Start the stack

```bash
./run-dev.sh
```

Open [http://localhost:3000](http://localhost:3000). The frontend proxies API requests to
`http://backend:8000` on the Compose network. Backend, PostgreSQL and Redis ports are internal to
that network in the default development setup. The stack mounts the frontend and backend source
for hot reload.

## How it works

- Frontend Dockerfiles use `node:24-alpine`, npm 11 and `npm ci` with the committed lockfile.
  Keep the Dockerfiles and frontend CI aligned on the runtime and installation policy.
- `run-dev.sh` reads secrets from Keychain, exports them as env vars, and runs `docker compose -f docker-compose.dev.yml --env-file .env.dev up -d`
- `.env.dev` holds non-sensitive config (LLM provider, TTS/STT mode, etc.). Secret values are left empty — the script provides them at runtime.
- `docker-compose.dev.yml` builds backend and frontend locally with development Dockerfiles and mounts source code as volumes. Backend uses `uvicorn --reload`, frontend uses `npm run dev`.
- `./data/` stores PostgreSQL and Redis data persistently across restarts.

## Empower course files

- If the workstation has an untracked `empower/` directory, start at
  `empower/digitized/authoring-guide.md`. Its working notes and publisher assets are local inputs.
  A fresh Git checkout contains the app, Vocabulary data and enrollment code.
- The optional production bundle lives under `server-data/empower/` in the server checkout.
  The backend mounts that directory read-only as `/data/empower` and reads `course.json`.
  The included media are served through authenticated routes. Keep course assets and exports
  outside Git and GHCR. See [Docker runtime](specs/docker.instructions.md) for the layout.

## Production deployment

- [The production workflow](.github/workflows/ci-deploy.yml) checks pull requests to `main`.
  A push to `main` with app changes runs checks again and builds commit-tagged Linux `amd64`
  images in GitHub Actions. Markdown- and `specs/`-only pushes skip that production run.
- The runner calls the restricted [deploy script](deploy/github-actions-deploy.sh), which updates
  the checkout at `/opt/freelingo`, pulls both images, starts Compose with `--no-build`, and checks
  the two services. Use the runner for releases. The maintainer's `ssh server` alias can be used
  for authorized operational checks and private course-bundle maintenance.
- The `develop` workflows publish `amd64` and `arm64` images. Production multi-architecture image
  publication uses the separate manual workflow.

## TTS / STT

Both are set to `openai` in `.env.dev`, reusing `OPENAI_API_KEY`. No Kokoro or Whisper containers needed.

## Stopping

```bash
docker compose -f docker-compose.dev.yml down
```
