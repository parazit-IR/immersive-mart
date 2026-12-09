# ImmersiveMart — Installation & Deployment Guide

## Option 1: One-Command Docker Compose Deployment (Recommended)

### Prerequisites
- Docker Engine 24+ and Docker Compose v2+

### Startup
```bash
cp .env.example .env   # Optional: set custom DB & admin passwords
docker compose up -d --build
```

### Verify Health
```bash
docker compose ps
curl -s http://localhost:8080/actuator/health
```
- **3D Supermarket Web App**: `http://localhost:3000`
- **Administration Portal**: `http://localhost:3000/admin`
- **Backend REST API & Swagger UI**: `http://localhost:8080/swagger-ui.html`

### Shutdown
```bash
docker compose down
```

## Option 2: Local Developer Environment

### Prerequisites
- Node.js 22+ & npm 10+
- Java 21+ & Apache Maven 3.9+
- Docker (for PostgreSQL 16) or local PostgreSQL 16
- Python 3.12+ with Pillow (for textures & autonomous harness)
- Optional: Blender 4.2+ / 5.3+ (only needed to regenerate `.blend` / `.glb` 3D models)

### Steps
```bash
# 1. Start PostgreSQL 16
docker compose up -d postgres

# 2. Install Node workspace dependencies
npm install

# 3. Start Spring Boot backend (Terminal 1)
mvn -B -s apps/backend/.mvn/settings.xml -f apps/backend/pom.xml spring-boot:run

# 4. Start Vite React + Three.js frontend (Terminal 2)
npm run dev
```
Open `http://127.0.0.1:5173`.

## Production Deployment Checklist
1. Supply strong unique values for `POSTGRES_PASSWORD` and `IMMERSIVEMART_ADMIN_PASSWORD` via secrets manager / environment variables.
2. Restrict `IMMERSIVEMART_CORS_ORIGINS` to your production HTTPS origin.
3. Terminate TLS at your edge load balancer / reverse proxy in front of Nginx (`web:80`).
4. Replace `SimulatedPaymentProvider` with a commercial `PaymentGateway` Spring `@Component` (e.g., Stripe/Adyen).
