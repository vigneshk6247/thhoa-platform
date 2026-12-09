# TNHOA Platform — Tamil Nadu IT Hostel & PG Owners Welfare Association

Official web platform modernization for the **Tamil Nadu IT Hostel & PG Owners Welfare Association (TNHOA)**, legally registered under the Tamil Nadu Societies Registration Act, 1975 (Registration No: `404/2020`).

## Architecture Overview

This repository separates frontend, backend, and database responsibilities cleanly:

```text
tnhoa-platform/
├── frontend/          # Next.js (App Router) + TypeScript + Tailwind CSS UI
│   ├── src/
│   │   ├── app/       # App Router pages, metadata, sitemap, robots
│   │   ├── components/# Layout, homepage sections, page browsers, shadcn/ui
│   │   ├── data/      # Centralized TypeScript data modules
│   │   ├── services/  # API-ready service abstraction (tnhoaService)
│   │   ├── lib/       # Shared utilities
│   │   └── types/     # Strict TypeScript interfaces
│   └── public/images/ # Official TNHOA logo & association photography
├── backend/           # Placeholder for future Node.js / Express.js REST APIs
├── database/          # Placeholder for future MongoDB / Mongoose schemas
└── README.md
```

> **Current Phase Scope**: Frontend-only implementation. No backend APIs, MongoDB connections, authentication, or admin dashboards are implemented in this phase. All `Become a Member` CTAs navigate to `/membership-coming-soon`, and the Contact form validates locally in transparent demo mode.

## Implemented Routes

- `/` — Association Homepage (13 structured institutional sections)
- `/about` — History, Founding Members, Vision, Mission, Objectives, Achievements & Statewide Reach
- `/membership` — Ordinary (`₹2,000/branch/year`) & Elite (`₹20,000/branch lifetime`) comparison & FAQs
- `/membership-coming-soon` — Dedicated Coming Soon portal experience
- `/events` — Upcoming (sample) & archival events with category/status/search filters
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
npm run start
```
