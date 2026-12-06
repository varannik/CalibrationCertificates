# Build the Next.js 16.5 standalone server, then run it on Node.js 24 as a non-root user.
# Build context: the repository root (npm workspaces share one lock file). See /.dockerignore.
FROM public.ecr.aws/docker/library/node:24-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY infra/package.json infra/
COPY services/package.json services/
COPY ai/package.json ai/
COPY authz/package.json authz/
COPY web/package.json web/
RUN npm ci -w web --include-workspace-root=false
COPY web web
RUN npm run build -w web

FROM public.ecr.aws/docker/library/node:24-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app/web/.next/standalone ./
COPY --from=build --chown=node:node /app/web/.next/static ./web/.next/static
COPY --from=build --chown=node:node /app/web/public ./web/public
USER node
EXPOSE 3000
# Fargate sets HOSTNAME to the task's host name at run time, overriding the ENV above. Next.js would then listen only
# on that name, and the container health check on 127.0.0.1 would fail. Force all interfaces at start-up.
CMD ["/bin/sh", "-c", "HOSTNAME=0.0.0.0 exec node web/server.js"]
