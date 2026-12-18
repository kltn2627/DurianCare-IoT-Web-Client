# Web client on the VPS

Production web runs as the `duriancare-web` container on the backend VPS, next to the Gateway.
Caddy serves `duriancare.io.vn` and forwards to `duriancare-web:3000`.

## How a change goes live
1. Merge into `main`. GitHub Actions runs **Web CI** (lint, typecheck, tests, build).
2. On the VPS, `duriancare-web-deploy.timer` runs `deploy/vps-deploy.sh` every 2 minutes. When `main` has a new
   commit whose "Lint, typecheck, test and build" check succeeded, it builds `deploy/Dockerfile`, restarts the
   container and checks `/login`. If the check fails it rolls back to the previous image.

No secrets are involved: the repository is public and the VPS pulls from it.

## Commands (on the VPS)
- Status / last runs: `systemctl list-timers duriancare-web-deploy.timer; journalctl -u duriancare-web-deploy -n 50`
- Deploy now (even if CI is still running): `/opt/duriancare-web/deploy/vps-deploy.sh --force`
- Roll back: `docker images duriancare-web`, then `docker tag duriancare-web:<old-sha> duriancare-web:latest &&
  docker compose -p duriancare-web -f /opt/duriancare-web/deploy/docker-compose.vps.yml up -d --force-recreate web`

## Install (one time)
```sh
git clone https://github.com/kltn2627/DurianCare-IoT-Web-Client.git /opt/duriancare-web
cp /opt/duriancare-web/deploy/duriancare-web-deploy.{service,timer} /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now duriancare-web-deploy.timer
/opt/duriancare-web/deploy/vps-deploy.sh --force
```

Netlify deploys are off (team credits ran out); set the repository variable `NETLIFY_DEPLOY=true` to turn them on again.
