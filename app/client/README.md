# `app/client/` — React UI

Vite + React 18 + TypeScript + Tailwind 3. Tabbed SPA; no router library — `App.tsx` switches pages off a `Tab` union from `NavBar.tsx`.

## Layout

```
src/
├── App.tsx              Tab state + page switch
├── main.tsx             React root
├── index.css            Tailwind directives
├── types.ts             UI-side type aliases (mirrors schemas/ where needed)
├── components/          Reusable primitives — Spinner, Badge, EmptyState, NavBar
└── pages/               One file per tab (see ../README.md for the page ↔ API ↔ schema map)
```

## Conventions

- **State:** local `useState` + fetch-on-mount. No Redux/Zustand/React Query yet — add only when a real cross-page sync need appears.
- **Data flow:** pages fetch from `/api/*`, validate shape implicitly via the TypeScript types in `types.ts` (which mirror the Zod schemas in `../../schemas/`). If you add a new API call, update `types.ts` too.
- **Styling:** Tailwind utility classes inline. Page chrome uses `bg-slate-50` background, white cards, slate-700 text. Severity colors live on `Badge` (red = critical, amber = warning, blue = info) — match the report convention from [../../CLAUDE.md](../../CLAUDE.md) §Output & Coverage Reporting.
- **Empty / loading states:** always render `<Spinner />` while fetching and `<EmptyState />` when a list returns zero items. Never show a blank page.

## Adding a new page

1. Create `src/pages/MyPage.tsx`, export a named component.
2. Extend the `Tab` union in `components/NavBar.tsx` and add the tab button.
3. Wire the page into `App.tsx`.
4. Update the page ↔ API ↔ schema table in [../README.md](../README.md).

## Build

`npm run dev` (Vite dev server) or `npm run build` (output to `../../dist/client/`, served by Express in production).
