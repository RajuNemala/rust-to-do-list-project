.PHONY: dev dev-backend dev-frontend build test clean docker

# ── Development ────────────────────────────────────────────
dev: dev-backend dev-frontend

dev-backend:
	cd backend && cargo run

dev-frontend:
	cd frontend && npm start

# ── Build ──────────────────────────────────────────────────
build: build-backend build-frontend

build-backend:
	cd backend && cargo build --release

build-frontend:
	cd frontend && npm run build

# ── Test ───────────────────────────────────────────────────
test: test-backend test-frontend

test-backend:
	cd backend && cargo test

test-frontend:
	cd frontend && npm test -- --watchAll=false

# ── Lint ───────────────────────────────────────────────────
lint: lint-backend

lint-backend:
	cd backend && cargo clippy -- -D warnings
	cd backend && cargo fmt --check

# ── Docker ─────────────────────────────────────────────────
docker:
	docker-compose up --build

docker-down:
	docker-compose down

# ── Clean ──────────────────────────────────────────────────
clean:
	cd backend && cargo clean
	rm -rf frontend/build frontend/node_modules
