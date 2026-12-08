# ADR-004: Server-Authoritative Pricing, Idempotent Checkout & Extensible Payment

- **Status**: Accepted
- **Date**: 2026-12-08
- **Owner**: Backend Engineering Agent / Security Agent

## Context
E-commerce checkouts must prevent price tampering, overselling concurrent inventory, and accidental duplicate orders caused by network retries or double submissions.

## Decision
1. All unit prices, promotional discounts, delivery fees, and order totals are computed exclusively on the server using `BigDecimal` from authoritative PostgreSQL product records. Client-supplied price fields are never accepted.
2. `POST /api/v1/checkout` requires a non-blank `Idempotency-Key` header persisted with a `UNIQUE` constraint on `orders.idempotency_key`; replays with the same key return the original persisted `OrderConfirmation` without re-charging or double-deducting stock.
3. Stock validation and deduction execute inside a `@Transactional` boundary protected by JPA optimistic locking (`@Version` on `inventory`).
4. Payment execution sits behind a `PaymentGateway` interface implemented initially by `SimulatedPaymentProvider`, enabling clean future replacement with Stripe/Adyen without touching checkout orchestration.
5. Administrative endpoints (`/api/v1/admin/**`) enforce Spring Security `ROLE_ADMIN` with credentials injected via environment variables.

## Consequences
- Strong financial integrity, safe retries, zero external payment credentials required, and clean enterprise extensibility.
