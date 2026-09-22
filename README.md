# CampusCash

CampusCash is a full-stack campus commerce and student opportunity platform built for the Indian education ecosystem. It connects students, colleges, brands, and internal ops teams in one workflow: discover courses, apply to colleges, claim verified admission benefits, participate in creator campaigns, and manage wallet payouts in a secure, audit-friendly flow.

The project is designed as a working MVP demo with role-based portals, seeded data for demo personas, and an Express + React + SQLite architecture.

## Overview

CampusCash supports four core user roles:

- Student: discover programs, submit applications, verify enrollment, claim benefits, apply to campaigns, upload deliverables, and manage wallet transactions.
- Institute Admin: review student applications, verify admission proof, approve or reject benefit claims, and manage institute agreements.
- Brand Manager: create campaigns, review creator applications, and approve submissions with ASCI-style disclosure checks.
- Super Admin: audit benefit claims, approve payouts, and monitor operations/compliance workflows.

## Product Goals

- Streamline student discovery and enrollment workflows for partner colleges.
- Enable transparent benefit claims tied to verified admissions.
- Provide a compliant creator marketplace with brand campaign management.
- Maintain auditable wallet and ledger operations for student payouts.
- Demonstrate a feature-complete MVP with real data flows in a single codebase.

## Tech Stack

- Frontend: React 19, TypeScript, Webpack, Tailwind CSS
- Backend: Node.js, Express, TypeScript
- Database: SQLite via LibSQL + Drizzle ORM
- File handling: Multer for uploads
- Security: PII encryption utilities for sensitive fields such as PAN data

## Architecture

This repository combines a client app and a server app in one workspace:

- `src/` contains the React frontend and UI components.
- `server/` contains the Express API, DB layer, routes, and seed data.
- `uploads/` stores uploaded files such as proof documents and ID evidence.
- `dist/` is generated for production builds.

The backend exposes API routes under `/api`, while the frontend dev server runs on a different port and proxies requests to the API server.

## Core Features

### Student Experience

- Role-based dashboard switching
- Course and college discovery
- Application submission and proof upload
- Admission benefit claim flow
- Wallet overview with ledger history
- Creator campaign applications and deliverable submissions
- Compliance-aware disclosure validation for sponsored content

### Institute Portal

- View applications for the college
- Review admissions and proof documents
- Approve or reject benefit claims
- Manage institute agreements and college course information

### Brand Portal

- Create and manage campaigns
- Review campaign applications from student creators
- Approve or reject creator deliverables
- Enforce branded content disclosure requirements

### Super Admin Portal

- Review audited benefit claims
- Credit funds to student wallets using double-entry ledger logic
- Validate payouts and monitor transaction flows

## Demo Personas

The app includes demo persona switching for testing the platform quickly:

- Student
- Institute Admin
- Brand Manager
- Super Admin

This is handled through the auth flow and `switch-persona` API, which allows immediate simulation of different roles without a full auth system.

## Project Structure

```text
.
├── index.html
├── package.json
├── README.md
├── tailwind.config.js
├── webpack.config.js
├── server/
│   ├── index.ts
│   ├── db/
│   │   ├── index.ts
│   │   ├── schema.ts
│   │   └── seed.ts
│   ├── middleware/
│   │   └── multer.ts
│   ├── routes/
│   │   ├── admin.ts
│   │   ├── applications.ts
│   │   ├── auth.ts
│   │   ├── benefitClaims.ts
│   │   ├── campaigns.ts
│   │   ├── colleges.ts
│   │   ├── deliverables.ts
│   │   └── wallet.ts
│   └── services/
│       └── piiEncryption.ts
├── src/
│   ├── api.ts
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   ├── types.ts
│   └── components/
│       ├── AuthModal.tsx
│       ├── BrandPortal.tsx
│       ├── ComplianceModal.tsx
│       ├── InstitutePortal.tsx
│       ├── Navbar.tsx
│       ├── PaymentsPage.tsx
│       ├── ProtectedRoute.tsx
│       ├── PublicHome.tsx
│       ├── SignOutModal.tsx
│       ├── StudentDashboard.tsx
│       └── SuperAdminPortal.tsx
├── uploads/
└── dist/
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm
- A terminal with access to the project folder

### Install dependencies

```bash
npm install
```

### Start the application

Start the backend API:

```bash
npm run dev:server
```

Start the frontend in a second terminal:

```bash
npm run dev:client
```

The app will be available at:

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

### Seed the database

The server seeds the SQLite database on startup, but you can also run it explicitly:

```bash
npm run seed
```

## Available Scripts

```bash
npm run dev:server     # start Express API
npm run dev:client     # start webpack dev server
npm run build:client   # build frontend bundle
npm run build:server   # compile backend TypeScript
npm run build          # current production build entry for client
npm run start          # run server directly with tsx
npm run seed           # initialize demo data
```

## Environment and Security Notes

- The app uses a default encryption key for PII in the development setup.
- Sensitive values such as PAN details are masked in the UI and encrypted before storage.
- Uploaded files are served from the `uploads` directory.

For production use, configure a secure environment variable such as `PII_ENCRYPTION_KEY` instead of relying on the default demo-secret value.

## API Overview

The backend exposes several core route groups:

- `/api/auth` — login, sign-up, persona switching, KYC verification
- `/api/applications` — application creation and review
- `/api/benefit-claims` — benefit tracking and admin audit flow
- `/api/campaigns` — campaign management and applications
- `/api/deliverables` — upload and review of creator content
- `/api/wallet` — wallet summary and ledger history
- `/api/admin` — admin operations and reporting
- `/api/health` — server health check

## Data Model Highlights

The schema includes entities for:

- `users`
- `student_profiles`
- `colleges`
- `courses`
- `institute_agreements`
- `applications`
- `admission_benefit_claims`
- `brands`
- `campaigns`
- `campaign_applications`
- `creator_deliverables`
- `wallets`
- `ledger_entries`
- `bank_accounts`
- `payout_requests`
- `audit_logs`

## Notes on MVP Scope

This project is a polished MVP/demo implementation rather than a production-grade fintech or compliance platform. It demonstrates the core product workflow, including modern UI, role-based portals, wallet ledger logic, and business-process simulation for admissions, campaigns, and payouts.

## License

This project is provided as a demo application for educational and product-prototype purposes.

## Suggested Next Steps

- Add real authentication with sessions or JWT
- Move from SQLite to a production relational database
- Add validation and rate limiting for APIs
- Add bank payout integration and compliance automation
- Expand analytics and reporting dashboards
- Introduce real document storage and secure file hosting

## Summary

CampusCash is a functional MVP that shows how a student-first platform can unify education access, micro-creator commerce, and wallet-based payout management in one system. It is ideal for product demos, investors, and internal technical walkthroughs.
