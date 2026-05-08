.PHONY: install build test test-e2e lint up down

install:
	npm install

build:
	npm run build

test:
	npm run test

test-e2e:
	npm run test:e2e

lint:
	npm run lint

up:
	docker compose --env-file .env up --build -d

down:
	docker compose down -v
