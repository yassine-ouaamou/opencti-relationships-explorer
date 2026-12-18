import { useEffect, useMemo, useState } from 'react';
import ReactFlow, {
  Background, Controls, EdgeLabelRenderer, Handle, MarkerType, Panel, Position, ReactFlowProvider, useNodesState, useReactFlow, useStore,
  type Edge, type EdgeProps, type Node, type NodeProps,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Box, Button, Tooltip } from '@mui/material';
import { CenterFocusStrongOutlined } from '@mui/icons-material';
import { clipToRect } from '../core/geometry';
import { iconFor } from './icons';
import { NODE_H, NODE_W, type Graph, type GraphNode } from './graphModel';
import { tokens } from './theme';

/** Above this many edges, labels show only for the hovered type (otherwise they pile up). */
export const LABELS_ALWAYS_MAX = 14;

interface TypeData { node: GraphNode; onSelect: (id: string) => void }
interface LinkData { label: string; title: string; dashed: boolean; color: string; showLabel: boolean; arrowStart: boolean }

const hidden = { opacity: 0, pointerEvents: 'none' as const, width: 1, height: 1, minWidth: 0, minHeight: 0, border: 0 };
const handles = (
  <>
    <Handle type="target" position={Position.Top} isConnectable={false} style={hidden} />
    <Handle type="source" position={Position.Top} isConnectable={false} style={hidden} />
  </>
);

function TypeNode({ data }: NodeProps<TypeData>) {
  const { node, onSelect } = data;
  const Icon = node.kind === 'any' ? undefined : iconFor(node.id);
  return (
    <>
      {handles}
      <button
        type="button"
        title={node.title}
        onClick={() => node.kind === 'type' && !node.selected && onSelect(node.id)}
        style={{
          width: node.w, height: node.h, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px 0 9px', borderRadius: node.h / 2,
          border: `2px solid ${node.selected ? '#fff' : node.color}`, background: node.color, color: '#04101e', fontSize: 13, fontWeight: node.selected ? 700 : 500,
          cursor: node.kind === 'type' && !node.selected ? 'pointer' : 'grab', textAlign: 'left', fontFamily: 'inherit',
        }}
      >
        {Icon && <Icon sx={{ fontSize: 22, flex: 'none' }} />}
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{node.label}</span>
      </button>
    </>
  );
}

function StripNode({ data }: NodeProps<TypeData>) {
  const { node } = data;
  return (
    <>
      {handles}
      <div style={{ width: node.w, height: node.h, boxSizing: 'border-box', borderRadius: 12, border: `1px solid ${node.color}99`, background: `${node.color}1a`, position: 'relative' }}>
        <span style={{ position: 'absolute', left: 12, top: -13, padding: '3px 10px', borderRadius: 4, background: node.color, color: '#04101e', fontSize: 12, fontWeight: 600 }}>{node.label}</span>
      </div>
    </>
  );
}

function LinkEdge({ id, source, target, data, markerEnd, markerStart }: EdgeProps<LinkData>) {
  const s = useStore((st) => st.nodeInternals.get(source));
  const t = useStore((st) => st.nodeInternals.get(target));
  if (!s || !t || !data) return null;
  const sw = s.width ?? NODE_W, sh = s.height ?? NODE_H, tw = t.width ?? NODE_W, th = t.height ?? NODE_H;
  const sc = { x: s.positionAbsolute!.x + sw / 2, y: s.positionAbsolute!.y + sh / 2 };
  const tc = { x: t.positionAbsolute!.x + tw / 2, y: t.positionAbsolute!.y + th / 2 };
  const p1 = clipToRect(sc, { w: sw + 4, h: sh + 4 }, tc), p2 = clipToRect(tc, { w: tw + 8, h: th + 8 }, sc);
  const d = `M${p1.x} ${p1.y} L${p2.x} ${p2.y}`;
  const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
  return (
    <>
      <path id={id} d={d} fill="none" stroke={data.color} strokeWidth={1.6} strokeDasharray={data.dashed ? '6 4' : undefined} markerEnd={markerEnd} markerStart={data.arrowStart ? markerStart : undefined} />
      <path d={d} fill="none" stroke="transparent" strokeWidth={12}><title>{data.title}</title></path>
      {data.showLabel && (
        <EdgeLabelRenderer>
          <div className="nodrag nopan" title={data.title} style={{ position: 'absolute', transform: `translate(-50%, -50%) translate(${mid.x}px, ${mid.y}px)`, pointerEvents: 'all', fontSize: 11, fontWeight: 600, color: '#dfe3ec', background: tokens.layer0, padding: '1px 5px', borderRadius: 4, whiteSpace: 'nowrap', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

function LoopEdge({ source, data, markerEnd }: EdgeProps<LinkData>) {
  const n = useStore((st) => st.nodeInternals.get(source));
  if (!n || !data) return null;
  const w = n.width ?? NODE_W, x = n.positionAbsolute!.x + w / 2, y = n.positionAbsolute!.y;
  const x1 = x + 24, x2 = x + 72, d = `M${x1} ${y} C${x1 - 6} ${y - 64} ${x2 + 6} ${y - 64} ${x2} ${y}`;
  return (
    <>
      <path d={d} fill="none" stroke={data.color} strokeWidth={1.6} strokeDasharray={data.dashed ? '6 4' : undefined} markerEnd={markerEnd} />
      <path d={d} fill="none" stroke="transparent" strokeWidth={12}><title>{data.title}</title></path>
      <EdgeLabelRenderer>
        <div className="nodrag nopan" title={data.title} style={{ position: 'absolute', transform: `translate(-50%, -100%) translate(${(x1 + x2) / 2}px, ${y - 44}px)`, pointerEvents: 'all', fontSize: 11, fontWeight: 600, color: '#dfe3ec', background: tokens.layer0, padding: '1px 5px', borderRadius: 4, whiteSpace: 'nowrap' }}>
          {data.label}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

const nodeTypes = { type: TypeNode, strip: StripNode };
const edgeTypes = { link: LinkEdge, loop: LoopEdge };

function CenterButton({ id, label }: { id: string; label: string }) {
  const { fitView } = useReactFlow();
  return (
    <Tooltip title={`Back to ${label}`} describeChild>
      <Button size="small" variant="outlined" startIcon={<CenterFocusStrongOutlined />} onClick={() => fitView({ nodes: [{ id }], minZoom: 1, maxZoom: 1, duration: 300 })}>Center</Button>
    </Tooltip>
  );
}

function FitButton() {
  const { fitView } = useReactFlow();
  return <Button size="small" variant="outlined" startIcon={<CenterFocusStrongOutlined />} onClick={() => fitView({ padding: 0.1, minZoom: 0.3, maxZoom: 1, duration: 300 })}>Fit</Button>;
}

interface Props { graph: Graph; center: string; centerLabel: string; onSelect: (type: string) => void; /** Fit the whole graph instead of centring on one node (use-case views). */ fitAll?: boolean }

function Inner({ graph, center, centerLabel, onSelect, fitAll }: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const initial = useMemo<Node<TypeData>[]>(
    () => graph.nodes.map((n) => ({
      id: n.id, type: n.kind === 'strip' ? 'strip' : 'type', position: { x: n.x, y: n.y }, data: { node: n, onSelect },
      draggable: n.kind !== 'strip', selectable: false, focusable: false, zIndex: n.kind === 'strip' ? 0 : 2, style: { width: n.w, height: n.h },
    })),
    [graph, onSelect],
  );
  const [nodes, setNodes, onNodesChange] = useNodesState(initial);
  useEffect(() => setNodes(initial), [initial, setNodes]);

  const edges = useMemo<Edge<LinkData>[]>(() => {
    const showAll = graph.edges.length <= LABELS_ALWAYS_MAX;
    return graph.edges.map((e) => {
      const hot = hover !== null && (e.source === hover || e.target === hover);
      const color = hot ? tokens.accent : '#8aa4d6';
      return {
        id: e.id, source: e.source, target: e.target, type: e.loop ? 'loop' : 'link', zIndex: hot ? 1 : 0,
        markerEnd: { type: MarkerType.ArrowClosed, color, width: 14, height: 14 },
        markerStart: e.arrowStart ? { type: MarkerType.ArrowClosed, color, width: 14, height: 14 } : undefined,
        data: { label: e.label, title: e.title, dashed: e.dashed, color, showLabel: showAll || hot || e.loop || e.id.includes('containers'), arrowStart: e.arrowStart },
      };
    });
  }, [graph, hover]);

  return (
    <ReactFlow
      nodes={nodes} edges={edges} onNodesChange={onNodesChange} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
      fitView fitViewOptions={fitAll ? { padding: 0.1, minZoom: 0.3, maxZoom: 1 } : { nodes: [{ id: center }], minZoom: 1, maxZoom: 1 }}
      minZoom={0.2} maxZoom={2.5} nodesConnectable={false} elementsSelectable={false} edgesFocusable={false} proOptions={{ hideAttribution: true }}
      onNodeMouseEnter={(_, n) => setHover(n.id)} onNodeMouseLeave={() => setHover(null)}
      aria-label="Relationship graph"
    >
      <Background color={tokens.layer2} gap={32} />
      <Controls showInteractive={false} />
      <Panel position="top-right">{fitAll ? <FitButton /> : <CenterButton id={center} label={centerLabel} />}</Panel>
    </ReactFlow>
  );
}

/** The star graph. Remounts when the selected type or the generic toggle changes so the view re-centres. */
export function ExploreGraph(props: Props & { generic: boolean }) {
  return (
    <Box sx={{ position: 'absolute', inset: 0, '.react-flow': { bgcolor: tokens.layer0 }, '.react-flow__controls-button': { bgcolor: tokens.layer1, color: 'text.primary', borderColor: tokens.layer3, fill: 'currentColor' } }}>
      <ReactFlowProvider key={`${props.center}|${props.generic}`}>
        <Inner {...props} />
      </ReactFlowProvider>
    </Box>
  );
}
