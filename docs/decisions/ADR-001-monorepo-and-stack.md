# ADR-001: Monorepo Architecture & Core Technology Stack

- **Status**: Accepted
- **Date**: 2026-12-08
- **Owner**: Software Architect Agent

## Context
ImmersiveMart requires a browser-native photorealistic 3D grocery store coupled with reliable transactional e-commerce persistence and a clean separation between product code and autonomous engineering tooling.

## Decision
1. Use a single Git monorepo separating `apps/` (`web`, `backend`), `packages/` (`shared`, `three-engine`, `design-system`), `assets/`, `tests/`, `infrastructure/`, and `engineering/`.
2. Frontend stack: React 18.3.1, TypeScript 5.x, Vite 5.x, Three.js 0.169, React Three Fiber 8.17, Drei 9.117, `@react-three/postprocessing` 2.16, Zustand 5, Tailwind CSS 3.4, React Router 6. Pinning React 18.3 avoids peer-dependency and custom-reconciler incompatibilities with R3F v8 and postprocessing v2.
3. Backend stack: Java 21 + Spring Boot 3.4 modular monolith (`catalog`, `inventory`, `cart`, `order`, `payment`, `admin`, `common`) with PostgreSQL 16 and Flyway (`flyway-core` + `flyway-database-postgresql`). Avoid premature microservices, Kafka, or Kubernetes.

## Consequences
- Fast, unified developer experience with deterministic TypeScript + Java builds.
- Clean migration path to split backend modules if commercial scale later requires it.
