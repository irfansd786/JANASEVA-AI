# JANASEVA AI

> **Report. Resolve. Verify. Prevent.**  
> An AI-assisted, multilingual citizen grievance and civic governance platform prototype designed for Andhra Pradesh communities.

---

## Overview

**JANASEVA AI** connects citizens, government officers, and supervisory administrators through a single responsive web platform with **three connected portals**:

1. **Citizen Portal** (`/citizen`) — Simple voice-, photo-, video-, and text-based grievance reporting in **English**, **Telugu (తెలుగు)**, and **Hindi (हिन्दी)**, live tracking, Before & After resolution comparison, and citizen verification/reopening.
2. **Government Officer Portal** (`/officer`) — Assigned complaints queue, map view, status updates, multi-department tasks, higher-authority investigation workflow, and resolution evidence uploads.
3. **Super Admin Portal** (`/admin`) — Cross-department registry, community & collective incidents, live incident map, escalations, department & officer management, resolution verification, recurring issue prevention, analytics, reports (CSV/Excel), audit logs, and configurable **Collective Escalation Rules**.

---

## Key Features

- **15 Grievance Categories** (3-column desktop grid):
  1. Roads and Engineering
  2. Drainage and Sewage
  3. Sanitation and Garbage
  4. Water Supply
  5. Electricity
  6. Street Lighting
  7. Public Health
  8. Administration
  9. Town Planning
  10. Transportation
  11. Public Buildings
  12. Parks and Public Spaces
  13. **Public Service Accountability** *(dedicated form, optional media/documents, confidential reporting, default 10-citizen collective escalation)*
  14. **Education & Student Welfare** *(dedicated form, institution types, grouped subcategories, optional media/documents, urgent safety exception, small-institution manual review, default 100-contributor collective escalation)*
  15. Other Issues
- **Multimodal Reporting**:
  - **Voice Recording** in English, Telugu, and Hindi with **4-second silence auto-stop**.
  - **Photo & Video Uploads** (JPG, PNG, WebP up to 10 MB; MP4, WebM, MOV up to 50 MB) with live camera capture and IndexedDB blob persistence.
  - **Optional Supporting Documents** (PDF, DOC, DOCX, images) for Public Service Accountability and Education & Student Welfare reports.
  - **Smart Location Detection** via device GPS, reverse geocoding, interactive MapLibre map pin selection, or manual entry.
- **Before & After Resolution Evidence**:
  - Side-by-side comparison of citizen-submitted **Before** evidence and government-uploaded **After** proof.
  - Sector-matched realistic fallback imagery for resolved demonstrations when no custom photo is attached.
- **Collective Escalation & Duplicate Prevention**:
  - Rule-based grouping by normalized office/institution ID, location, subcategory, and keyword similarity within a configurable 30-day window.
  - Distinct verified citizen counting (duplicate reports from the same account do not inflate the unique count).
  - Urgent safety exceptions bypass routine thresholds for immediate confidential review.
  - Super Admin can configure thresholds and rules in **Settings → Collective Escalation Rules**.
- **Public Landing Page** (`/`):
  - Sticky multilingual navbar, hero with 3D Andhra Pradesh map, problem statement, interactive district showcase, feature highlights, grievance lifecycle timeline, community intelligence demonstration, portal showcase, and accessibility language preview.
- **PWA Support**: Installable Progressive Web App with offline-ready asset precaching via `vite-plugin-pwa`.

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite 6
- **Styling**: Tailwind CSS
- **State & Sync**: Zustand + `localStorage` + `IndexedDB` + cross-tab `BroadcastChannel`
- **Routing**: React Router v6
- **Maps**: MapLibre GL JS (with OpenStreetMap tiles & offline SVG fallback)
- **Charts & Export**: Recharts, SheetJS (`xlsx`), CSV download
- **i18n**: `i18next` & `react-i18next` (`en`, `te`, `hi`)
- **Motion & Icons**: Framer Motion, Lucide React
- **Testing**: Vitest, Testing Library, Playwright

---

## Project Structure

```text
JANASEVA-AI/
├── vercel.json                 # Root Vercel config & SPA refresh rewrite
├── README.md                   # Project documentation
├── DEMO_GUIDE.md               # Demo walkthrough notes
└── frontend/
    ├── vercel.json             # Frontend Vercel SPA refresh rewrite
    ├── package.json
    ├── vite.config.ts
    ├── public/
    │   ├── images/
    │   │   ├── branding/       # Logo, hero & map imagery
    │   │   ├── categories/     # 15 category photographs
    │   │   └── resolutions/    # Sector-matched After-repair photos
    │   └── locales/            # en.json, te.json, hi.json
    └── src/
        ├── landing/            # Public landing page
        ├── auth/               # Citizen, Officer, and Admin sign-in pages
        ├── citizen/            # Citizen Portal & specialized reporting forms
        ├── officer/            # Officer & Higher Authority Portal
        ├── admin/              # Super Admin Portal
        ├── demo/               # Seed data, routing, duplicate & collective engines
        ├── hooks/              # Voice recorder & utility hooks
        ├── shared/             # Shared UI, map, badges, icons, media components
        ├── store/              # Zustand store & persistence
        ├── types/              # TypeScript domain models
        └── utils/              # File/video/image processing, formatting, storage
```

---

## Local Development

```bash
cd frontend
npm install
npm run dev
```

### Typecheck, Build & Preview

```bash
cd frontend
npm run typecheck
npm run build
npm run preview
```

---

## Deploying to Vercel

This project includes SPA rewrite configuration in both [vercel.json](vercel.json) and [frontend/vercel.json](frontend/vercel.json) so refreshing any nested route (e.g. `/citizen/complaints`, `/officer`, `/admin/incidents`) serves `/index.html` instead of returning a `404`.

### Option A — Deploy with Root Directory = `frontend` (Recommended)
1. Import the repository into **Vercel**.
2. Set **Root Directory** to `frontend`.
3. Vercel automatically detects **Vite** and uses:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. `frontend/vercel.json` handles SPA route refreshing automatically.

### Option B — Deploy from Repository Root
1. Import the repository into **Vercel** with Root Directory left blank (`.`).
2. Root `vercel.json` runs:
   - **Install Command**: `cd frontend && npm install`
   - **Build Command**: `cd frontend && npm run build`
   - **Output Directory**: `frontend/dist`
   - **SPA Rewrite**: `/(.*) → /index.html`

---

## Demo Credentials & Prototype Notes

> **Important:** This repository is a **frontend prototype** running locally in the browser (`localStorage` + `IndexedDB`). No real SMS OTPs, emails, external AI model calls, or government notifications are sent.

- **Citizen OTP (simulated)**: `123456`
- **Officer Login** (`/officer/login`): `officer@janaseva.example` / `Officer@123`
- **Super Admin Login** (`/admin/login`): check `frontend/src/demo/users.ts` for configured local admin demo credentials.

### Production Backend Requirements
For real-world deployment, the following capabilities require a secure shared backend:
- Verified cross-device citizen identity and OTP/SSO authentication
- Encrypted confidential storage for protected whistleblower and minor/student reports
- Server-side access control preventing reported offices/institutions from viewing or closing cases filed against them
- Official SMS, email, and push notification delivery to authorities
- Server-side media storage (S3/GCS/Cloud Storage) and live AI/ML classification pipelines

---

## Disclaimer

JANASEVA AI is an independent civic technology prototype built for demonstration and competition purposes. It does not claim official affiliation with any government department.
