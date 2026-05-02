FROM node:22-bookworm-slim
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --no-frozen-lockfile
RUN pnpm --filter @clawtrade/execution-router build
CMD ["pnpm", "--filter", "@clawtrade/execution-router", "dev"]
