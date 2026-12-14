# TNHOA MongoDB

The database is owned by the Node.js API in [`../backend/`](../backend/). Mongoose schemas, indexes, connection configuration, and workflow persistence live under `backend/src/`; this directory does not contain a second set of models or a migration runner.

Configure `MONGODB_URI` in the ignored `backend/.env` file. Do not commit credentials or connect automated tests to production. MongoDB collections are initialized by Mongoose when the API starts:

- Users and pending OTP registrations
- Membership applications, memberships, hostels, documents, payments, and licenses
- Areas, meetings, attendance, notifications, area documents, and audit logs
- Public content and contact enquiries

Uploaded file bytes are stored in the API's private file storage, not MongoDB. Configure private encrypted persistent storage before production use.
