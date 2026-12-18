# 0003: Three layers: core, data, ui

Decision: `core/` is pure TypeScript (no React); `data/` implements a `SchemaSource` interface; `ui/` consumes it.
Why: migration into OpenCTI swaps only the data adapter (GraphQL `schemaRelationsTypesMapping`). Core logic stays unit tested alone.
