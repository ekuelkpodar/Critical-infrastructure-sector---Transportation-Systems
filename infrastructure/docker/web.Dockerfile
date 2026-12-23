FROM node:22-slim AS build
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY packages/ui/package.json packages/ui/package.json
COPY packages/types/package.json packages/types/package.json
COPY packages/visualizations/package.json packages/visualizations/package.json
RUN pnpm install --frozen-lockfile
COPY apps/web apps/web
COPY packages/ui packages/ui
COPY packages/types packages/types
COPY packages/visualizations packages/visualizations
# Pages render on request, so the build does not need the API.
RUN pnpm --filter @atlas/web build

FROM node:22-slim
ENV NODE_ENV=production
COPY --from=build /app /app
WORKDIR /app/apps/web
USER node
EXPOSE 3000
# Next.js is started directly: a package manager would try to verify or install packages at start-up, which needs a network.
CMD ["node", "node_modules/next/dist/bin/next", "start", "--port", "3000"]
