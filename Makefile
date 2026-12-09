.PHONY: bootstrap assets dev build test test-harness test-unit test-backend test-e2e visual-qa perf docker-up docker-down ci release

bootstrap:
	python3 engineering/scripts/discover_capabilities.py
	python3 engineering/orchestrator/orchestrator.py init
	npm install

assets:
	python3 assets/blender/generate_textures.py
	@if command -v blender >/dev/null 2>&1; then \
		blender --background --python assets/blender/generate_blender_assets.py; \
	elif [ -x "$$HOME/Applications/blender-5.3.0-linux-x64/blender" ]; then \
		"$$HOME/Applications/blender-5.3.0-linux-x64/blender" --background --python assets/blender/generate_blender_assets.py; \
	else \
		echo "Blender binary not found; using committed GLB models under assets/models/."; \
	fi

dev:
	docker compose up -d postgres
	@echo "Start backend in terminal 1: mvn -B -s apps/backend/.mvn/settings.xml -f apps/backend/pom.xml spring-boot:run"
	@echo "Start web in terminal 2:     npm run dev"

build:
	npm run typecheck
	npm run build
	mvn -B -s apps/backend/.mvn/settings.xml -f apps/backend/pom.xml -DskipTests package

test-harness:
	python3 -m unittest discover -s engineering/tests -v

test-unit:
	npm run test:unit

test-backend:
	docker compose up -d postgres
	mvn -B -s apps/backend/.mvn/settings.xml -f apps/backend/pom.xml test

test: test-harness test-unit test-backend

test-e2e:
	docker compose up -d postgres
	./engineering/scripts/run_fullstack_playwright.sh tests/e2e/full_journey.spec.ts

visual-qa:
	docker compose up -d postgres
	./engineering/scripts/run_fullstack_playwright.sh tests/visual/capture_store_views.spec.ts

perf:
	docker compose up -d postgres
	./engineering/scripts/run_fullstack_playwright.sh tests/performance/benchmark_presets.spec.ts

docker-up:
	docker compose up -d --build

docker-down:
	docker compose down

ci:
	./infrastructure/ci/ci-gate.sh

release:
	python3 engineering/scripts/package_release.py
