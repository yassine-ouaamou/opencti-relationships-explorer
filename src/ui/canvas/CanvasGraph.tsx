import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ForceGraph2D, { type ForceGraphMethods, type LinkObject, type NodeObject } from 'react-force-graph-2d';
import { Box, Button } from '@mui/material';
import { CenterFocusStrongOutlined } from '@mui/icons-material';
import { declutter, fanCurves, type Rect } from '../../core/geometry';
import type { Graph, GraphEdge, GraphNode } from '../graphModel';
import { tokens } from '../theme';
import { AccessibleList } from './AccessibleList';
import type { CardFacts } from './cardFacts';
import { GraphControls } from './GraphControls';
import { CARD_W, HoverCard } from './HoverCard';
import { keyInfo, shortcutFor } from '../shortcuts';
import { glyphFor } from './glyphs';
import { FADED_ALPHA, focusSet } from './focus';
import { FAN_STEP, labelRect, layoutLink, paintLabel, paintLink, paintLinkHit, type DrawnLink } from './linkPainter';
import { nodeRadius, paintHitArea, paintNode, paintStrip } from './painter';

interface N extends NodeObject { id: string; node: GraphNode }
interface L extends LinkObject<N> { id: string; edge: GraphEdge; curve: number }

/** Zoom at which every link label is shown, when the graph has many links. */
const LABEL_ZOOM = 1.1;
const LABELS_ALWAYS_MAX = 14;
/** A click this soon after a drag ended is part of the drag. */
const DRAG_CLICK_MS = 400;
/** The card appears after the pointer rests on a node, and stays a moment so the pointer can reach it. */
const CARD_DELAY_MS = 350;
const CARD_LINGER_MS = 250;
const CARD_H = 170;

/** What the hover card needs: the facts of a type and what its buttons do. No `onOpen` or `onExplain` hides that button. */
export interface CardSupport { facts: (id: string) => CardFacts | undefined; onOpen?: (id: string) => void; onExplain?: (id: string, link: string) => void; onPath?: (id: string) => void; pathLabel?: string }

interface Props { graph: Graph; center: string; centerLabel: string; onSelect: (type: string) => void; card?: CardSupport; /** Search results: when set, every other type fades. */ highlight?: ReadonlySet<string> | null; /** Ask the view to frame these types (a new `seq` is a new request). */ frame?: { ids: string[]; seq: number } | null; /** Height of the bar below the canvas, in px. */ bottom?: number; /** Use-case view: no "Center" button, nothing to select. */ fixed?: boolean }

/**
 * The graph on a canvas (react-force-graph-2d). Layout is ours: every node is pinned where `Graph` puts it and
 * the force simulation does not run, so the picture is the same each time. Links are plain lines for now.
 */
function Inner({ graph, center, centerLabel, onSelect, card, highlight, frame, bottom = 40, fixed }: Props) {
  const ref = useRef<ForceGraphMethods<N, L> | undefined>(undefined);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ready, setReady] = useState(false);
  const lastView = useRef('');
  const fitted = useRef(false);
  // The library can send a click right after a drag is released. A drag must only move the node, so that click is ignored.
  const dragEnd = useRef(-Infinity);
  const [hotLink, setHotLink] = useState<string | null>(null);
  const [hotNode, setHotNode] = useState<string | null>(null);
  const [keyNode, setKeyNode] = useState<string | null>(null);
  const [open, setOpen] = useState<{ id: string; x: number; y: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [pinned, setPinned] = useState<string | null>(null);
  const stopTimer = () => { clearTimeout(timer.current); timer.current = undefined; };
  const closeCard = () => { stopTimer(); setOpen(null); };
  // Where the node is inside the canvas box for the current pan and zoom, then the card beside it, kept inside the box.
  const showCard = (id: string) => {
    const g = ref.current, n = data.nodes.find((x) => x.id === id);
    if (!card || !g || !n || n.node.kind !== 'type') return;
    const k = g.zoom(), c = g.centerAt();
    const sx = ((n.x ?? 0) - c.x) * k + size.w / 2, sy = ((n.y ?? 0) - c.y) * k + size.h / 2;
    const gap = 80; // room for the node's own label
    const left = sx + gap + CARD_W > size.w ? sx - gap - CARD_W : sx + gap;
    setOpen({ id, x: Math.max(8, left), y: Math.min(Math.max(8, sy - 24), Math.max(8, size.h - CARD_H - 8)) });
  };
  const onHoverNode = (id: string | null) => {
    setHotNode(id);
    stopTimer();
    if (id) timer.current = setTimeout(() => showCard(id), CARD_DELAY_MS);
    else timer.current = setTimeout(() => setOpen(null), CARD_LINGER_MS);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  // Bring these types into view. One type: centre and zoom in (zoomToFit would zoom in as far as it can).
  const frameIds = (list: string[], ms = 400) => {
    const g = ref.current;
    const ids = new Set(list);
    const found = data.nodes.filter((x) => ids.has(x.id) && x.node.kind !== 'strip');
    if (!g || !found.length) return false;
    if (found.length === 1) { g.centerAt(found[0]!.x, found[0]!.y, ms); g.zoom(1.6, ms); return true; }
    g.zoomToFit(ms, 120, (n) => ids.has(n.id as string));
    return true;
  };
  // Frame the search results when asked (Enter in the search box).
  useEffect(() => { if (frame?.ids.length) frameIds(frame.ids); }, [frame]);
  // Focus: hover first, then the keyboard-focused button, then a pinned node (use-case view, where a click cannot navigate).
  const focusId = hotNode ?? keyNode ?? pinned;
  const focus = useMemo(() => (focusId ? focusSet(graph, focusId) : null), [graph, focusId]);
  const dimNode = (id: string, kind: string) => {
    if (kind === 'strip') return 1;
    if (highlight && !highlight.has(id)) return FADED_ALPHA;
    return focus && !focus.nodes.has(id) ? FADED_ALPHA : 1;
  };
  const dimEdge = (id: string, source?: string, target?: string) => {
    // With a search, a link stays when both its ends are results or the centre.
    if (highlight && source !== undefined && !((highlight.has(source) || source === center) && (highlight.has(target!) || target === center))) return FADED_ALPHA;
    return focus && !focus.edges.has(id) ? FADED_ALPHA : 1;
  };
  // Shortcuts: Esc clears, F fits, ? opens the list. `/` belongs to the search box. Ignored while typing in a field.
  const actions = useRef<{ fit: () => void }>({ fit: () => undefined });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const a = shortcutFor(keyInfo(e));
      if (a === 'clear') { setPinned(null); setHotNode(null); closeCard(); }
      else if (a === 'fit') actions.current.fit();
      else if (a === 'help') { e.preventDefault(); setHelpOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const [helpOpen, setHelpOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  useEffect(() => {
    const sync = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  const toggleFullscreen = () => {
    const target = box.current?.parentElement;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void target?.requestFullscreen?.();
  };
  const zoomBy = (k: number) => { const g = ref.current; if (g) g.zoom(g.zoom() * k, 200); };
  // The selection: search results, else the focused type with its neighbours; with nothing selected, the whole graph.
  const fitSelection = () => {
    const sel = highlight ? [...highlight] : (pinned ?? keyNode ?? hotNode) ? [...focusSet(graph, (pinned ?? keyNode ?? hotNode)!).nodes] : [];
    if (!sel.length || !frameIds(sel, 300)) fit();
  };

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const data = useMemo(() => {
    const nodes: N[] = graph.nodes.map((node) => {
      const x = node.x + node.w / 2, y = node.y + node.h / 2;
      return { id: node.id, node, x, y, fx: x, fy: y };
    });
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const curves = fanCurves(graph.edges.map((e) => ({ id: e.id, from: e.source, to: e.target })), FAN_STEP);
    const links: L[] = graph.edges.flatMap((e) => {
      const a = byId.get(e.source), b = byId.get(e.target);
      if (!a || !b) return [];
      return [{ id: e.id, source: e.source, target: e.target, edge: e, curve: curves.get(e.id) ?? 0 }];
    });
    return { nodes, links };
  }, [graph]);

  // Fit once the canvas has its real size (fitting earlier cuts the picture off).
  const fit = useCallback(() => {
    if (!ref.current || size.w === 0) return;
    if (fixed) {
      // Group boxes are bigger than their centre points, so fit to their real extent (zoomToFit looks at centres only).
      const b = graph.nodes.reduce((a, n) => ({ x0: Math.min(a.x0, n.x), y0: Math.min(a.y0, n.y), x1: Math.max(a.x1, n.x + n.w), y1: Math.max(a.y1, n.y + n.h) }), { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
      const pad = 40, k = Math.min((size.w - 2 * pad) / (b.x1 - b.x0), (size.h - 2 * pad) / (b.y1 - b.y0), 1.5);
      ref.current.centerAt((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 0);
      ref.current.zoom(k, 0);
    } else ref.current.zoomToFit(0, 60);
    fitted.current = true; // `ready` is raised by the next drawn frame, which shows the fitted view
  }, [size.w, size.h, fixed, graph.nodes]);
  useEffect(() => { const id = requestAnimationFrame(fit); return () => cancelAnimationFrame(id); }, [fit, size.h]);

  // Test support: where each node sits on screen for the current pan and zoom (`data-positions`), so
  // end-to-end tests can click the canvas. Written straight to the element, and only when the view moved.
  // Links are laid out from where the nodes are now, so they follow a node that is being dragged.
  // (After the graph has started, the library replaces `source` and `target` with the node objects.)
  const drawnOf = (l: L, scale: number): DrawnLink | null => {
    const a = l.source as unknown as N, b = l.target as unknown as N;
    if (typeof a !== 'object' || typeof b !== 'object') return null;
    return layoutLink(l.edge, { x: a.x ?? 0, y: a.y ?? 0, node: a.node }, { x: b.x ?? 0, y: b.y ?? 0, node: b.node }, l.curve, nodeRadius(scale));
  };
  const isHot = (l: DrawnLink) => hotLink === l.edge.id || hotNode === l.edge.source || hotNode === l.edge.target;

  // Labels are drawn after the nodes and links, so they sit on top. They are decluttered in graph units:
  // hot links first, then the rest; node labels count as obstacles.
  const paintLabels = (ctx: CanvasRenderingContext2D, scale: number) => {
    const all = graph.edges.length <= LABELS_ALWAYS_MAX || graph.labelsAlways || scale >= LABEL_ZOOM;
    const items = data.links.flatMap((l) => {
      const d = drawnOf(l, scale);
      if (!d) return [];
      const hot = isHot(d);
      if (!(all || hot) || !l.edge.label || dimEdge(l.id, l.edge.source, l.edge.target) < 1) return [];
      return [{ link: l, d, hot, rect: labelRect(ctx, l.edge.label, d.mid, scale), priority: hot ? 2 : 1 }];
    });
    const obstacles: Rect[] = data.nodes.filter((n) => n.node.kind !== 'strip').map((n) => {
      const w = n.node.label.length * 7.6 / scale * Math.max(1, scale), h = 18 / scale * Math.max(1, scale);
      return { x: n.x! - w / 2, y: n.y! + nodeRadius(scale) + 3, w, h };
    });
    for (const it of declutter(items, obstacles)) paintLabel(ctx, it.link.edge.label, it.d.mid, scale, it.hot);
  };

  const publishPositions = (ctx: CanvasRenderingContext2D, scale: number) => {
    paintLabels(ctx, scale);
    const g = ref.current, el = box.current;
    if (!g || !el || size.w === 0) return;
    if (fitted.current) setReady(true);
    const k = g.zoom(), c = g.centerAt();
    const key = `${k}|${c.x}|${c.y}|${size.w}|${size.h}|${data.nodes.map((n) => `${n.x},${n.y}`).join(';')}`; // a dragged node changes the key too
    if (key === lastView.current) return;
    lastView.current = key;
    el.dataset.positions = JSON.stringify(Object.fromEntries(data.nodes.map((n) => [n.id, { x: Math.round(((n.x ?? 0) - c.x) * k + size.w / 2), y: Math.round(((n.y ?? 0) - c.y) * k + size.h / 2) }])));
  };

  actions.current.fit = fit;
  const centerOn = () => {
    const n = data.nodes.find((x) => x.id === center);
    if (!n || !ref.current) return;
    ref.current.centerAt(n.x, n.y, 300);
    ref.current.zoom(1.2, 300);
  };

  return (
    <Box ref={box} data-testid="canvas-graph" data-ready={ready ? 'true' : 'false'} data-focus={focusId ?? ''} data-highlight={highlight ? [...highlight].join(',') : ''} onMouseLeave={() => onHoverNode(null)} sx={{ position: 'absolute', inset: `0 0 ${bottom}px 0`, bgcolor: tokens.layer0 }}>
      {size.w > 0 && (
        <ForceGraph2D<N, L>
          ref={ref} graphData={data} width={size.w} height={size.h} backgroundColor={tokens.layer0}
          cooldownTicks={0} warmupTicks={0} minZoom={0.2} maxZoom={4}
          nodeCanvasObject={(n, ctx, scale) => n.node.kind !== 'strip' && paintNode(ctx, { x: n.x ?? 0, y: n.y ?? 0, node: n.node }, scale, glyphFor(n.id), dimNode(n.id, n.node.kind))}
          nodePointerAreaPaint={(n, color, ctx) => paintHitArea(ctx, { x: n.x ?? 0, y: n.y ?? 0, node: n.node }, color, ref.current?.zoom() ?? 1)}
          nodeLabel={(n) => n.node.title}
          linkCanvasObjectMode={() => 'replace'}
          linkCanvasObject={(l, ctx, scale) => { const d = drawnOf(l, scale); if (d) paintLink(ctx, d, isHot(d), scale, dimEdge(l.id, l.edge.source, l.edge.target)); }}
          linkPointerAreaPaint={(l, color, ctx) => { const d = drawnOf(l, ref.current?.zoom() ?? 1); if (d) paintLinkHit(ctx, d, color); }}
          linkLabel={(l) => l.edge.title}
          onLinkHover={(l) => setHotLink(l ? l.id : null)} onNodeHover={(n) => { onHoverNode(n ? n.id : null); }}
          onBackgroundClick={() => setPinned(null)}
          onNodeDrag={closeCard}
          onNodeDragEnd={(_n, d) => { if (Math.hypot(d.x, d.y) > 0) dragEnd.current = performance.now(); }}
          onNodeClick={(n, ev) => { if (performance.now() - dragEnd.current < DRAG_CLICK_MS) return; if (ev.shiftKey && card?.onPath && n.node.kind === 'type' && n.id !== center) { card.onPath(n.id); return; } if (fixed && n.node.kind === 'type') setPinned(n.id); if (n.node.kind === 'type' && !n.node.selected) onSelect(n.id); }}
          onRenderFramePre={(ctx, scale) => data.nodes.forEach((n) => { if (n.node.kind === 'strip') paintStrip(ctx, { x: n.x ?? 0, y: n.y ?? 0, node: n.node }, scale); })}
          onEngineStop={() => { if (!fitted.current) fit(); }} /* a drag restarts the engine: refitting then moved the view whenever the dragged node was an outermost one */ onRenderFramePost={publishPositions}
        />
      )}
      {!fixed && <Box sx={{ position: 'absolute', top: 12, right: 12, zIndex: 5 }}>
        <Button size="small" variant="outlined" startIcon={<CenterFocusStrongOutlined />} onClick={centerOn} aria-label={`Center on ${centerLabel}`} title={`Back to ${centerLabel}`}>Center</Button>
      </Box>}
      <GraphControls fullscreen={fullscreen} helpOpen={helpOpen} onZoom={zoomBy} onFit={fit} onFitSelection={fitSelection} onFullscreen={toggleFullscreen} onHelp={setHelpOpen} />
      <AccessibleList nodes={graph.nodes} onSelect={onSelect} onFocusNode={(id) => { setKeyNode(id); if (id) showCard(id); else setOpen(null); }} />
      {open && card && (() => {
        const facts = card.facts(open.id);
        if (!facts) return null;
        const linkFor = (id: string) => { const u = new URL(window.location.href); if (!fixed) u.searchParams.set('type', id); return u.toString(); };
        return <HoverCard facts={facts} x={open.x} y={open.y} linkFor={linkFor} onClose={closeCard} onEnter={stopTimer} onLeave={() => { timer.current = setTimeout(() => setOpen(null), CARD_LINGER_MS); }}
          onOpen={card.onOpen && ((id) => { closeCard(); card.onOpen!(id); })} onExplain={card.onExplain && ((id, link) => { closeCard(); card.onExplain!(id, link); })}
          onPath={card.onPath && open.id !== center ? ((id) => { closeCard(); card.onPath!(id); }) : undefined} pathLabel={card.pathLabel} />;
      })()}
    </Box>
  );
}

/** Remounts when the centre type changes, so the view fits again. */
export function CanvasGraph(props: Props) {
  return <Inner key={props.center} {...props} />;
}
