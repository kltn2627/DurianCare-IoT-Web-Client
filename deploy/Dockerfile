# DurianCare web client for the VPS (Caddy -> this container :3000). Built by deploy/vps-deploy.sh.
# NEXT_PUBLIC_* values and IOT_SERVICE_URL (used by next.config rewrites) are baked in at build time.
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:24-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
ARG IOT_SERVICE_URL=http://duriancare-iot-service:3001
ARG NEXT_PUBLIC_WEB_BASE_URL=https://duriancare.io.vn
ARG NEXT_PUBLIC_CHAT_SOCKET_URL=https://api.duriancare.io.vn
ARG NEXT_PUBLIC_DEFAULT_IOT_DEVICE_ID=esp32-01
ARG NEXT_PUBLIC_ENABLE_CULTIVATION_MOCK=false
ENV IOT_SERVICE_URL=$IOT_SERVICE_URL \
    NEXT_PUBLIC_WEB_BASE_URL=$NEXT_PUBLIC_WEB_BASE_URL \
    NEXT_PUBLIC_CHAT_SOCKET_URL=$NEXT_PUBLIC_CHAT_SOCKET_URL \
    NEXT_PUBLIC_DEFAULT_IOT_DEVICE_ID=$NEXT_PUBLIC_DEFAULT_IOT_DEVICE_ID \
    NEXT_PUBLIC_ENABLE_CULTIVATION_MOCK=$NEXT_PUBLIC_ENABLE_CULTIVATION_MOCK
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S web && adduser -S web -G web
COPY --from=build --chown=web:web /app/.next/standalone ./
COPY --from=build --chown=web:web /app/.next/static ./.next/static
COPY --from=build --chown=web:web /app/public ./public
USER web
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:3000/login >/dev/null || exit 1
CMD ["node", "server.js"]
