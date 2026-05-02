FROM node:22-bookworm-slim
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --no-frozen-lockfile
RUN pnpm --filter @clawtrade/dashboard-web build
CMD ["pnpm", "--filter", "@clawtrade/dashboard-web", "dev"]
