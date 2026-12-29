# TNHOA API Systems Audit

1. **URL Shortener + Analytics**
   - **Status:** Not Implemented
   - **Priority:** Medium
   - **Integration:** No short-code, redirect, click, or traffic analytics implementation found. Article/news slugs are readable content routes, not shortened URLs.
   - **Relevant Paths:** [backend/src/routes/public.js](./backend/src/routes/public.js), [frontend/src/services/api.ts](./frontend/src/services/api.ts)
   - **Missing:** Short-code creation, collision handling, expiry, redirects, traffic metrics, referrers, geolocation, user-agent tracking, dashboard analytics, and API endpoints.

2. **Rate Limiter**
   - **Status:** Needs Improvement
   - **Priority:** High
   - **Integration:** Express middleware is active across `/api/v1`, with stricter IP limits for authentication and OTP routes.
   - **Relevant Paths:** [backend/src/rateLimit.js](./backend/src/rateLimit.js), [backend/src/app.js](./backend/src/app.js), [backend/src/routes/auth.js](./backend/src/routes/auth.js)
   - **API References:** `429 Too Many Requests`, `/api/v1/auth/login`, `/api/v1/auth/register`, `/api/v1/auth/verify-otp`
   - **Missing:** Distributed/shared counters for multiple instances, Redis-backed storage, per-route sensitive-operation policies, bypass protection, richer throttling telemetry, and exact production proxy IP configuration.

3. **Idempotent Payment Ledger**
   - **Status:** Needs Improvement
   - **Priority:** High
   - **Integration:** Payment routes create server-authoritative orders and verify Razorpay checkout and webhook signatures. MongoDB transactions settle payments, applications, memberships, branches, and notifications.
   - **Relevant Paths:** [backend/src/payments.js](./backend/src/payments.js), [backend/src/routes/payments.js](./backend/src/routes/payments.js), [backend/src/models.js](./backend/src/models.js)
   - **API References:** `/api/v1/payments/applications/:applicationId/order`, `/api/v1/payments/razorpay/verify`, `/api/v1/payments/razorpay/webhook`
   - **Missing:** A formal client idempotency key, unique MongoDB constraints for provider order/payment IDs, retained webhook event ledger, payment-event sequence/reconciliation, stronger retry handling, and automated provider settlement reconciliation.

4. **Webhook Delivery System**
   - **Status:** Partially Implemented
   - **Priority:** High
   - **Integration:** Razorpay inbound webhook signature verification and payment-event processing are implemented. No general inbound/outbound webhook framework exists.
   - **Relevant Paths:** [backend/src/app.js](./backend/src/app.js), [backend/src/routes/payments.js](./backend/src/routes/payments.js), [backend/src/payments.js](./backend/src/payments.js)
   - **API References:** `/api/v1/payments/razorpay/webhook`
   - **Missing:** Outbound webhook registration, signed delivery, retries with backoff, dead-letter handling, delivery attempts, persistent event receipts, replay protection, and operator-visible delivery logs.

5. **Multi-Tenant Authentication & RBAC**
   - **Status:** Needs Improvement
   - **Priority:** High
   - **Integration:** `MEMBER`, `AREA_ADMIN`, `ADMIN`, and `SUPER_ADMIN` roles are enforced by middleware. Sessions use HttpOnly access/refresh cookies, bearer support, token-version revocation, active-area scoping, and private document authorization.
   - **Relevant Paths:** [backend/src/auth.js](./backend/src/auth.js), [backend/src/documentAccess.js](./backend/src/documentAccess.js), [backend/src/models.js](./backend/src/models.js), [backend/src/routes/portal.js](./backend/src/routes/portal.js)
   - **Missing:** An explicit tenant/organization model and centralized permission policy; authorization is currently distributed across route-level role checks and area filters. Add reusable authorization guards, negative/deny rules, scope tests, session-device tracking, audit visibility for permission changes, and periodic role-policy review.

6. **Async File Processing**
   - **Status:** Partially Implemented
   - **Priority:** High
   - **Integration:** Disk uploads, MIME/signature validation, hashes, metadata, cleanup, private delivery, and browser-side image resizing exist. Processing is synchronous in API requests.
   - **Relevant Paths:** [backend/src/uploadStorage.js](./backend/src/uploadStorage.js), [backend/src/fileValidation.js](./backend/src/fileValidation.js), [backend/src/routes/applications.js](./backend/src/routes/applications.js), [backend/src/routes/hostels.js](./backend/src/routes/hostels.js)
   - **Missing:** Server-side image optimization and variant generation, queue workers, retry/dead-letter handling, object storage, upload job status, virus/malware scanning, resumable uploads, and post-processing cancellation.

7. **Real-Time Notifications**
   - **Status:** Needs Improvement
   - **Priority:** Medium
   - **Integration:** Notifications are persisted with deduplication and recipient scoping. The frontend polls every 30 seconds and refreshes on window focus; an open attendance view additionally polls every five seconds.
   - **Relevant Paths:** [backend/src/routes/portal.js](./backend/src/routes/portal.js), [backend/src/notificationDispatch.js](./backend/src/notificationDispatch.js), [frontend/src/components/providers/PortalProvider.tsx](./frontend/src/components/providers/PortalProvider.tsx), [admin/src/components/providers/PortalProvider.tsx](./admin/src/components/providers/PortalProvider.tsx)
   - **API References:** `/api/v1/me/notifications`, `/api/v1/me/notifications/:notificationId/read`, `/api/v1/me/notifications/read-all`
   - **Missing:** WebSocket/SSE infrastructure, push-event fan-out, presence or connection tracking, automatic resynchronization, and notification delivery acknowledgements.

8. **Distributed Job Scheduler**
   - **Status:** Needs Improvement
   - **Priority:** High
   - **Integration:** `node-cron` runs license expiry reminders once during startup and daily at 08:05 Asia/Kolkata.
   - **Relevant Paths:** [backend/src/jobs.js](./backend/src/jobs.js), [backend/src/server.js](./backend/src/server.js)
   - **Missing:** Distributed lock ownership, durable job definitions/history, retries, dead-letter handling, schedule monitoring, overlap prevention across workers, and a recoverable queue for missed runs.

9. **Full-Text Search API**
   - **Status:** Not Implemented
   - **Priority:** Medium
   - **Integration:** Endpoints use MongoDB equality, exact category filters, sorting, and pagination. No application-wide search integration is exposed to the frontends.
   - **Relevant Paths:** [backend/src/routes/public.js](./backend/src/routes/public.js), [backend/src/routes/portal.js](./backend/src/routes/portal.js), [backend/src/routes/applications.js](./backend/src/routes/applications.js)
   - **Missing:** Search indexes, keyword APIs, stemming/tokenization, relevance ranking, autocomplete, highlighted excerpts, facets, combined filtering, and indexed cross-entity search.

10. **Event-Sourced Audit Log**
    - **Status:** Partially Implemented
    - **Priority:** High
    - **Integration:** An append-style `AuditLog` model and Super Admin audit endpoint exist. Selected administrative actions call `audit(...)` and include actor, target, IP, and details.
    - **Relevant Paths:** [backend/src/http.js](./backend/src/http.js), [backend/src/models.js](./backend/src/models.js), [backend/src/routes/portal.js](./backend/src/routes/portal.js)
    - **API References:** `/api/v1/admin/audit-logs`
    - **Missing:** Coverage for all mutations, immutable append-only storage controls, before/after snapshots, cryptographic chaining/checksums, tamper-evident retention, export/compliance views, actor/device metadata, and correlation IDs across payment, webhook, notification, and document operations.

11. **API Gateway / BFF**
    - **Status:** Needs Improvement
    - **Priority:** Medium
    - **Integration:** Express provides one centralized REST entry point for public, member, and admin frontends. Both frontends share `api-client` utilities and an `/api/v1` contract. Swagger exposes the API documentation.
    - **Relevant Paths:** [backend/src/app.js](./backend/src/app.js), [backend/openapi.yaml](./backend/openapi.yaml), [frontend/src/services/api-client.ts](./frontend/src/services/api-client.ts), [admin/src/services/api-client.ts](./admin/src/services/api-client.ts)
    - **Missing:** A production API gateway layer, environment-specific routing and TLS termination, frontend-specific BFF aggregation, response shaping tailored to member/admin applications, centralized tracing, circuit breaking, gateway-level authorization, and schema/error contracts stronger than the shared REST client.

12. **Reliable Chat & Messaging**
    - **Status:** Not Implemented
    - **Priority:** Medium
    - **Integration:** No conversation, channel, direct-message, message-status, or real-time messaging implementation exists.
    - **Relevant Paths:** [backend/src/models.js](./backend/src/models.js), [backend/src/routes/portal.js](./backend/src/routes/portal.js)
    - **Missing:** Message and conversation models, persistence, delivery/read receipts, offline queues, real-time transport, pagination, moderation, attachment support, typing/presence state, and frontend chat interfaces.