FROM node:22-bookworm-slim
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --no-frozen-lockfile
RUN pnpm --filter @clawtrade/signal-engine build
CMD ["pnpm", "--filter", "@clawtrade/signal-engine", "dev"]
