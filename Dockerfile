# Zam web client, served by nginx. See SELF_HOSTING.md.
#
#   docker build -t zam .                       # build the app from source
#   docker build --target prebuilt -t zam .     # package an existing build/
#
# Runtime settings come from a mounted config.json or ZAM_* variables.

FROM node:22-bookworm-slim AS build
WORKDIR /app
# The desktop shell is not part of the web build. The Telegram sticker proxy
# and Discord link refresh service of the official deployment need its private
# key, so a self-hosted build starts with both off (config.json can point at
# your own).
ENV ELECTRON_SKIP_BINARY_DOWNLOAD=1 \
    NODE_OPTIONS=--max-old-space-size=4096 \
    VITE_TG_PROXY_URL=off \
    VITE_DISCORD_REFRESH_URL=off
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.27-alpine AS base
USER root
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/40-zam-config.sh /docker-entrypoint.d/40-zam-config.sh
RUN sed -i 's/\r$//' /docker-entrypoint.d/40-zam-config.sh /etc/nginx/conf.d/default.conf \
    && chmod 0755 /docker-entrypoint.d/40-zam-config.sh \
    && rm -rf /usr/share/nginx/html/* \
    && chown nginx /usr/share/nginx/html
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1

# Package an existing build/ (CI builds it with the same settings as above).
FROM base AS prebuilt
COPY --chown=root:root build/ /usr/share/nginx/html/

# Default: build from source.
FROM base AS source
COPY --from=build --chown=root:root /app/build/ /usr/share/nginx/html/
