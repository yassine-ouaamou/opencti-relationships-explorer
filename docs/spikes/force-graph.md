# Spike: react-force-graph-2d (issue #30)

Throw-away code lives on branch `claude/issue-30-spike-force-graph` (`src/spike/ForceSpike.tsx`, reached with `?spike=force`). It is not meant to be merged. Measured in headless Chromium, 1500x900, pixel ratio 2.

| # | Question | Answer |
|---|---|---|
| 1 | Install and build | OpenCTI uses `react-force-graph-2d` 1.29.3 with React 19.3.1 and Vite 8.4.2, the same as ours. It installed with no peer warning. Lint, typecheck, build and the 127 unit tests pass. |
| 2 | Fixed layout | Works. Every node pinned (`fx`/`fy`), `cooldownTicks=0`: same picture each time, for the star (37 nodes) and the FIMI slots. Caveat: `zoomToFit` called before the canvas had its size cut off the FIMI view; fit must run after sizing. |
| 3 | Painting | Ring, 20% tint, vector icon and label under the node all work and are sharp at 2x. The icon is our MUI icon rendered once with `renderToStaticMarkup`, its `<path d>` drawn with `Path2D` (the same technique OpenCTI uses). Default links are not enough: lines run centre to centre (the arrow is not at the ring), every link has the same curve, no link labels, links to a group box end at its centre. A custom link painter is needed (OpenCTI also replaces link painting; its painter file is 555 lines). Labels under nodes collide when neighbors are close (needs decluttering). |
| 4 | Interaction | Clicking a node on the canvas selects it (checked: Intrusion Set). Clicking the background does nothing. Hover works. Hit areas are ours to define. |
| 5 | Testing | Playwright cannot click a visually hidden 1px list (the canvas intercepts the click), but `focus()` + Enter works, and that is also the real keyboard path. Screenshot stability across runs and jsdom behaviour were not tested; expect a canvas mock in unit tests. |
| 6 | Accessibility | A visually hidden button list is operable by keyboard. axe was not run on the spike page. |
| 7 | Size and speed | Bundle +384 kB raw, +125 kB gzip (704 kB to 1,089 kB; 213 kB to 338 kB gzip). Removing reactflow later wins part back (not measured). Largest star: 62 nodes (Infrastructure). Paint time during wheel zoom: median 0.7 ms, p95 1.9 ms, max 2.5 ms. |

## Recommendation: go, with these changes to the plan of #26
1. Write our own link painter first (trim at the ring, curve only parallel links, arrowheads, labels with level of detail and decluttering). It is the largest piece.
2. Paint group boxes in `onRenderFramePre`, not as pinned nodes.
3. Fit the view after the canvas is sized.
4. Visually hidden list with keyboard support, and an e2e helper that uses focus + Enter.
5. Canvas mock for unit tests; run axe and a screenshot-stability check in phase 1, before anything else is built on top.
6. Accept the +125 kB gzip cost.
