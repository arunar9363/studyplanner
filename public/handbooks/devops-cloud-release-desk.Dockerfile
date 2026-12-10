FROM node:22-bookworm-slim AS verify
WORKDIR /lab
COPY devops-cloud-release-desk.mjs devops-cloud-release-desk.test.mjs ./
RUN node --test devops-cloud-release-desk.test.mjs

FROM node:22-bookworm-slim
WORKDIR /app
ARG RELEASE_VERSION=local
ENV HOST=0.0.0.0 PORT=8080 RELEASE_VERSION=${RELEASE_VERSION}
COPY --from=verify --chown=node:node /lab/devops-cloud-release-desk.mjs ./
USER node
EXPOSE 8080
CMD ["node", "devops-cloud-release-desk.mjs"]
