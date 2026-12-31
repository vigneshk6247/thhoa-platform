# TNHOA Backend

Node.js / Express REST API backed by MongoDB and Mongoose. The service supports email-OTP account registration, membership applications and review, demo or Razorpay payments, private document uploads, hostel branches, licenses, meetings, attendance, role-scoped administration, notifications, content, and contact enquiries.

## Requirements

- Node.js 20+
- MongoDB (local or MongoDB Atlas)
- SMTP credentials for real email delivery
- Razorpay account keys only when switching to real payments

## Local setup

From this directory:

```powershell
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` locally. Set `MONGODB_URI` to the MongoDB URI supplied by the database administrator, including the `associationDB` database name. Do not put credentials in source code, README files, Swagger examples, or commits. The provided connection string was shared in chat; rotate its database password before using it for production.

Generate two different secrets and set them as `JWT_SECRET` and `OTP_SECRET`:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

For local development, `OTP_DELIVERY_MODE=console` prints OTPs to the backend terminal. Payments use Razorpay and require credentials. Start the server:

```powershell
npm run dev
```

The API listens on `http://localhost:4000`; Swagger UI is at `http://localhost:4000/api-docs`, the raw OpenAPI JSON is at `/api-docs.json`, and `/health` reports MongoDB connectivity. The server requires a valid MongoDB connection before it starts accepting traffic.

### Connect the frontend

In `frontend`, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL=http://localhost:4000` (or the deployed API origin). In `admin`, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL` to the same API origin plus `NEXT_PUBLIC_PUBLIC_SITE_URL`. In `backend/.env`, set `FRONTEND_ORIGIN=http://localhost:3000` and `ADMIN_ORIGIN=http://localhost:3001`; use the exact deployed frontend and admin origins in production. Restart all applications after changing these values.

The current frontend sends cookie-authenticated requests with `credentials: "include"`. Keep the API and frontend on HTTPS in production and configure the backend cookie/CORS settings for the deployed origins. Registration, email verification, sign-in/session restoration, application document upload, application payments, Super Admin profile updates, and administrative review use the API. Public content remains static, and some member/association workflows still use local/demo data.

## Configuration

Copy `.env.example` to `.env`; `.env` and uploaded files are git-ignored.

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string. Never commit it or print it in logs. |
| `JWT_SECRET`, `OTP_SECRET` | Independent, randomly generated signing/secrets (32+ characters). |
| `FRONTEND_ORIGIN` | Allowed frontend origin(s), comma-separated when needed. |
| `ADMIN_ORIGIN` | Allowed independent admin origin(s), comma-separated when needed. |
| `TRUST_PROXY_HOPS` | Number of trusted reverse-proxy hops used to derive the client IP for rate limits. Defaults to `0` in development and `1` in production; set it to match the deployment topology. |
| `OTP_DELIVERY_MODE` | `console` for local development; `smtp` for actual email delivery. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | SMTP mailer configuration. |
| `OTP_TTL_MINUTES`, `OTP_RESEND_SECONDS` | OTP expiry and resend cooldown. Incorrect codes are limited to five attempts. |
| `ORDINARY_MEMBERSHIP_FEE_PAISE`, `ELITE_MEMBERSHIP_FEE_PAISE` | Server-authoritative prices in paise. Defaults are ₹3,000 and ₹20,000. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Razorpay test/live credentials. The two key fields are required for Checkout; the webhook secret is required for webhook verification. |
| `UPLOAD_ROOT`, `MAX_UPLOAD_MB` | Persistent upload root (defaults to `backend/uploads`) and the general per-file size limit (10 MB default; gallery images use a dedicated 15 MB limit). |
| `UPLOAD_DIR` | Legacy read-only location for existing records without a stored path; new uploads do not use it. |
| `COOKIE_SECURE` | Set true behind HTTPS in production. |

The API-wide default is 300 requests per 15 minutes per signed-in user, falling back to client IP. Sensitive authentication routes use separate IP and email/IP limits: login 10, registration 10, OTP 5, password reset 5, and payment APIs 20. `/auth/me` and `/auth/refresh` also have endpoint-specific limits.

Set `REDIS_URL` to share counters across multiple backend processes or servers. Without Redis, the limiter automatically uses process-local memory. Redis failures use a process-local fallback and log an error.

For MilesWeb, set `TRUST_PROXY_HOPS` to the exact number of proxies in front of Node.js. The default in production is `1`; do not set it higher than the actual topology or trust arbitrary forwarded headers. Verify `req.ip` values under load before production rollout.

Rate-limit responses are JSON `429` responses with `Retry-After` and `retryAfterSeconds`. Violations are logged as structured server warnings and `/health` includes `rateLimitViolations` for the local process.

Production startup requires SMTP, HTTPS cookies, strong secrets, and real Razorpay unless demo payments are explicitly enabled. Files are stored on disk under `UPLOAD_ROOT` in the `profiles/`, `hostels/`, `meetings/`, `documents/`, and `content/` folders; MongoDB stores only document references and metadata. The uploads root is never mounted as a static web directory.

Gallery uploads accept up to 10 images in one request, with a 15 MB limit per image and a 160 MB total request limit. The reverse proxy or hosting provider in front of Express must allow request bodies of at least 160 MB, and the persistent upload volume must have sufficient free space. Gallery images larger than 2 MB are optionally resized to a 2560-pixel maximum edge and encoded as high-quality WebP in the admin browser when that produces a smaller file; originals are retained otherwise.

For MilesWeb, set `UPLOAD_ROOT` to an absolute path in the persistent backend application directory (the default is the repository's `backend/uploads` directory). Keep this directory and its contents across code deployments: exclude it from deployment cleanup, release replacement, and temporary-file cleanup commands. Restrict filesystem permissions to the API account. Back up the upload directory together with MongoDB metadata, encrypt and access-restrict backups, and periodically test a restore. Keep the existing `UPLOAD_DIR` location available until legacy records without `storagePath` have been migrated; those records continue to resolve there.

### MilesWeb production deployment

1. Run `npm ci && npm test && npm run build` locally.
2. Upload the contents of `backend/dist/backend`, not the repository root.
3. In the MilesWeb Node.js application panel, set:
   - Startup file: `src/server.js`
   - Node.js: 20 or newer
   - Application URL: the production HTTPS API origin
   - `NODE_ENV=production`
   - `PORT` to the port assigned by MilesWeb
4. Add `.env` on the server using `.env.example` as the template. Never upload the local `.env`.
5. Set `MONGODB_URI`, `JWT_SECRET`, `OTP_SECRET`, SMTP, Razorpay, `FRONTEND_ORIGIN`, `API_BASE_URL`, `COOKIE_SECURE=true`, and `TRUST_PROXY_HOPS` for the actual proxy topology.
6. Set `UPLOAD_ROOT` to an absolute persistent directory outside temporary release cleanup. Keep `UPLOAD_DIR` set only for legacy existing files.
7. Run `npm ci --omit=dev` on the server, then restart the Node.js application.
8. Verify `https://api-domain/health` and `/api-docs`.

### Seed the initial administrators

The seed command clears **all existing user accounts** and creates the state administrators from a local JSON file. It does not remove other collections, so existing records may still refer to deleted users. Back up the database and verify the configured MongoDB database before running it. The operation uses a MongoDB transaction and requires a replica-set deployment.

Copy the example file and replace every placeholder with the actual administrator details and a unique password of at least 12 characters:

```powershell
Copy-Item admin-seed.example.json admin-seed.local.json
```

Add additional `STATE_VICE_PRESIDENT` or `STATE_JOINT_SECRETARY` entries as needed. Entries within each office are assigned IDs in the order they appear in the JSON file. The seed order is always State President, State Secretary, Treasurer, Vice Presidents, then Joint Secretaries. The resulting IDs start at `TNHOA-001`; the member ID counter is reset so the next account created receives the next number.

After confirming that `.env` points to the intended database, run this explicitly destructive command:

```powershell
npm run admins:seed -- --confirm-clear-users
```

The required `--confirm-clear-users` flag prevents an accidental run. Treasurer is seeded as `SUPER_ADMIN`; the current schema has no Treasurer designation. This command does not create any accounts until you run it.

### Reset an administrator password

To rotate an existing administrator password without deleting or recreating users, run:

```powershell
npm run admin:password-reset
```

The command prompts for the administrator email and a new password twice; password input is hidden. It only updates an active `ADMIN`, `SUPER_ADMIN`, or `AREA_ADMIN` account and revokes existing sessions. Use a unique password with at least 12 characters. Do not pass passwords as command-line arguments or share them in screenshots.

### Create one bootstrap Super Admin

For a non-destructive, single-account bootstrap instead, set `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` (12+ characters), `BOOTSTRAP_ADMIN_NAME`, and `BOOTSTRAP_ADMIN_PHONE` in the ignored `.env`, then run once:

```powershell
npm run admin:create
```

Remove those bootstrap values afterwards. Assign Area Admin scope to an existing verified account using the Super Admin API. Never use demo/default passwords in a deployed environment.

### Seed Tamil Nadu districts and areas

The district/area seed contains all 38 Tamil Nadu districts and 165 locality candidates, including `Woraiyur` and `Thoraipakkam`. Candidate PIN values are not considered verified from their six-digit format alone. The configured database currently has no `PostalPincode` collection, so the default dry run reports all candidates as unverified and blocks every area insert. Areas remain in the dataset for later verification against authoritative postal records; no verification results or collection are fabricated. India Post's [official Locate Post Office service](https://www.indiapost.gov.in/locate-postoffice) provides the authoritative lookup, but its current CAPTCHA-protected interface is not a bulk verification source. Do not treat the existing candidate PIN values as verified until matched against an authoritative record source.

Area PIN codes remain optional for existing and manually created records. The Super Admin area form and API accept an optional six-digit PIN, preserving prior requests and records that do not have one. Area names are unique by normalized district and locality; codes remain unique per district.

The command defaults to a read-only dry run and reports planned/existing records, duplicates, PIN issues, district-wise area counts, and relationship errors:

```powershell
npm run districts-areas:seed
```

Only after reviewing the target database and dry-run output, explicitly apply missing records:

```powershell
npm run districts-areas:seed -- --apply
```

The apply mode uses `MONGODB_URI` from `backend/.env`, creates districts through the existing Mongoose model, and inserts areas only after a matching PIN/locality/district/state record is found in the `PostalPincode` collection. It skips existing records without updating them and never deletes data. It does not run automatically at startup or against production.

The area schema now scopes its unique indexes to normalized district keys. Before deploying that behavior to a database that still has the legacy global `nameKey` index, review the read-only migration plan:

```powershell
npm run districts-areas:migrate-indexes
```

Only after reviewing data conflicts and the target database should an operator explicitly run:

```powershell
npm run districts-areas:migrate-indexes -- --apply
```

This migration only backfills normalized identity keys, creates the replacement compound unique area-name index, then drops the legacy global area-name index. The existing district/code unique index is retained. It is not run by the seed command. Existing area documents are not deleted or otherwise overwritten; the backfill only sets derived `districtKey` and `nameKey` values. The legacy global unique index is broader than the replacement rule and currently prevents same-named areas in different districts.

Rollback is also dry-run by default:

```powershell
npm run districts-areas:migrate-indexes -- --rollback
```

The rollback plan reports whether existing normalized names would conflict with the old global uniqueness rule. It refuses to proceed if any normalized area name occurs more than once across all districts. If there are no conflicts, the explicit rollback command recreates the old sparse unique `nameKey` index first and only then drops the district-scoped index:

```powershell
npm run districts-areas:migrate-indexes -- --rollback --apply
```

Rollback changes indexes only and does not alter or delete area documents. If the rollback plan reports duplicate names, stop: do not remove the compound index. Resolving those conflicts requires a separate operator decision about the new cross-district records before the legacy constraint can safely be restored.

## End-to-end workflow

### 1. Register and verify email

1. `POST /api/v1/auth/register` with `{ "email", "password", "ownerName", "phone" }`.
2. The API stores a password hash and an OTP HMAC hash, expiry, send timestamp, and attempt count in `OtpRegistration`. It sends the six-digit OTP via SMTP or prints it to the local development terminal.
3. `POST /api/v1/auth/verify-otp` with `{ "email", "otp" }`. A successful verification creates a `MEMBER` user and sets the HttpOnly `tnhoa_access` cookie.
4. `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, and `POST /api/v1/auth/logout` cover later sessions. Swagger also accepts a Bearer JWT for API exploration.
5. To resend, call `POST /api/v1/auth/resend-otp`; resends are cooldown-limited. OTP attempts are capped and expired pending registrations are removed by MongoDB TTL.

### 2. Create application and upload documents

1. Authenticated member creates a registration at `POST /api/v1/applications`. The API assigns the application reference and starts the application in `PAYMENT_PENDING`.
2. Upload each required file to `POST /api/v1/applications/{applicationId}/documents` as `multipart/form-data` with `kind` and `file`. Required registration documents match the current frontend: `passportPhoto`, `nameBoardPhoto`, and `aadhaarCard`.
3. The server checks MIME type, matching extension, file signature, and size; stores files outside MongoDB; and stores metadata/hash and an ownership reference in `Document`. Passport photos use `profiles/`; other application files use `documents/`. Download is authorized through `GET /api/v1/applications/documents/{documentId}/download` or `GET /api/v1/hostels/documents/{documentId}/download`. Unsubmitted application documents can be removed with `DELETE /api/v1/applications/documents/{documentId}` when no active record references them.
4. Payment order creation is blocked until the required application documents have been uploaded.

### 3. Configure and test Razorpay

1. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in `backend/.env`. Use `rzp_test_...` keys for Test Mode and `rzp_live_...` keys for Live Mode.
2. Create an order with the same `POST /api/v1/payments/applications/{applicationId}/order`. The API gets the amount from server configuration, creates the Razorpay order, and returns `keyId`, `orderId`, amount, currency, and checkout prefill values.
3. The frontend opens Razorpay Checkout. It must not decide or submit the authoritative amount.
4. On checkout completion, POST `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature` to `POST /api/v1/payments/razorpay/verify`. The backend verifies the HMAC and fetches the payment from Razorpay to check order, currency, amount, and captured status.
5. Configure the Razorpay webhook URL as `https://<api-origin>/api/v1/payments/razorpay/webhook`, subscribe to `payment.captured` and `payment.failed`, and set the matching `RAZORPAY_WEBHOOK_SECRET`. The API verifies the signature against the raw body and handles retries idempotently.
6. Only a verified captured payment can transition the application to `PENDING_APPROVAL`. The browser redirect alone is not trusted.

Ordinary annual membership validity starts on the verified payment date and aligns to the December 1 cycle: payments from January through October expire on December 1 of that year, while November and December payments expire on December 1 of the following year. Renewals preserve an unexpired term and extend it by one December 1 annual cycle; expired memberships restart using the same payment-date rule. Elite lifetime memberships do not expire or renew.

To standardize existing Ordinary memberships from their successful initial and renewal payment history, first review the migration dry run:

```powershell
npm run memberships:standardize-validity
```

After confirming the intended MongoDB database and the proposed dates, apply it explicitly:

```powershell
npm run memberships:standardize-validity -- --apply
```

The migration updates only `Membership.validityDate` and its linked application date. It does not modify payment history and skips memberships without a single successful initial payment or verified `paidAt` timestamps; legacy `processedAt` values are not substituted for actual payment dates. An explicitly Dashboard-verified legacy date may be configured as an in-memory override after matching its payment ID, provider, status, amount, and membership. It requires MongoDB transactions.

### 5. Review and activate membership

1. `GET /api/v1/applications/admin` lists the paginated review queue. `SUPER_ADMIN` can approve/reject; `ADMIN` can view; Area Admin results are restricted to assigned areas.
2. `POST /api/v1/applications/admin/{applicationId}/approve` requires successful payment, sets membership active, assigns a membership number, creates the primary hostel branch, notifies the member, and writes an audit event.
3. `POST /api/v1/applications/admin/{applicationId}/reject` requires a reason, records the decision, and notifies the member.
4. The owner checks `GET /api/v1/me/membership` and `GET /api/v1/me/notifications`.

### 6. Member and association operations

- Member and administrator profile: `GET/PATCH /api/v1/me/profile`. The profile response includes effective scope; statewide administrators receive the active area list.
- Administrator profile image: `POST/DELETE /api/v1/me/profile-photo`; the private image is streamed from `GET /api/v1/me/profile-photo`. Email changes use `POST /api/v1/auth/email-change/request` and `/verify`, reusing the registration OTP delivery, expiry, attempt, and hashing rules.
- Hostels: `GET/POST /api/v1/hostels`, `PATCH /api/v1/hostels/{hostelId}`; members and Area Admins follow their existing membership and branch-payment rules. Admins and Super Admins can directly register and manage their own hostels without membership or branch-approval workflows.
- Hostel documents and licenses: upload with `POST /api/v1/hostels/{hostelId}/documents`; submit first-time licenses with `POST /api/v1/hostels/{hostelId}/licenses`; submit renewals with `POST /api/v1/hostels/{hostelId}/licenses/{licenseId}/renew`.
- License review: `POST /api/v1/hostels/{hostelId}/licenses/{licenseId}/review`; Super Admin handles first-time review, assigned Area Admin handles renewals.
- Meetings and attendance: `/api/v1/meetings` endpoints create, list, update, cancel, notify the audience, and store attendance. Meeting logo and poster images are uploaded as private documents, then public image routes expose only images referenced by a meeting. State Admins can schedule for one or more selected areas or all Tamil Nadu; they cannot edit, cancel, or update attendance.
- A daily scheduled worker creates deduplicated member notifications as a license approaches expiry and when it expires.
- Membership data: approval creates a separate `Membership` record; `GET /api/v1/me/membership` returns the member's memberships and applications.
- Areas and roles: `/api/v1/admin/areas` and `/api/v1/admin/area-admins` endpoints maintain Area Admin scope; `SUPER_ADMIN` is the only role that can change assignments. `/api/v1/admin/state-admins` assigns existing verified accounts to State President, State Secretary, Vice President, or Joint Secretary designations. All use the existing `ADMIN` role; the President and Secretary seats are unique and replacement is explicit.
- Hostel directory media: Super Admins can update hostel directory details and upload/remove images for any hostel. Members and Area Admins retain owner-scoped access; statewide `ADMIN` accounts remain read-only.
- Area Admin documents: `/api/v1/area-documents` upload/list/download and `/api/v1/admin/area-documents/{documentId}/review`. Super Admins can list all submissions and receive notifications for new submissions. Area Admins can retrieve only their own private files; renewal versions remain linked in the document history.
- Content and contact: public content is read from `/api/v1/public/content/...`; admin content authoring is under `/api/v1/admin/content`. Public enquiries use `/api/v1/public/enquiries` and staff review them under `/api/v1/admin/enquiries`.
- Dashboard, licenses, member lists, membership and area certificates, documents and audit records have read endpoints under `/api/v1/admin`.

## Roles and access policy

| Role | Intended access |
|---|---|
| `MEMBER` | Own profile, membership, applications, hostels, documents, licenses, meetings, and notifications. |
| `AREA_ADMIN` | Assigned-area data; area meetings, attendance, license renewals, and own area documents. Cannot review member applications or first-time license submissions. |
| `ADMIN` | Statewide read-only access plus scheduling meetings for selected areas or all Tamil Nadu. Designation is stored separately from this role. |
| `SUPER_ADMIN` | Statewide management, application/doc review, area assignments, member status, content authoring, and audit history. |

Authorization and scope checks are performed in API routes; UI checks are not a security boundary.

## API reference

Swagger UI at `/api-docs` and the machine-readable document at `/api-docs.json` describe the implemented endpoint paths, request shapes, multipart uploads, roles, and payment callbacks. The current frontend still uses local/static data in several public views and its `PortalProvider`; backend implementation does not automatically connect the frontend or migrate browser demo records.

## Data and policy notes

- The API stores currency in **paise** and calculates fees on the server. Defaults follow the public membership page (₹3,000 Ordinary annual, ₹20,000 Elite lifetime). Confirm fees and per-branch policy with TNHOA before production.
- MongoDB connection is configured only with `MONGODB_URI`; this project does not connect to or seed the production database automatically. MongoDB indexes are created by Mongoose when models initialize.
- Files are private by default and are never served through a static route. Public image routes require an active hostel/meeting reference; private file routes authenticate and enforce role, owner, and area scope. Do not store Base64 file content in MongoDB. Restrict filesystem permissions and encrypt/access-restrict backups of the persistent upload directory.
- Public content collections start empty. Seed/publish records through the admin endpoints or retain current frontend static content until a content migration is approved.
- Payment settlement and membership activation use MongoDB transactions. Use MongoDB Atlas or another replica-set deployment; a standalone MongoDB server cannot perform these transactions.

## Checks

```powershell
npm run check
npm test
```

These checks do not require production secrets or a live database. Never run destructive tests against the production MongoDB URI.
