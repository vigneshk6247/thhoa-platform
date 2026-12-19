# TNHOA Platform — Tamil Nadu IT Hostel & PG Owners Welfare Association

Official web platform modernization for the **Tamil Nadu IT Hostel & PG Owners Welfare Association (TNHOA)**, legally registered under the Tamil Nadu Societies Registration Act, 1975 (Registration No: `404/2020`).

## Architecture Overview

This repository separates frontend, backend, and database responsibilities cleanly:

```text
tnhoa-platform/
├── frontend/          # Public website + Hostel Owner Portal (Next.js)
│   ├── src/
│   │   ├── app/       # App Router pages, metadata, sitemap, robots
│   │   ├── components/# Layout, homepage sections, page browsers, shadcn/ui
│   │   ├── data/      # Centralized TypeScript data modules
│   │   ├── services/  # API-ready service abstraction (tnhoaService)
│   │   ├── lib/       # Shared utilities
│   │   └── types/     # Strict TypeScript interfaces
│   └── public/images/ # Official TNHOA logo & association photography
├── admin/             # Independent Next.js TNHOA Admin application
├── backend/           # Shared Node.js / Express.js API, Swagger, auth, payments, and workflows
├── database/          # MongoDB backend notes; Mongoose models live in backend/src/
└── README.md
```

> The backend API is implemented in `backend/` and documented at `backend/README.md`. The frontend portal still contains demo/local state and is not yet wired to these APIs. `Become a Member` public CTAs continue to use the Coming Soon experience; the separate registration wizard is available for API integration. The contact form still validates locally until connected to the enquiry endpoint.

## Implemented Routes

- `/` — Association Homepage (13 structured institutional sections)
- `/about` — History, Founding Members, Vision, Mission, Objectives, Achievements & Statewide Reach
- `/membership` — Ordinary (`₹3,000/branch/year`) & Elite (`₹20,000/branch lifetime`) comparison & FAQs
- `/membership-coming-soon` — Dedicated Coming Soon portal experience
- `/events` — Dates to Be Announced & archival events with category/status/search filters
- `/news` & `/news/[slug]` — Featured policy bulletins & sample circular previews with reading progress & sharing
- `/gallery` — Category-filtered masonry gallery with keyboard-accessible lightbox
- `/committee` — Executive Committee leadership profiles
- `/regulations` — Searchable 10-section Rules & Regulations accordion with legal disclaimer
- `/contact` — Official office address, Google Maps embed, WhatsApp helpline & Zod-validated demo enquiry form

Legacy `.html` URLs (e.g., `/about.html`, `/membership.html`, `/terms.html`, `/programmes.html`) redirect permanently (`301/308`) to their modern Next.js routes via `next.config.ts`.

## Local Development

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Production Verification Commands

```bash
cd frontend
npx tsc --noEmit
npm run lint
npm run build
# npx serve@latest out -- Run frontend locally for testing
npm run start
```
