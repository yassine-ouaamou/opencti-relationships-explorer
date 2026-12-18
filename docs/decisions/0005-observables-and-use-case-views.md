# 0005: Observables are first class; use-case views are planned

Decision: all observable types and their links (observable-observable, observable-entity) are part of v1. Use-case views (for example FIMI) come after v1, driven by a curated `usecases.json` separate from the generated `schema.json`.
Why: the old app under-covered observables; use cases are the way analysts actually think.
Consequence: use cases are the one hand-kept data file, so a test checks them against the schema. The sub-graph for a use case is derived (types plus allowed links among them), never drawn by hand.
