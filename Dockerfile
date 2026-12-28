# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183

# ── Stage 1: Build ────────────────────────────────────────────────────────────
# Builds the Rust wasm crate and the Vite frontend, producing a static dist/.
FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS node
FROM rust:1.100.0-alpine3.23@sha256:9577a4edf61be25721f5fa4006ad463b83ea52c0a17c6e6b673c72c794aee738 AS builder

# Install build dependencies.
RUN apk add --no-cache curl ca-certificates pkgconf

COPY --from=node /usr/local/ /usr/local/

ARG WASM_PACK_VERSION=0.15.2

RUN npm install --global npm@12.2.3 \
    && test "$(node --version)" = "v26.15.1" \
    && test "$(npm --version)" = "12.2.3" \
    && rustup target add wasm32-unknown-unknown \
    && rustc --version | grep -q "^rustc 1.100.0 "

ARG TARGETARCH
RUN case "${TARGETARCH}" in \
      amd64) wasm_pack_arch=x86_64; wasm_pack_sha256=2de6f571dc0dcaa5e141930310b2ac63be16d93712f74897c110399a16203adf ;; \
      arm64) wasm_pack_arch=aarch64; wasm_pack_sha256=67add01f837e0f1596606dd03aa7ff923dbc66abc2504ae2b480c31d6702307a ;; \
      *) echo "Unsupported build architecture: ${TARGETARCH}" >&2; exit 1 ;; \
    esac \
    && curl --fail --location --silent --show-error \
      "https://github.com/wasm-bindgen/wasm-pack/releases/download/v${WASM_PACK_VERSION}/wasm-pack-v${WASM_PACK_VERSION}-${wasm_pack_arch}-unknown-linux-musl.tar.gz" \
      --output /tmp/wasm-pack.tar.gz \
    && echo "${wasm_pack_sha256}  /tmp/wasm-pack.tar.gz" | sha256sum -c \
    && mkdir -p /tmp/wasm-pack \
    && tar -xzf /tmp/wasm-pack.tar.gz --strip-components=1 -C /tmp/wasm-pack \
    && install -m 0755 /tmp/wasm-pack/wasm-pack /usr/local/bin/wasm-pack \
    && test "$(wasm-pack --version)" = "wasm-pack ${WASM_PACK_VERSION}" \
    && rm -rf /tmp/wasm-pack /tmp/wasm-pack.tar.gz

WORKDIR /workspace

# ── Copy and build the Rust crate ─────────────────────────────────────────────
COPY crate/ crate/
RUN wasm-pack build crate/ --target web --out-dir ../app/src/wasm-pkg --release

# ── Copy and build the frontend ───────────────────────────────────────────────
# Copy only the source files needed to build — excludes dist/, node_modules/,
# and src/wasm-pkg/ which are either generated in this stage or in the Rust
# stage above.
COPY app/package.json app/package-lock.json app/
COPY app/index.html app/vite.config.ts app/tsconfig.json app/eslint.config.js app/.prettierrc.json app/
COPY app/src/ app/src/
COPY app/public/ app/public/
RUN cd app && npm ci && npm run build

# ── Stage 2: Serve ────────────────────────────────────────────────────────────
# Serves the static build output with nginx.
FROM nginx:1.31.11-alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8 AS server

# Remove default nginx content
RUN rm -rf /usr/share/nginx/html/*

# Copy the Vite build output
COPY --from=builder /workspace/app/dist/ /usr/share/nginx/html/

# nginx config: serve SPA with clean 404 fallback to index.html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
