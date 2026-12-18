#!/usr/bin/env bash
# Pull-based deploy of the web client on the VPS (run by duriancare-web-deploy.timer, or by hand).
# The public repo needs no credentials: the VPS polls main, and deploys a new commit only after its
# "Lint, typecheck, test and build" check succeeded on GitHub. Usage: vps-deploy.sh [--force]
set -euo pipefail
REPO_URL=https://github.com/kltn2627/DurianCare-IoT-Web-Client.git
SRC=/opt/duriancare-web
STATE=/var/lib/duriancare-web
CHECK_NAME="Lint, typecheck, test and build"
mkdir -p "$STATE"
exec 9>"$STATE/lock"; flock -n 9 || { echo "another deploy is running"; exit 0; }

[ -d "$SRC/.git" ] || git clone -q "$REPO_URL" "$SRC"
cd "$SRC"
git fetch -q origin main
SHA=$(git rev-parse origin/main)
DEPLOYED=$(cat "$STATE/deployed" 2>/dev/null || true)
if [ "${1:-}" != "--force" ]; then
  [ "$SHA" = "$DEPLOYED" ] && exit 0
  # A commit that failed CI or its health check is not retried every tick; the next commit (or --force) is.
  [ "$SHA" = "$(cat "$STATE/rejected" 2>/dev/null || true)" ] && exit 0
fi

if [ "${1:-}" != "--force" ]; then
  RESULT=$(curl -fsS "https://api.github.com/repos/kltn2627/DurianCare-IoT-Web-Client/commits/$SHA/check-runs?check_name=$(printf %s "$CHECK_NAME" | sed 's/ /%20/g;s/,/%2C/g')" \
    | python3 -c 'import sys,json; r=json.load(sys.stdin)["check_runs"]; print(r[0]["status"]+":"+str(r[0]["conclusion"]) if r else "none")')
  case "$RESULT" in
    completed:success) ;;
    completed:*) echo "CI failed for ${SHA:0:7}; not deploying"; echo "$SHA" > "$STATE/rejected"; exit 0 ;;
    *) echo "CI for ${SHA:0:7} is $RESULT; waiting"; exit 0 ;;
  esac
fi

echo "Deploying ${SHA:0:7}"
git checkout -q --detach "$SHA"
docker build -q -f deploy/Dockerfile -t "duriancare-web:${SHA:0:7}" . >/dev/null
PREVIOUS=$(docker inspect --format '{{.Config.Image}}' duriancare-web 2>/dev/null || true)
docker tag "duriancare-web:${SHA:0:7}" duriancare-web:latest
docker compose -p duriancare-web -f deploy/docker-compose.vps.yml up -d --force-recreate web

for _ in $(seq 1 30); do
  if docker exec duriancare-web wget -qO- http://127.0.0.1:3000/login >/dev/null 2>&1; then
    echo "$SHA" > "$STATE/deployed"
    # Keep the three newest web images (listed newest first) for rollback.
    docker images duriancare-web --format '{{.Tag}}' | grep -vx latest | tail -n +4 \
      | sed 's/^/duriancare-web:/' | xargs -r docker rmi >/dev/null 2>&1 || true
    docker image prune -f >/dev/null 2>&1 || true
    echo "Deployed ${SHA:0:7}"; exit 0
  fi
  sleep 2
done
echo "Health check failed for ${SHA:0:7}" >&2
if [ -n "$PREVIOUS" ] && [ "$PREVIOUS" != "duriancare-web:latest" ]; then
  docker tag "$PREVIOUS" duriancare-web:latest
fi
if [ -n "$DEPLOYED" ] && docker image inspect "duriancare-web:${DEPLOYED:0:7}" >/dev/null 2>&1; then
  echo "Rolling back to ${DEPLOYED:0:7}" >&2
  docker tag "duriancare-web:${DEPLOYED:0:7}" duriancare-web:latest
  docker compose -p duriancare-web -f deploy/docker-compose.vps.yml up -d --force-recreate web
fi
echo "$SHA" > "$STATE/rejected"
exit 1
