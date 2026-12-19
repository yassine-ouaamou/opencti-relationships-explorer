# 0006: Draw the graph on a canvas with react-force-graph-2d

Decision: the graph is drawn on a 2D canvas with `react-force-graph-2d` (exact version pinned), not with reactflow. Reactflow was removed after one release as `?renderer=flow` (issue #37).
Why: OpenCTI draws its graphs the same way, so the look and the code can move to OpenCTI later; a canvas stays fast on the largest star (62 nodes painted in under 2 ms); links, arrowheads, labels, focus and hover are ours to control (spike, issue #30).
How: `src/core` and `buildGraph` / `buildUseCaseGraph` do not change. Nodes are pinned where our layout puts them and the simulation does not run. Painters are pure functions tested against a recording context (`src/ui/canvas`). A visually hidden list of buttons mirrors the canvas for keyboard and screen readers.
Consequence: no DOM nodes per type, so tests click through `data-positions` or the hidden list. Screenshots are the main guard for the look. Bundle: 1,095 kB to 962 kB (298 kB gzip).
