# EcoTrack – Smart Waste Collection & Recycling Platform

A full-stack smart waste collection and recycling platform designed to simplify waste management, streamline collection operations, and encourage sustainable recycling practices.

## Live Application

- **Frontend:** https://ecotrack-five-kohl.vercel.app/
- **Backend:** https://ecotrack-server-nine.vercel.app/

## Overview

EcoTrack connects customers, waste collection operators, and administrators through a centralized waste management platform.

Customers can request waste collection, track their requests, make payments, and view recycling summaries. Operators manage assigned collections, schedule pickups, record actual waste quantities, and process recyclable materials. Administrators manage platform operations, users, categories, service areas, and analytics.

## Features

### Customer
- Secure registration and authentication.
- Google Sign-In.
- Create and track waste collection requests.
- Multi-category waste selection.
- Collection scheduling and status tracking.
- Stripe payment integration.
- Payment history.
- Recycling weight breakdown and summaries.
- Profile management.
- In-app notifications.

### Operator
- Assigned collection management.
- Pickup scheduling.
- Actual waste weight recording.
- Collection proof image uploads.
- Automatic final fee calculation.
- Recyclable and non-recyclable weight recording.
- Collection analytics.
- Profile management.

### Admin
- Waste category management.
- Service area management.
- Operator account management.
- Collection approval and assignment.
- Recycling management.
- Dashboard analytics.
- Payment and collection statistics.
- In-app notifications.

### AI Recycling Assistant
- Waste sorting guidance.
- Recycling recommendations.
- Waste reduction tips.
- EcoTrack platform navigation assistance.

## Technology Stack

- Next.js (App Router)
- React
- TypeScript
- Tailwind CSS
- Better Auth
- Node.js
- Express.js
- MongoDB
- Stripe
- Google Gemini API
- Cloudinary
- Vercel

## Local Development

### Requirements

- Node.js
- npm
- Access to a configured EcoTrack backend

### Installation

Clone the repository:

```bash
git clone https://github.com/mehedi-web-dev/ecotrack.git
cd ecotrack
```

Install dependencies:

```bash
npm install
```

Create your local environment file:

```bash
cp .env.example .env.local
```

Configure the required environment variables using your own authorized development configuration. Never commit actual credentials.

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## Available Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## Security

- Role-based dashboard access.
- Protected frontend routes.
- Authenticated API communication.
- Secure payment flow through backend verification.
- No secret credentials stored in frontend source code.
- Input validation and controlled image uploads.

## Project Structure

```text
ecotrack/
├── public/
├── src/
│   ├── app/
│   ├── components/
│   ├── lib/
│   └── ...
├── .env.example
├── next.config.ts
├── package.json
└── README.md
```

## Backend Repository

https://github.com/mehedi-web-dev/ecotrack-server

## License

Developed as an educational full-stack web development project.
