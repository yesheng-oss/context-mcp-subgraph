FROM ghcr.io/astral-sh/uv:0.12.3 AS uv
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv git ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY --from=uv /uv /uvx /usr/local/bin/
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=optional --ignore-scripts
COPY . .
RUN uv sync --frozen --no-dev --extra treesitter --python python3 \
    && mkdir -p /data /workspace && chown node:node /data /workspace
ENV CONTEXT_MCP_DIR=/data UV_NO_SYNC=1 UV_PROJECT_ENVIRONMENT=/app/.venv PYTHONUTF8=1
USER node
EXPOSE 3100
HEALTHCHECK --interval=20s --timeout=3s --start-period=15s CMD node -e "fetch('http://127.0.0.1:3100/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/http.js", "--host", "0.0.0.0", "--port", "3100"]
