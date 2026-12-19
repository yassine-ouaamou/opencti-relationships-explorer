import { useMemo } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Alert, Box, ButtonBase, InputBase } from '@mui/material';
import { labelFor } from '../data/display';
import { CanvasGraph } from './canvas/CanvasGraph';
import { createModel } from '../core/model';
import { schema } from '../data';
import { cardFacts } from './canvas/cardFacts';
import { buildGraph } from './graphModel';
import type { PathGraph } from './pathGraph';
import { groupCounts, hideGroups, toggleHidden } from './groupFilter';
import { matchNodes } from './graphSearch';
import { keyInfo, shortcutFor } from './shortcuts';
import { tokens } from './theme';

interface Props { type: string; path: PathGraph | null; onPath: (to: string | null) => void; hide: string[]; onHide: (hide: string[]) => void; onSelect: (type: string) => void; onExplain: (type: string, link: string) => void }

const model = createModel(schema);
/** Height of the legend bar under the graph. */
const LEGEND_H = 72;

const line = (dashed: boolean, color = '#8aa4d6') => (
  <svg width="34" height="8" aria-hidden><line x1="0" y1="4" x2="34" y2="4" stroke={color} strokeWidth="2" strokeDasharray={dashed ? '6 4' : undefined} /></svg>
);

export function ExploreView({ type, path, onPath, hide, onHide, onSelect, onExplain }: Props) {
  const full = useMemo(() => (path ? path.graph : buildGraph(type)), [type, path]);
  const graph = useMemo(() => hideGroups(full, hide), [full, hide]);
  const counts = useMemo(() => groupCounts(full, hide), [full, hide]);

  // Search in the graph: matches stay, the rest fades. `/` focuses the box, Enter frames the results, Escape clears.
  const [query, setQuery] = useState('');
  const [frame, setFrame] = useState<{ ids: string[]; seq: number } | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const matches = useMemo(() => matchNodes(graph, query), [graph, query]);
  const highlight = useMemo(() => (matches.length ? new Set(matches) : null), [matches]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const a = shortcutFor(keyInfo(e));
      if (a === 'clear' && path) onPath(null);
      if (a !== 'search') return;
      e.preventDefault();
      box.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [path, onPath]);
  useEffect(() => { setQuery(''); setFrame(null); }, [type, path]);
  const card = useMemo(() => ({ facts: (id: string) => cardFacts(model, id), onOpen: onSelect, onExplain, onPath: path ? undefined : onPath, pathLabel: `Path from ${labelFor(type)}` }), [onSelect, onExplain, onPath, path, type]);
  return (
    <Box sx={{ position: 'relative', flex: 1, minWidth: 0, minHeight: 0, '&:fullscreen': { bgcolor: tokens.layer0 } }}>
      <CanvasGraph key={path ? path.paths.join('|') : type} graph={graph} center={type} centerLabel={labelFor(type)} onSelect={onSelect} card={card} bottom={LEGEND_H} highlight={highlight} frame={frame} />
      <Box sx={{ position: 'absolute', top: 12, left: 12, zIndex: 5, display: 'flex', alignItems: 'center', gap: 1 }}>
        <InputBase
          inputRef={box} value={query} placeholder="Search in graph  ( / )" onChange={(e) => setQuery(e.target.value)}
          inputProps={{ 'aria-label': 'Search in graph' }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && matches.length) setFrame({ ids: matches, seq: (frame?.seq ?? 0) + 1 });
            if (e.key === 'Escape') { setQuery(''); setFrame(null); (e.target as HTMLElement).blur(); e.stopPropagation(); }
          }}
          sx={{ width: 220, px: 1.5, py: 0.25, fontSize: 13, borderRadius: 2, bgcolor: tokens.layer1, border: `1px solid ${tokens.layer3}`, '&.Mui-focused': { borderColor: tokens.accent } }}
        />
        {query.trim() !== '' && (
          <Box role="status" sx={{ fontSize: 12, color: 'text.secondary', px: 1, py: 0.25, borderRadius: 2, bgcolor: tokens.layer1 }}>
            {matches.length ? `${matches.length} found` : `No type matches "${query.trim()}"`}
          </Box>
        )}
      </Box>
      {graph.empty && (
        <Alert severity="warning" sx={{ position: 'absolute', zIndex: 5, left: '50%', bottom: 64, transform: 'translateX(-50%)', width: 'min(560px, 90%)' }}>
          {labelFor(type)} has no relationship of its own in OpenCTI.
        </Alert>
      )}
      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 5, height: LEGEND_H, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 0.75, px: 2, overflow: 'hidden', fontSize: 12, color: 'text.secondary', bgcolor: '#0a1222', borderTop: `1px solid ${tokens.layer3}` }}>
        {counts.length > 0 && (
          <Box component="ul" aria-label="Groups" sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 0.75, m: 0, p: 0, listStyle: 'none' }}>
            {counts.map((g) => (
              <li key={g.id}>
                <ButtonBase onClick={() => onHide(toggleHidden(hide, g.id))} aria-pressed={!g.hidden} title={g.hidden ? `Show ${g.label}` : `Hide ${g.label}`}
                  sx={{ px: 1, py: 0.25, borderRadius: 10, fontSize: 12, color: g.hidden ? 'text.secondary' : tokens.textPrimary, border: `1px solid ${g.color}`, borderStyle: g.hidden ? 'dashed' : 'solid', textDecoration: g.hidden ? 'line-through' : 'none' }}>
                  <Box component="span" aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: g.color, mr: 0.75 }} />
                  {g.label} ({g.count})
                </ButtonBase>
              </li>
            ))}
          </Box>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2.5, justifyContent: 'center' }}>
          <span>{line(false)} relationship</span>
          <span>{line(true)} nested reference (stored inside an object)</span>
          {graph.hiddenContainers.length > 0 && <span>Also containers, not drawn: {graph.hiddenContainers.map((c) => labelFor(c)).join(', ')}.</span>}
        </Box>
      </Box>
    </Box>
  );
}
