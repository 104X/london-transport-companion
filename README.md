# London Transit Companion

London Transit Companion is an independent, mobile-first London journey planner built with Next.js 15, TypeScript, Tailwind CSS, React Query, Zod, Lucide, Framer Motion, and Leaflet. It uses the TfL Unified API through server-side proxy routes and includes local mock data so the app still works without a configured API key.

## Features

- Journey planning with origin/destination autocomplete
- Nearby stop search and stop detail lookup
- Live arrivals boards with auto-refresh
- Network status across key London transport modes
- Session-only saved and recent places
- Stop and journey maps
- Light and dark mode
- Friendly loading, empty, and error states

## Stack

- Next.js 15 App Router
- TypeScript with strict settings
- Tailwind CSS
- React Query
- Zod
- Lucide React
- Leaflet with React Leaflet
- Framer Motion
- Vitest for basic utility and normalization tests

## Project Structure

```text
app/
  api/tfl/...
  page.tsx
  stops/page.tsx
  status/page.tsx
  saved/page.tsx
components/
  maps/
  ui/
hooks/
lib/
  tfl/
  utils/
tests/
types/
```

## TfL API Usage

The app centralizes TfL requests in `lib/tfl/client.ts` and normalizes responses in `lib/tfl/normalizers.ts`.

Endpoints used:

- `GET /Journey/JourneyResults/{from}/to/{to}`
- `GET /StopPoint/Search/{query}`
- `GET /StopPoint`
- `GET /StopPoint/{id}`
- `GET /StopPoint/{id}/Arrivals`
- `GET /StopPoint/{id}/Route`
- `GET /Line/Mode/{modes}/Status`

## Environment Variables

Create a local `.env.local` file:

```bash
TFL_APP_KEY=your_tfl_app_key_here
NEXT_PUBLIC_MAP_STYLE_URL=
```

Notes:

- `TFL_APP_KEY` is read only on the server.
- Browser code calls local Next.js route handlers under `app/api/tfl/*`.
- Those handlers append `app_key` server-side and return normalized JSON.
- If `TFL_APP_KEY` is missing, the app uses local fallback data for development.

## Development

Install dependencies:

```bash
npm install
```

Run the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification

Type check:

```bash
npm run check
```

Run tests:

```bash
npm test
```

Create a production build:

```bash
npm run build
```

## Notes

- This project does not use official TfL branding, logos, or claim official status.
- Session saves are stored in browser session storage only.
- The footer includes the required open-data attribution.
# london-transport-companion
