import { Box, Button, Typography } from '@mui/material';
import { labelFor } from '../data/display';
import { describeLink } from './DetailsPanel';
import type { PathGraph } from './pathGraph';
import { tokens } from './theme';

interface Props { from: string; to: string; result: PathGraph; onClose: () => void }

/** Side panel in path mode: the paths found and the links of each step, with their explanation. */
export function PathPanel({ from, to, result, onClose }: Props) {
  const { paths, steps } = result;
  return (
    <Box component="aside" aria-label="Path" sx={{ flex: 'none', width: 340, bgcolor: tokens.layer1, borderLeft: `1px solid ${tokens.layer3}`, overflowY: 'auto', p: 2 }}>
      <Typography component="h2" sx={{ fontSize: 16, fontWeight: 600 }}>{labelFor(from)} to {labelFor(to)}</Typography>
      <Button size="small" variant="outlined" onClick={onClose} sx={{ mt: 1 }}>Clear path</Button>
      {paths.length === 0 ? (
        <Typography role="status" sx={{ mt: 2, fontSize: 13 }}>No path between {labelFor(from)} and {labelFor(to)} in the OpenCTI schema.</Typography>
      ) : (
        <>
          <Typography sx={{ mt: 2, fontSize: 13, color: 'text.secondary' }}>
            {paths.length} shortest {paths.length === 1 ? 'path' : 'paths'}, {paths[0]!.length - 1} {paths[0]!.length === 2 ? 'step' : 'steps'} each. Link direction is ignored to find them and shown below.
          </Typography>
          <Box component="ol" aria-label="Paths" sx={{ mt: 1, pl: 2.5, fontSize: 13 }}>
            {paths.map((p) => <li key={p.join('>')}>{p.map(labelFor).join(' → ')}</li>)}
          </Box>
          <Typography component="h3" sx={{ mt: 2, fontSize: 13, fontWeight: 700 }}>Links on the path</Typography>
          {steps.map((s) => (
            <Box key={`${s.from}>${s.to}`} component="section" aria-label={`${labelFor(s.from)} and ${labelFor(s.to)}`} sx={{ py: 1, borderBottom: `1px solid ${tokens.layer3}` }}>
              <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{labelFor(s.from)} and {labelFor(s.to)}</Typography>
              {[...s.out.map((l) => ({ l, dir: `${labelFor(s.from)} → ${labelFor(s.to)}` })), ...s.in.map((l) => ({ l, dir: `${labelFor(s.to)} → ${labelFor(s.from)}` }))].map(({ l, dir }) => (
                <Box key={`${dir}|${l.name}|${l.label}`} sx={{ mt: 0.75 }}>
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{dir}</Typography>
                  <Typography sx={{ fontSize: 13, color: tokens.accent, fontWeight: 600 }}>{l.label}{l.kind === 'ref' ? ' (nested)' : ''}</Typography>
                  <Typography sx={{ fontSize: 12 }}>{describeLink(l.name, l.kind)}</Typography>
                </Box>
              ))}
            </Box>
          ))}
        </>
      )}
    </Box>
  );
}
