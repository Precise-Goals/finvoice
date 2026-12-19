# Stage 1: Build Vite React 19 SPA
FROM oven/bun:1-alpine AS builder
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY index.html vite.config.js eslint.config.js ./
COPY public ./public
COPY src ./src

ARG VITE_GEMINI_API_KEY=""
ARG VITE_GEMINI_LIVE_MODEL="gemini-4-live"
ARG VITE_GEMINI_FLASH_MODEL="gemini-3.8-flash"
ENV VITE_GEMINI_API_KEY=$VITE_GEMINI_API_KEY \
    VITE_GEMINI_LIVE_MODEL=$VITE_GEMINI_LIVE_MODEL \
    VITE_GEMINI_FLASH_MODEL=$VITE_GEMINI_FLASH_MODEL

RUN bun run build

# Stage 2: Minimal Cloud Run Runtime (0.0.0.0:$PORT, zero runtime node_modules)
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=8080

COPY package.json ./
COPY --from=builder /app/dist ./dist
COPY src/services/forecastEngine.js ./src/services/forecastEngine.js
COPY server.mjs ./server.mjs

EXPOSE 8080
CMD ["node", "server.mjs"]
