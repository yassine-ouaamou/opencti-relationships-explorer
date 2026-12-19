import { useMemo } from 'react';
import { Alert, Box } from '@mui/material';
import { labelFor } from '../data/display';
import { CanvasGraph } from './canvas/CanvasGraph';
import { createModel } from '../core/model';
import { schema } from '../data';
import { cardFacts } from './canvas/cardFacts';
import { buildGraph } from './graphModel';
import { tokens } from './theme';

interface Props { type: string; onSelect: (type: string) => void; onExplain: (type: string, link: string) => void }

const model = createModel(schema);

const line = (dashed: boolean, color = '#8aa4d6') => (
  <svg width="34" height="8" aria-hidden><line x1="0" y1="4" x2="34" y2="4" stroke={color} strokeWidth="2" strokeDasharray={dashed ? '6 4' : undefined} /></svg>
);

export function ExploreView({ type, onSelect, onExplain }: Props) {
  const graph = useMemo(() => buildGraph(type), [type]);
  const card = useMemo(() => ({ facts: (id: string) => cardFacts(model, id), onOpen: onSelect, onExplain }), [onSelect, onExplain]);
  return (
    <Box sx={{ position: 'relative', flex: 1, minWidth: 0, minHeight: 0 }}>
      <CanvasGraph graph={graph} center={type} centerLabel={labelFor(type)} onSelect={onSelect} card={card} />
      {graph.empty && (
        <Alert severity="warning" sx={{ position: 'absolute', zIndex: 5, left: '50%', bottom: 64, transform: 'translateX(-50%)', width: 'min(560px, 90%)' }}>
          {labelFor(type)} has no relationship of its own in OpenCTI.
        </Alert>
      )}
      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 5, display: 'flex', flexWrap: 'wrap', gap: 2.5, justifyContent: 'center', px: 2, py: 1, fontSize: 12, color: 'text.secondary', bgcolor: '#0a1222', borderTop: `1px solid ${tokens.layer3}` }}>
        <span>{line(false)} relationship</span>
        <span>{line(true)} nested reference (stored inside an object)</span>
        {graph.hiddenContainers.length > 0 && <span>Also containers, not drawn: {graph.hiddenContainers.map((c) => labelFor(c)).join(', ')}.</span>}
      </Box>
    </Box>
  );
}
