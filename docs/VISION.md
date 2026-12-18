# OpenCTI Relationship Explorer: Vision

Status: draft, locked before any code. Change by editing this file in a PR.

## Purpose

Pick any OpenCTI entity type and see every relationship the platform allows,
in and out, with an explanation of each. Trust the data: it comes straight
from OpenCTI source, never from hand edits.

## Users

- CTI analyst: "Can Malware link to Sector?"
- OpenCTI admin / connector developer: "Which links are allowed here?"
- Learner: "How does STIX fit into OpenCTI?"

## v1 scope

- Entity view: graph plus text list of incoming and outgoing links.
- Matrix view: type x type grid showing allowed links.
- Explain each link: label, STIX core vs OpenCTI-only, short description.
- "Who touches this type": every entity linked to or from a type, by any relationship (not only `targets`).
- Search and filter (entities / observables). State lives in the URL (shareable).
- Static site, modular code (not one file), hosted on GitHub Pages.

## Later (not v1)

Filter by link type, path finder, export (PNG/SVG/JSON/Markdown), version picker and diff, live data from a running OpenCTI.

## Out of scope

Login, backend, editing OpenCTI data, mobile-first layout.

## Architecture

Goal: moving this app into OpenCTI as a page must be the easiest possible.
Mirror the OpenCTI stack: React 19, TypeScript (strict), Vite, Vitest, Playwright, `@filigran/design-system` first (MUI only as fallback, gaps recorded), `reactflow` for graphs. No Relay in v1.

```
core/  pure TypeScript, no React. Schema types, SchemaSource interface, queries
       (neighbors, matrix, reverse lookup). Unit tested alone.
data/  v1: schema.json snapshot.  Inside OpenCTI later: GraphQL adapter
       over `schemaRelationsTypesMapping`.
ui/    React pages. Take data through the SchemaSource interface.
```

Migration into OpenCTI = replace the data adapter, mount `ui/` as a route.

## Data pipeline

1. Script reads `stixCoreRelationshipsMapping` from OpenCTI `main`
   (`opencti-graphql/src/database/stix.ts`), resolving constants with the TypeScript compiler API (not regex).
2. Writes `schema.json`: links, link type (`builtin` / `new` / `extended`), entities, labels, plus OpenCTI commit SHA and date.
3. Data tests: no dangling names, no duplicates, observable wildcard keys expanded, every entity has an icon.
4. Weekly sync job opens a PR when the data changed.

## CI/CD

| Part | When | Does |
|---|---|---|
| Check | every PR | typecheck, lint, unit tests, data checks, build, Playwright |
| Sync | weekly + manual | refresh `schema.json`, open PR if changed |
| Deploy | merge to `main` | build, publish to GitHub Pages |

`main` is protected; Check must pass; Deploy never runs on red.

## Build order

1. Tooling, CI, empty page on Pages
2. Extract script, `schema.json`, data tests
3. `core/` queries with tests
4. Entity view
5. Matrix view
6. "Who touches this" view, URL state, search
7. Playwright flows, polish

## Risks to check early

- Extraction from `stix.ts` (large, many imported constants): spike first.
- Design system gaps: fall back to MUI, record each gap.
- Link explanations: OpenCTI has labels only; descriptions are written by us.
