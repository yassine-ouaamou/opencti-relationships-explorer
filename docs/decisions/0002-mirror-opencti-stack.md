# 0002: Mirror the OpenCTI stack and design system

Decision: React 19, TypeScript strict, Vite, Vitest, Playwright, `@filigran/design-system` first with MUI fallback, `reactflow` for graphs (replaced by the canvas renderer, see 0006).
Why: the app should later become an OpenCTI page with minimal rewrite.
Consequence: no Cytoscape. Gaps in the design system are recorded, not hidden.
