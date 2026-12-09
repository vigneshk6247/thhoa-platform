# TNHOA Backend (Placeholder)

This directory is reserved for the future **Tamil Nadu IT Hostel & PG Owners Welfare Association (TNHOA)** backend API service.

## Planned Technology Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database ODM**: Mongoose
- **API Style**: REST APIs

## Architecture Separation

The frontend (`../frontend`) is strictly decoupled from this layer and consumes data through a centralized service interface (`frontend/src/services/`) so future Express REST endpoints can be integrated without rewriting UI components.

> Note: Per Phase 1 architecture guidelines, no backend APIs, authentication, or server-side business logic are implemented at this stage.
