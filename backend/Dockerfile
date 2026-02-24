# ── Backend (Rust) ──────────────────────────────────────────
FROM rust:1.82-alpine AS backend-build
RUN apk add --no-cache musl-dev
WORKDIR /app
COPY . .
RUN cargo build --release

FROM alpine:3.19 AS backend
RUN apk add --no-cache ca-certificates
WORKDIR /app
COPY --from=backend-build /app/target/release/todo_cli .
ENV PORT=3001
EXPOSE 3001
CMD ["./todo_cli"]
