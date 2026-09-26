#!/usr/bin/env bash
set -euo pipefail

readonly project_dir=/home/rey/freelingo
readonly compose_file=docker-compose.server.yml
readonly expected_origin=git@github.com:rey666rey/freelingo.git
readonly lock_file=/home/rey/.cache/freelingo-deploy.lock
readonly registry=ghcr.io

read -r action target_commit github_actor extra <<<"${SSH_ORIGINAL_COMMAND:-}"

if [[ "$action" != "deploy" || ! "$target_commit" =~ ^[0-9a-f]{40}$ || -n "$extra" ]]; then
    echo "Invalid deployment command" >&2
    exit 1
fi

if [[ ! "$github_actor" =~ ^[A-Za-z0-9][A-Za-z0-9_\[\]-]{0,63}$ ]]; then
    echo "Invalid GitHub actor" >&2
    exit 1
fi

if ! IFS= read -r ghcr_token || [[ -z "$ghcr_token" ]]; then
    echo "Missing short-lived GHCR token" >&2
    exit 1
fi

mkdir -p "$(dirname "$lock_file")"
exec 9>"$lock_file"

if ! flock -n 9; then
    echo "Another FreeLingo deployment is already running" >&2
    exit 1
fi

cd "$project_dir"

if [[ "$(git branch --show-current)" != "main" ]]; then
    echo "Refusing to deploy outside the main branch" >&2
    exit 1
fi

if [[ "$(git remote get-url origin)" != "$expected_origin" ]]; then
    echo "Refusing to deploy from an unexpected origin" >&2
    exit 1
fi

if [[ -n "$(git status --porcelain)" ]]; then
    echo "Refusing to deploy over server-side working-tree changes" >&2
    git status --short >&2
    exit 1
fi

echo "Fetching origin/main"
git fetch --no-tags --prune origin main

readonly current_commit="$(git rev-parse HEAD)"

if ! git cat-file -e "$target_commit^{commit}"; then
    echo "Requested deployment commit is unavailable" >&2
    exit 1
fi

if ! git merge-base --is-ancestor "$target_commit" origin/main; then
    echo "Requested deployment commit is not on origin/main" >&2
    exit 1
fi

if ! git merge-base --is-ancestor "$current_commit" "$target_commit"; then
    echo "Refusing a non-fast-forward deployment" >&2
    exit 1
fi

git merge --ff-only "$target_commit"

readonly auth_dir="$(mktemp -d /home/rey/.cache/freelingo-ghcr.XXXXXX)"

cleanup() {
    rm -rf -- "$auth_dir"
}

trap cleanup EXIT
export DOCKER_CONFIG="$auth_dir"
export FREELINGO_IMAGE_TAG="$target_commit"

printf '%s\n' "$ghcr_token" | docker login "$registry" --username "$github_actor" --password-stdin >/dev/null
unset ghcr_token

echo "Pulling prebuilt FreeLingo images for $target_commit"
docker compose -f "$compose_file" pull backend frontend

echo "Starting FreeLingo at $target_commit"
docker compose -f "$compose_file" up -d --no-build --remove-orphans

wait_for_url() {
    local name="$1"
    local url="$2"

    for _ in $(seq 1 30); do
        if curl --fail --silent --show-error --max-time 5 "$url" >/dev/null; then
            echo "$name is healthy"
            return 0
        fi
        sleep 2
    done

    echo "$name did not become healthy: $url" >&2
    return 1
}

wait_for_url "Backend" "http://127.0.0.1:7446/health"
wait_for_url "Frontend" "http://127.0.0.1:3000/"

docker compose -f "$compose_file" ps
echo "Deployed $target_commit"
