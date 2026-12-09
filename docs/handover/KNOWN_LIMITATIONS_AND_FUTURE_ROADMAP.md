# ImmersiveMart — Known Limitations & Future Roadmap

## Known Limitations (v1.0.0)
1. **Simulated Payment Gateway**: Checkout uses `SimulatedPaymentProvider` behind `PaymentGateway`. No real credit card processing or PCI vaulting is performed until a commercial gateway adapter (Stripe/Adyen) is plugged in.
2. **Single-Store Anonymous Session Cart**: Carts persist in PostgreSQL via browser `sessionToken` (`localStorage`). Cross-device authenticated customer accounts and saved addresses are planned for v1.1.
3. **Administrator Authentication**: `/api/v1/admin/**` uses stateless HTTP Basic Auth over Spring Security `ROLE_ADMIN` with BCrypt password encoding. Production deployments should add OAuth2/OIDC SSO (Keycloak/Auth0) and HTTPS termination.
4. **Deterministic Basket Packing Capacity**: The 3D trolley renders up to `36` physical collision-free grocery units inside the wire basket and shows a `+N more` overflow badge on the handle when cart volume exceeds 36 units (logical totals remain unlimited and exact).
5. **Headless Software WebGL Benchmark**: CI performance benchmarks were measured on headless Chromium SwiftShader software rendering; native hardware GPU clients achieve substantially higher frame rates.

## Commercial Future Roadmap
- **v1.1 — Customer Accounts & Order History**: OAuth2/JWT shopper sign-in, saved delivery profiles, and one-click reorder from previous baskets.
- **v1.2 — Commercial Payment & Fulfillment Webhooks**: Stripe PaymentIntents adapter, real-time warehouse pick-pack status updates, and delivery slot reservation.
- **v1.3 — WebGPU & KTX2/Meshopt Pipeline**: Optional WebGPU renderer tier with compressed GPU textures and multi-store floorplan editor in `/admin`.
- **v2.0 — Social & Guided Co-Shopping**: Multi-user WebRTC/WebSocket shared aisles and AI sommelier/recipe assistant that highlights matching ingredients across shelves.
