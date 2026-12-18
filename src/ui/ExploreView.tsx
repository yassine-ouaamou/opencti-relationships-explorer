import { useMemo } from 'react';
import { Alert, Box, FormControlLabel, Switch, Typography } from '@mui/material';
import { labelFor } from '../data/display';
import { ExploreGraph } from './ExploreGraph';
import { buildGraph } from './graphModel';
import { tokens } from './theme';

interface Props { type: string; generic: boolean; onGeneric: (on: boolean) => void; onSelect: (type: string) => void }

const line = (dashed: boolean, color = '#8aa4d6') => (
  <svg width="34" height="8" aria-hidden><line x1="0" y1="4" x2="34" y2="4" stroke={color} strokeWidth="2" strokeDasharray={dashed ? '6 4' : undefined} /></svg>
);

export function ExploreView({ type, generic, onGeneric, onSelect }: Props) {
  const graph = useMemo(() => buildGraph(type, { generic }), [type, generic]);
  return (
    <Box sx={{ position: 'relative', flex: 1, minWidth: 0, minHeight: 0 }}>
      <ExploreGraph graph={graph} center={type} centerLabel={labelFor(type)} generic={generic} onSelect={onSelect} />
      <Box sx={{ position: 'absolute', top: 12, left: 12, zIndex: 5, px: 1.5, py: 0.25, borderRadius: 2, bgcolor: tokens.layer1, border: `1px solid ${tokens.layer3}` }}>
        <FormControlLabel
          control={<Switch size="small" checked={generic} onChange={(e) => onGeneric(e.target.checked)} />}
          label={<Typography sx={{ fontSize: 13 }}>{generic ? 'related-to shown' : `Show related-to (${graph.genericCount} more types)`}</Typography>}
        />
      </Box>
      {graph.empty && (
        <Alert severity="warning" sx={{ position: 'absolute', zIndex: 5, left: '50%', bottom: 64, transform: 'translateX(-50%)', width: 'min(560px, 90%)' }}>
          {labelFor(type)} has no relationship of its own in OpenCTI. Turn on related-to to see what it can be linked with.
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
