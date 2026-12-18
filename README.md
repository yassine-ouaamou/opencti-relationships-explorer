# OpenCTI Relationship Explorer

Interactive map of which OpenCTI entity and observable types can be linked, and how.
See `docs/VISION.md` for the plan and `docs/decisions/` for decisions.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run check` | Lint, typecheck, unit tests, build (same as CI) |
| `npm test` | Unit tests (Vitest) |
| `npm run e2e` | End-to-end tests (Playwright). Set `CHROMIUM_PATH` to use a preinstalled Chromium |

## Layout

- `src/core/` pure TypeScript: queries over the schema. No React, no UI imports (enforced by lint).
- `src/data/` the schema snapshot and its loader.
- `src/ui/` React components.
- `scripts/` extraction from OpenCTI source (run by hand).
- `legacy/` the old app, kept until the new one is live.
