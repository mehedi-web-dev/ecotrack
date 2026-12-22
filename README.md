# EcoTrack Client

EcoTrack is a smart waste management and recycling platform connecting households and businesses with verified field operators and administrators. This repository contains the Next.js frontend application (`ecotrack-client`).

## Live Deployment

- **Frontend (Vercel):** https://ecotrack-five-kohl.vercel.app
- **Backend API (Vercel):** https://ecotrack-server-nine.vercel.app

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **UI:** React 19, TypeScript, Tailwind CSS v4
- **Authentication:** Better Auth (`better-auth/react` with HttpOnly session cookies + JWT Bearer tokens for Express API requests)
- **Integrations (via backend API):** Stripe Checkout, Cloudinary image uploads, Google Gemini AI recycling assistant

## Key Features

### Public Website
- **Homepage (`/`):** Hero banner, dynamic waste categories (`GET /api/categories`), Why Choose Us, 5-step collection workflow, Recycling Awareness, Services overview, and CTA sections.
- **About (`/about`):** Platform overview, mission and vision, environmental impact, and collection process.
- **Services (`/services`) & Waste Categories (`/waste-categories`):** Dynamic waste stream catalog with accepted examples, per-kg pricing, detail modal, and Request Pickup CTAs.
- **Authentication (`/login`, `/register`, `/auth/callback`):** Email/password sign-in, customer registration with required phone validation, Google OAuth, and role-based redirects.

### Customer Portal (`/dashboard`)
- Overview dashboard with 6 KPI cards, status distribution chart, and recent requests (`GET /api/collections/my/stats`).
- Multi-step pickup request form (`/dashboard/request-pickup`) with category selection, service areas, scheduling, and optional Cloudinary image upload.
- Request history (`/dashboard/requests`) and request details (`/dashboard/requests/[id]`) with status timeline, cancellation, Stripe Checkout payment, and recycling weight breakdown (`GET /api/collections/my/:id/recycling`).
- Payment history (`/dashboard/payments`) and Stripe return verification (`/dashboard/customer/payments/success`, `/dashboard/customer/payments/cancel`).
- Profile management (`/dashboard/profile`) with name, phone number, and Cloudinary avatar upload.

### Operator Portal (`/operator/dashboard`)
- Operator analytics dashboard with KPI cards, monthly collection trends, category collected weight chart, and status breakdown.
- Assigned pickup management (`/operator/requests`, `/operator/requests/[id]`) to schedule pickups, record actual collected weights, and upload collection proof.
- Recycling processing (`/operator/recycling`) to enter recyclable and non-recyclable weight breakdowns and processing notes.
- Profile management (`/operator/profile`).

### Admin Portal (`/admin/dashboard`)
- Platform analytics dashboard with KPI cards, status distribution, monthly trends (including confirmed paid revenue), category breakdown, service area statistics, and payment statistics.
- Collection request management (`/admin/collections`, `/admin/collections/[id]`) for approval, rejection, and operator assignment/reassignment.
- Waste category management (`/admin/categories`), service area management (`/admin/areas`), operator management (`/admin/operators`), recycling oversight (`/admin/recycling`), and profile management (`/admin/profile`).

### Shared Features
- In-app notification bell and `/notifications` page across Customer, Operator, and Admin shells.
- Floating Gemini AI Recycling Assistant (`POST /api/chatbot`).
- Custom error pages (`404`, `500`, `/unauthorized`, `/forbidden`).

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and set the backend API URL:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5000
   ```
   *(If your environment uses `NEXT_PUBLIC_SERVER_BASE_URL`, the client also supports it as a fallback.)*

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000 in your browser.

## Backend Connection

- Public and authenticated REST requests go to `NEXT_PUBLIC_API_URL` (or `NEXT_PUBLIC_SERVER_BASE_URL`) via `src/lib/auth.ts` (`apiFetch`), attaching `credentials: "include"` and a Better Auth JWT `Authorization: Bearer <token>` header.
- `/api/auth/:path*` is rewritten in `next.config.ts` to `${apiUrl}/api/auth/:path*` so Better Auth session cookies remain same-origin in production.

## Verification Commands

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Deploying to Vercel

1. Import the `ecotrack` repository into Vercel.
2. Set the **Environment Variable** in Vercel Project Settings:
   - `NEXT_PUBLIC_API_URL` = `https://ecotrack-server-nine.vercel.app` (no trailing slash)
3. Deploy from `main`. Never expose backend secrets (`BETTER_AUTH_SECRET`, `STRIPE_SECRET_KEY`, `GEMINI_API_KEY`, `CLOUDINARY_API_SECRET`, or database credentials) in client environment variables.
