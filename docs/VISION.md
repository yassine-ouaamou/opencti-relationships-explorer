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

- **All observables included** (every SCO and extended SCO type), with their links to other observables (e.g. Domain-Name to IPv4-Addr) and to entities (e.g. Indicator based-on, IPv4-Addr located-at Country). Same weight as entities in every view, the matrix and search.
- Entity view: graph plus text list of incoming and outgoing links.
- Matrix view: type x type grid showing allowed links.
- Explain each link: label, STIX core vs OpenCTI-only, short description.
- "Who touches this type": every entity linked to or from a type, by any relationship (not only `targets`).
- Search and filter (entities / observables). State lives in the URL (shareable).
- Static site, modular code (not one file), hosted on GitHub Pages.

## Later (not v1)

**Use-case views (designed for now, built after v1):** click a use case, for example FIMI / disinformation, and see only the entity types tied to it and the possible links between them. Use cases are a small curated file (`usecases.json`: id, name, description, entity types), kept apart from `schema.json`. The view is the sub-graph of those types plus every allowed link among them. A data test fails if a use case names a type that does not exist. Candidate use cases: FIMI / disinformation, ransomware, vulnerability management, phishing, infrastructure tracking.

**Backlog: optional grouping by type in Explore.** Explore does not group entities in boxes by default. Grouped boxes matter mainly in use-case views. Later, add a toggle to turn grouping on in Explore (for example Threats, Victimology), reusing the same fixed groups.

Other later ideas: filter by link type, path finder, export (PNG/SVG/JSON/Markdown), version picker and diff, live data from a running OpenCTI.

## Out of scope

Login, backend, editing OpenCTI data, mobile-first layout.

## Architecture

Goal: moving this app into OpenCTI as a page must be the easiest possible.
Mirror the OpenCTI stack: React 19, TypeScript (strict), Vite, Vitest, Playwright, `@filigran/design-system` first (MUI only as fallback, gaps recorded), `react-force-graph-2d` (canvas) for graphs, as OpenCTI does. No Relay in v1.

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
   Observable-to-observable and observable-to-entity links live in the same table, including wildcard keys (`Stix-Cyber-Observable_X`) that must be expanded. A second family, "ref" relationships (`schema/stixRefRelationship.ts`, `schema-relationsRef.ts`), is read as well, and the spike must confirm which ref links matter for observables.
2. Writes `schema.json`: links, link type (`builtin` / `new` / `extended`), entities, labels, plus OpenCTI commit SHA and date.
3. Data tests: no dangling names, no duplicates, observable wildcard keys expanded, every entity has an icon, every observable type is present and has at least one link (or sits in an explicit exceptions list), and every use-case entity exists.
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

- Observable coverage: wildcard expansion and ref links are the easiest place to miss data. Spike must list every observable type and its links and compare with OpenCTI.
- Extraction from `stix.ts` (large, many imported constants): spike first.
- Design system gaps: fall back to MUI, record each gap.
- Link explanations: OpenCTI has labels only; descriptions are written by us.

## Decisions from mock-up 2

- **Grouped boxes: use-case views first.** Use-case views use fixed category boxes in fixed slots (Explore grouping is a backlog toggle, see Later): Techniques (top), Threats (left), Arsenal (center), Observations (right), Targets (bottom), Other (unframed), Containers (strip along the bottom). Groups are a fixed set, derived from OpenCTI navigation.
- **Use cases are hand-written** (see ADR 0005). First one: FIMI, from the user's diagram. Others (Ransomware, Phishing, Vulnerability management) are still to write.
- **Edges.** Solid = standalone relationship. Dashed = nested reference stored inside an object (`language_refs`, `objects`), labeled "(nested)". Label sits on the line. Self-relationships are small loops. Amber `?` = not found in schema data.
- **Containers.** Report, Grouping, Incident Response, RFI, RFT are drawn in the Containers strip, linked by one dashed "contains (objects)" edge. Note, Opinion, Observed-Data, Task are real containers but flagged `hidden` in a small display file and left out of the visual, with a footnote.
- **Nested refs are included** in the data and drawn.
- **Icons.** Real app uses OpenCTI's own icon mapping (`ItemIcon`, `filigran-icon`). A CI test lists types without an icon. Known gaps: generic observables, Language, Note, Opinion, Observed-Data, Task. Origin and license of the old `v2/icons` SVGs are unverified.
- **No type collapsing.** Sub-types stay separate: Threat Actor, Threat Actor Group and Threat Actor Individual are three nodes; same for Location and its sub-types. The FIMI diagram uses only parent types, so those links need review against the sub-types when the use case is written.

## Decisions made while building v1

- **Icons mirror OpenCTI.** MUI icons plus mdi-material-ui, as OpenCTI does. OpenCTI draws every observable with one hexagon, so v1 does too. Distinct observable icons are issue #23 (later). A test lists types that fall back to a generic icon.
- **`related-to` (and `revoked-by`) are not modelled.** They are generic any-to-any links, so they would turn every star into a hairball. Removed completely (issue #25): no switch, no `generic` URL param, not in `schema.json`.
- **Old app lives in `legacy/`**, untouched.
- **Filigran design system not adopted yet.** It needs a Tailwind v4 pipeline. v1 uses MUI with a dark theme using FDS token values. Tracked in issue #22.
- **Schema extraction** reads OpenCTI source with the TypeScript compiler API (`scripts/extract-schema.ts`, tested on fixtures). Result in `src/data/schema.json` with the OpenCTI commit it came from. Refresh is manual for now (README). No GraphQL adapter and no weekly sync PR in v1.
- **`Feedback` is hidden** from the containers strip, like Note, Opinion, Observed-Data and Task.
- **Link descriptions are drafts** (`src/data/descriptions.ts`). The owner must review them.
- **FIMI finding:** OpenCTI has `Channel uses Language`. There is no `language_refs` reference in the extracted commit, unlike the diagram. FIMI uses `uses`.
- **Use-case view (issue #1)** is live: fixed group boxes, sub-types as separate nodes, links checked against the schema. A link missing from the schema is drawn dashed with `?` and listed under "to check". Group-level links (`@threats uses @techniques`) draw one edge between boxes.
- **Matrix view removed** (user decision).
- **Tests:** unit and component (Vitest, jsdom), end-to-end and accessibility (Playwright, axe). CI runs lint, typecheck, unit tests and build. `deploy.yml` publishes `dist` to GitHub Pages (set Pages source to "GitHub Actions" once).
- **Graph renderer (issues #26, #37):** the graph is drawn on a canvas with `react-force-graph-2d` 1.29.3, the library OpenCTI uses. Our own layout pins every node, the force simulation does not run. Reactflow was removed after one release as a fallback. Bundle size went from 1,095 kB (340 kB gzip) with both libraries to 962 kB (298 kB gzip) with the canvas only. See `docs/decisions/0006-canvas-graph-renderer.md`.
