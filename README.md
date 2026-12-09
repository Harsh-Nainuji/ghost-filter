# GhostFilter

A client-side job posting analysis and personal application-tracking tool that evaluates job descriptions and metadata for ghost-listing indicators, recruitment scam patterns, and posting quality.

**Live Demo:** https://ghost-filter-seven.vercel.app/

**Repository:** https://github.com/Harsh-Nainuji/ghost-filter

## What GhostFilter Does

GhostFilter runs deterministic TypeScript heuristics in your browser (no AI API keys or backend database required) to compute **three independent 0–100 scores** plus an **Evidence Coverage** indicator:

1. **Ghost Risk (0–100):** Evaluates reposting history, posting age, evergreen/talent-pool phrasing, heavy buzzwords without scope, aggregator-only application routes, and recruiter domain alignment.
2. **Scam Risk (0–100):** Flags upfront payment/fee demands, check-cashing or crypto transfer wording, premature PII requests, unrealistic guaranteed income claims, shortened URLs, and messaging-app recruitment channels.
3. **Job Quality (0–100):** Measures title clarity, description depth, concrete responsibilities, explicit qualifications, compensation disclosure, work arrangement, and employment type.

Every check is categorized under a **3-state evidence system**:
- **Positive Evidence**
- **Negative Evidence**
- **Unknown / Unverified** (missing inputs carry **zero penalty**)

### Additional Features

- **Duplicate & Reposted Job Detector:** Normalizes job title, company name, work arrangement, and description text into fingerprints and compares scans against saved history to surface exact duplicates, similar matches, detection dates, counts, and changed fields—without automatically increasing scam risk.
- **Company Verification Checklist:** An 8-item user-assisted checklist (website, official email, careers page, public presence, recruiter identity, contact info, upfront payments, and posting consistency) with per-item statuses, reference URLs, and notes saved locally.
- **Job Search Intelligence Dashboard (`/insights`):** Computes response rate, interview conversion rate, activity over time, and source comparison from saved records over 7d, 30d, 90d, or all-time windows while deduplicating repeated un-applied scans.
- **Application History & Backup (`/history`, `/settings`):** Track 11 application statuses, edit notes, filter/search records, and export or import validated JSON backups (safe merge or replace).
- **Guided 10-Step Walkthrough:** Interactive spotlight tutorial explaining scores, evidence states, verification, tracking, and limitations.

## Accuracy & Limitations

GhostFilter provides automated heuristic indicators based solely on the information you supply. It cannot confirm whether a job is genuine, whether a company is actively hiring, or whether a vacancy will be filled:
- A high Ghost Risk does not necessarily indicate a scam.
- A low Scam Risk does not guarantee a listing is legitimate.
- A high Job Quality score does not guarantee an active hiring budget.

Always verify employers and recruiters independently before sharing personal information or accepting an offer.

## Tech Stack

- **Framework:** Next.js 16 (App Router) & React 19
- **Language:** TypeScript 5
- **Styling & UI:** Tailwind CSS v4, Lucide React, Recharts
- **Client Storage:** Browser `localStorage` (`ghostfilter_jobs`, `ghostfilter_company_checks`, `ghostfilter_total_checks`, `ghostfilter_tutorial_seen`)
- **Hosting & Telemetry:** Vercel (`@vercel/analytics` in production builds for aggregate page/performance telemetry)

## Project Structure

```text
app/
  page.tsx            Dashboard homepage
  check/page.tsx      Job posting scanner & scan results
  history/page.tsx    Application history table, search, & filters
  company-check/      User-assisted company verification checklist
  insights/           Job search intelligence analytics & charts
  settings/           JSON backup export, import, & storage controls
  privacy/            Privacy Policy
  terms/              Terms & Conditions
components/           Reusable UI, charts, dialogs, & 10-step tutorial
lib/                  Parser, V2 engine, duplicate detector, checklist, analytics, storage
types/                Shared TypeScript definitions & helpers
scripts/              Regression test suite
```

## Running Locally

### Requirements

- Node.js 20 or newer
- npm

### Commands

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Build & Tests

```bash
npm run build
.\node_modules\.bin\jiti.cmd scripts/test-engine.ts
```

## Privacy Summary

- Pasted job descriptions, application notes, and company verification checklists stay in your browser `localStorage`.
- No AI API keys or backend database are used.
- Production builds include `@vercel/analytics` for aggregate page-view and Web Vitals telemetry.
- See `/privacy` and `/terms` in the app for full details.
