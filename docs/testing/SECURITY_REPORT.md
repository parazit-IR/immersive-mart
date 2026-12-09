# ImmersiveMart — Independent OWASP Security Review & Hardening Report

- **Audit Date**: 2026-12-08
- **Auditor**: Independent `security-engineer` subagent + automated Spring Boot RBAC / integration security tests + secret scan
- **Scope**: `apps/backend`, `apps/web`, `packages/`, `infrastructure/docker/nginx.conf`, `infrastructure/docker/Dockerfile.*`, `docker-compose.yml`, `.env.example`, `.gitignore`

---

## 1. Executive Summary
An independent OWASP Top 10 security audit evaluated ImmersiveMart prior to release. **Zero Critical** vulnerabilities were found. All **2 High** and **4 actionable Medium** findings identified during the audit were remediated in code and verified via automated integration tests before release approval.

---

## 2. OWASP Control Verification Matrix

| Control Area | OWASP Category | Status | Concrete Evidence |
| :--- | :--- | :--- | :--- |
| Server-Authoritative Pricing & Totals | A04 Insecure Design | **PASS** | `CheckoutDtos.CheckoutRequestDto` accepts zero client price/discount/total fields; `CheckoutService` computes all money in `BigDecimal` from PostgreSQL. Verified by `ImmersiveMartApiIntegrationTests` injecting tampered `"totalAmount": 0.01` and confirming server charges authoritative `$12.77`. |
| Idempotent Checkout & Concurrency Safety | A04 Insecure Design | **PASS** | `Idempotency-Key` header required (`8..128` chars), persisted with `UNIQUE` DB constraint, scoped to `sessionToken` (`409 Conflict` on cross-session collision). Inventory deduction runs **before** payment authorization inside `@Transactional` with JPA `@Version` optimistic locking; declined payments roll back stock cleanly. |
| Anti-IDOR Order Ownership Enforcement | A01 Broken Access Control | **PASS** | `GET /api/v1/orders/{orderReference}` enforces matching `X-Session-Token` header or `ROLE_ADMIN` (`403 Forbidden` otherwise). Order references use 10 uppercase hex chars (`IM-YYYY-XXXXXXXXXX`). |
| Admin RBAC & Audit Logging | A01 / A07 AuthN & AuthZ | **PASS** | `SecurityConfig` restricts `/api/v1/admin/**` strictly to `ROLE_ADMIN` (`BCryptPasswordEncoder`). Unauthenticated requests receive `401 Unauthorized`. Every admin product/inventory/shelf mutation writes to `admin_audit_log`. |
| SQL Injection & XSS Immunity | A03 Injection | **PASS** | Zero native/concatenated SQL queries (strict Spring Data JPA parameterized queries). Zero `dangerouslySetInnerHTML`, `innerHTML`, or `eval()` sinks in React/TypeScript. Strict `@Validated`, `@Pattern`, `@Size`, `@DecimalMin/@DecimalMax` Bean Validation across controllers and DTOs. |
| Secrets Hygiene & Profile Separation | A05 / A07 Security Misconfig | **PASS** | `.env`, `*.pem`, `*.key`, `secrets/` excluded via `.gitignore`. Production `application.yml` enforces explicit `SPRING_DATASOURCE_PASSWORD` and `IMMERSIVEMART_ADMIN_PASSWORD` with zero baked-in production defaults (local defaults isolated to `application-dev.yml`). Automated `git grep` secret scan returned `0` secrets. |
| Security Headers & Network Isolation | A05 Security Misconfig | **PASS** | `nginx.conf` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy` (including on `location /assets/`). `docker-compose.yml` binds PostgreSQL strictly to `127.0.0.1:5432`. Backend container runs as non-root `appuser`. |
| Simulated Payment Privacy Boundary | A02 Crypto / Privacy | **PASS** | Extensible `PaymentGateway` (`SimulatedPaymentProvider`) collects zero PANs, CVVs, or expiry dates—only cardholder name and 4-digit last-four label (`\d{4}`). |

---

## 3. Audit Findings & Remediations Closed Prior to v1.0.0

| ID | Severity | Finding | Remediation Applied & Verified |
| :--- | :--- | :--- | :--- |
| `HIGH-01` | High | Local fallback DB/admin passwords in default `application.yml` | Isolated local defaults strictly to `application-dev.yml`; base `application.yml` now requires explicit env vars so production fails fast if unset. |
| `HIGH-02` | High | Unauthenticated `GET /api/v1/orders/{ref}` could expose PII (IDOR) | Enforced `X-Session-Token` ownership match (or `ROLE_ADMIN`), returning `403 Forbidden` otherwise; increased `orderReference` to 10 hex chars; added automated `403`/`200` integration test assertions. |
| `MED-01` | Medium | `Idempotency-Key` not session-scoped & payment called before stock deduction | Scoped replay check to `sessionToken` (`409` on cross-session attempt, verified in integration tests); moved `@Version` `deductStock` ahead of `authorizeAndCapture` inside `@Transactional`; added `DataIntegrityViolationException` -> `409` handler. |
| `MED-02` | Medium | `GET /api/v1/carts/{token}` inserted DB rows on unknown tokens & lacked format regex | Made `GET` read-only for unknown tokens (returns empty cart without DB write); added `@Validated` + `@Pattern("^[A-Za-z0-9_-]{8,128}$")` and scoped `findAllById` inventory lookup. |
| `MED-04` | Medium | Missing `CSP` / `Permissions-Policy` and Nginx `/assets/` header override | Added `Content-Security-Policy`, `Permissions-Policy`, and repeated security headers inside `location /assets/`; narrowed `/actuator/` proxy strictly to `/actuator/health`. |
| `MED-05` | Medium | Missing archetype allowlist & bounds on `AdminController.CreateProductRequest` | Added explicit 12-archetype allowlist `@Pattern`, hex color `@Pattern`, `@DecimalMax("9999.99")`, and `@Size` bounds matching PostgreSQL columns. |
| `LOW-01` | Low | PostgreSQL exposed on `0.0.0.0:5432` in Compose | Restricted binding to `127.0.0.1:5432`. |

---

## 4. Residual Operational Recommendations for Commercial Production
1. Terminate TLS 1.3 (HTTPS + HSTS) at the edge ingress/load balancer in front of Nginx.
2. Add edge rate limiting (`limit_req_zone` or API Gateway) on `/api/v1/admin/**` and `/api/v1/checkout`.
3. Replace HTTP Basic Auth on `/admin` with OAuth2/OIDC SSO when deploying to public internet.
4. Monitor `npm audit` and Maven OWASP Dependency-Check in CI; note that `npm` devDependencies (`playwright`, `vitest`, `jsdom` transitive packages) are excluded from the browser runtime bundle served by Nginx.
