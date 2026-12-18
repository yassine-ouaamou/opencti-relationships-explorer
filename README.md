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

## Refreshing the schema (by hand)

```bash
git clone --depth 1 https://github.com/OpenCTI-Platform/opencti.git /tmp/opencti
SHA=$(git -C /tmp/opencti rev-parse --short HEAD)
node scripts/extract-schema.ts /tmp/opencti/opencti-platform/opencti-graphql/src "$SHA"
```

This rewrites `src/data/schema.json`. The script only reads OpenCTI source; it never runs it.
