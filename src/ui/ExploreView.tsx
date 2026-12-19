import { useMemo } from 'react';
import { Alert, Box, ButtonBase } from '@mui/material';
import { labelFor } from '../data/display';
import { CanvasGraph } from './canvas/CanvasGraph';
import { createModel } from '../core/model';
import { schema } from '../data';
import { cardFacts } from './canvas/cardFacts';
import { buildGraph } from './graphModel';
import { groupCounts, hideGroups, toggleHidden } from './groupFilter';
import { tokens } from './theme';

interface Props { type: string; hide: string[]; onHide: (hide: string[]) => void; onSelect: (type: string) => void; onExplain: (type: string, link: string) => void }

const model = createModel(schema);
/** Height of the legend bar under the graph. */
const LEGEND_H = 72;

const line = (dashed: boolean, color = '#8aa4d6') => (
  <svg width="34" height="8" aria-hidden><line x1="0" y1="4" x2="34" y2="4" stroke={color} strokeWidth="2" strokeDasharray={dashed ? '6 4' : undefined} /></svg>
);

export function ExploreView({ type, hide, onHide, onSelect, onExplain }: Props) {
  const full = useMemo(() => buildGraph(type), [type]);
  const graph = useMemo(() => hideGroups(full, hide), [full, hide]);
  const counts = useMemo(() => groupCounts(full, hide), [full, hide]);
  const card = useMemo(() => ({ facts: (id: string) => cardFacts(model, id), onOpen: onSelect, onExplain }), [onSelect, onExplain]);
  return (
    <Box sx={{ position: 'relative', flex: 1, minWidth: 0, minHeight: 0 }}>
      <CanvasGraph graph={graph} center={type} centerLabel={labelFor(type)} onSelect={onSelect} card={card} bottom={LEGEND_H} />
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
