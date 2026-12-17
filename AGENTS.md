# EcoTrack (`ecotrack`)

Next.js App Router application bootstrapped with Create Next App.

## Tech Stack

- **Framework:** Next.js `16.5.2` (App Router, `src/app/`), React `19.3.1`
- **Compiler & Bundler:** React Compiler (`reactCompiler: true` in `next.config.ts`) + Turbopack (`@tailwindcss/turbopack`)
- **Styling:** Tailwind CSS v4 (`@import "tailwindcss";` and `@theme inline` in `src/app/globals.css`), Geist & Geist Mono fonts via `next/font/google`
- **Language:** TypeScript (`strict: true`, path alias `@/*` -> `./src/*`)
- **Linting:** ESLint 10 flat config (`eslint.config.mjs`) with `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`

## Commands

```bash
npm run dev     # Start Next.js development server
npm run build   # Production build
npm run start   # Start production server
npm run lint    # Run ESLint
```

## Project Structure

- `src/app/` — App Router pages, layouts, global styles (`layout.tsx`, `page.tsx`, `globals.css`, `favicon.ico`)
- `public/` — Static assets served from `/`
- `next.config.ts` — Next.js configuration (React Compiler + Turbopack CSS loader)
- `tsconfig.json` — TypeScript configuration (`@/*` alias to `./src/*`)
- `eslint.config.mjs` — ESLint flat config

## Conventions

- Use the `@/*` path alias for imports from `src/`.
- Follow Next.js App Router conventions (Server Components by default; add `"use client"` only when client interactivity or browser APIs are needed).
- Keep `tsconfig.json` strictness intact; run `npm run lint` and `npm run build` to verify changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
