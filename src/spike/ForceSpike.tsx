// THROW-AWAY SPIKE for issue #30. Not part of the product: reached only with ?spike=force.
// Question it answers: can react-force-graph-2d draw our two views (pinned star, FIMI slots) with the
// look we want, take clicks through an accessible list, and stay fast?
import { createElement, useEffect, useMemo, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ForceGraph2D, { type ForceGraphMethods, type LinkObject, type NodeObject } from 'react-force-graph-2d';
import { FIMI } from '../data/usecases';
import { buildGraph, type Graph, type GraphNode } from '../ui/graphModel';
import { iconFor } from '../ui/icons';
import { buildUseCaseGraph } from '../ui/useCaseGraph';
import { schema } from '../data';

interface N extends NodeObject { id: string; g: GraphNode }
interface L extends LinkObject<N> { label: string; dashed: boolean; loop: boolean }

// Icon as canvas path: render the React icon once, read its <path d>, draw with Path2D (vector, sharp at any zoom).
const glyphs = new Map<string, Path2D[]>();
function glyph(type: string): Path2D[] {
  let g = glyphs.get(type);
  if (!g) {
    const Icon = iconFor(type);
    const markup = Icon ? renderToStaticMarkup(createElement(Icon)) : '';
    g = [...markup.matchAll(/<path[^>]* d="([^"]+)"/g)].map((m) => new Path2D(m[1]));
    glyphs.set(type, g);
  }
  return g;
}

function toData(graph: Graph) {
  const nodes: N[] = graph.nodes.map((n) => ({ id: n.id, g: n, x: n.x + n.w / 2, y: n.y + n.h / 2, fx: n.x + n.w / 2, fy: n.y + n.h / 2 }));
  const links: L[] = graph.edges.map((e) => ({ source: e.source, target: e.target, label: e.label, dashed: e.dashed, loop: e.loop }));
  return { nodes, links };
}

const R = 17;
function paintNode(n: N, ctx: CanvasRenderingContext2D, scale: number) {
  const { g } = n;
  const x = n.x ?? 0, y = n.y ?? 0;
  if (g.kind === 'strip') {
    ctx.save();
    ctx.fillStyle = `${g.color}1a`; ctx.strokeStyle = `${g.color}99`; ctx.lineWidth = 1 / scale;
    ctx.beginPath(); ctx.roundRect(x - g.w / 2, y - g.h / 2, g.w, g.h, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = g.color; ctx.font = `600 ${12}px sans-serif`; ctx.textBaseline = 'middle';
    const w = ctx.measureText(g.label).width + 20;
    ctx.fillRect(x - g.w / 2 + 12, y - g.h / 2 - 11, w, 22);
    ctx.fillStyle = '#04101e'; ctx.fillText(g.label, x - g.w / 2 + 22, y - g.h / 2);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.globalAlpha = 0.2; ctx.fillStyle = g.color; ctx.fill();
  ctx.globalAlpha = 1; ctx.strokeStyle = g.selected ? '#fff' : g.color; ctx.lineWidth = g.selected ? 2.5 : 1.5; ctx.stroke();
  ctx.translate(x - 9, y - 9); ctx.scale(18 / 24, 18 / 24); ctx.fillStyle = g.color;
  glyph(g.id).forEach((p) => ctx.fill(p));
  ctx.restore();
  ctx.save();
  ctx.font = `500 ${Math.max(11, 12 / scale)}px sans-serif`; ctx.fillStyle = '#d7dce2'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(g.label, x, y + R + 3);
  ctx.restore();
}

function paintHit(n: N, color: string, ctx: CanvasRenderingContext2D) {
  const x = n.x ?? 0, y = n.y ?? 0;
  ctx.fillStyle = color;
  if (n.g.kind === 'strip') ctx.fillRect(x - n.g.w / 2, y - n.g.h / 2, 0, 0);
  else { ctx.beginPath(); ctx.arc(x, y, R + 12, 0, Math.PI * 2); ctx.fill(); }
}

function View({ graph, onPick }: { graph: Graph; onPick: (id: string) => void }) {
  const ref = useRef<ForceGraphMethods<N, L> | undefined>(undefined);
  const data = useMemo(() => toData(graph), [graph]);
  const [hover, setHover] = useState<string | null>(null);
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight - 90 });
  useEffect(() => { const f = () => setSize({ w: window.innerWidth, h: window.innerHeight - 90 }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  const t0 = useRef(0);
  const frames = useRef<number[]>([]);
  (window as unknown as { __frames: number[] }).__frames = frames.current;
  useEffect(() => { const t = setTimeout(() => ref.current?.zoomToFit(0, 40), 100); return () => clearTimeout(t); }, [graph]);
  return (
    <>
      <ForceGraph2D<N, L>
        ref={ref} graphData={data} width={size.w} height={size.h} backgroundColor="#070d18"
        cooldownTicks={0} warmupTicks={0} enableNodeDrag
        nodeCanvasObject={paintNode} nodePointerAreaPaint={paintHit} nodeLabel={(n) => n.g.title}
        linkCurvature={(l) => (l.loop ? 0 : 0.12)} linkColor={(l) => (hover && (typeof l.source === 'object' ? l.source.id : l.source) !== hover && (typeof l.target === 'object' ? l.target.id : l.target) !== hover ? '#8aa4d633' : '#8aa4d6')}
        linkLineDash={(l) => (l.dashed ? [6, 4] : null)} linkDirectionalArrowLength={7} linkDirectionalArrowRelPos={0.92}
        onNodeHover={(n) => setHover(n ? n.id : null)} onNodeClick={(n) => onPick(n.id)}
        onRenderFramePre={() => { t0.current = performance.now(); }}
        onRenderFramePost={() => { frames.current.push(performance.now() - t0.current); if (frames.current.length > 600) frames.current.shift(); }}
      />
      {/* Visually hidden list (clipped, not moved off-screen, so Playwright can click it): what keyboard and screen-reader users (and Playwright) use, as in OpenCTI. */}
      <ul aria-label="Graph types" style={{ position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 }}>
        {graph.nodes.filter((n) => n.kind === 'type').map((n) => (
          <li key={n.id}><button type="button" onClick={() => onPick(n.id)}>{n.label}</button></li>
        ))}
      </ul>
    </>
  );
}

export function ForceSpike() {
  const params = new URLSearchParams(window.location.search);
  const [type, setType] = useState(params.get('type') ?? 'Malware');
  const [mode, setMode] = useState<'star' | 'fimi'>(params.get('mode') === 'fimi' ? 'fimi' : 'star');
  const graph = useMemo(() => (mode === 'fimi' ? buildUseCaseGraph(FIMI).graph : buildGraph(type)), [mode, type]);
  const biggest = useMemo(() => schema.types.map((t) => ({ n: t.name, c: buildGraph(t.name).nodes.length })).sort((a, b) => b.c - a.c)[0]!, []);
  return (
    <div style={{ background: '#070d18', color: '#d7dce2', height: '100vh', position: 'relative', overflow: 'hidden', fontFamily: 'sans-serif' }}>
      <div style={{ padding: 8, height: 74, boxSizing: 'border-box' }}>
        <b>Spike #30</b> · mode: <button onClick={() => setMode('star')}>star</button> <button onClick={() => setMode('fimi')}>fimi</button>
        {' · '}type: <b data-testid="type">{type}</b> · nodes: <span data-testid="count">{graph.nodes.length}</span> · biggest star: {biggest.n} ({biggest.c})
        {' '}<button onClick={() => { setMode('star'); setType(biggest.n); }}>open biggest</button>
      </div>
      <View graph={graph} onPick={(id) => { if (mode === 'star' && schema.types.some((t) => t.name === id)) setType(id); }} />
    </div>
  );
}
