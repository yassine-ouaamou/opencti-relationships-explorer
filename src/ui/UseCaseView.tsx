import { useMemo, useState } from 'react';
import { Alert, Box, List, ListItemButton, ListItemText, Typography } from '@mui/material';
import { PLANNED_USE_CASES, USE_CASES } from '../data/usecases';
import { createModel } from '../core/model';
import { schema } from '../data';
import { cardFacts } from './canvas/cardFacts';
import { CanvasGraph } from './canvas/CanvasGraph';
import { tokens } from './theme';
import { TypePopin } from './TypePopin';
import { buildUseCaseGraph } from './useCaseGraph';

const model = createModel(schema);

interface Props { uc: string; onUc: (id: string) => void }

export function UseCaseView({ uc, onUc }: Props) {
  const def = USE_CASES.find((u) => u.id === uc) ?? USE_CASES[0]!;
  const { graph, resolved } = useMemo(() => buildUseCaseGraph(def), [def]);
  const card = useMemo(() => ({ facts: (id: string) => cardFacts(model, id) }), []);
  const [open, setOpen] = useState<string | null>(null);
  const missing = resolved.checks.filter((c) => !c.found);
  return (
    <>
      <Box component="nav" aria-label="Use cases" sx={{ flex: 'none', width: 260, bgcolor: tokens.layer1, borderRight: `1px solid ${tokens.layer3}`, overflowY: 'auto', p: 1.5 }}>
        <Typography sx={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6, color: 'text.secondary', mb: 1 }}>Use cases</Typography>
        <List dense disablePadding component="div">
          {USE_CASES.map((u) => (
            <ListItemButton key={u.id} selected={u.id === def.id} aria-current={u.id === def.id ? 'true' : undefined} onClick={() => onUc(u.id)}>
              <ListItemText primary={u.name} />
            </ListItemButton>
          ))}
          {PLANNED_USE_CASES.map((u) => (
            <ListItemButton key={u.id} disabled>
              <ListItemText primary={u.name} secondary="planned" />
            </ListItemButton>
          ))}
        </List>
      </Box>
      <Box component="main" aria-label="Explorer" sx={{ flex: 1, minWidth: 0, display: 'flex' }}>
        <Box sx={{ position: 'relative', flex: 1, minWidth: 0, minHeight: 0, '&:fullscreen': { bgcolor: tokens.layer0 } }}>
          <CanvasGraph graph={graph} center={def.id} centerLabel={def.name} onSelect={setOpen} card={card} fixed />
          <Box sx={{ position: 'absolute', top: 12, left: 12, zIndex: 5, maxWidth: 420, px: 1.5, py: 1, borderRadius: 2, bgcolor: tokens.layer1, border: `1px solid ${tokens.layer3}` }}>
            <Typography component="h2" sx={{ fontSize: 14, fontWeight: 600 }}>{def.name}</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{def.description}</Typography>
          </Box>
          <Box role="region" aria-label="Checks" sx={{ position: 'absolute', left: 12, bottom: 12, zIndex: 5, maxWidth: 420, px: 1.5, py: 1, borderRadius: 2, bgcolor: tokens.layer1, border: `1px solid ${tokens.layer3}`, fontSize: 12 }}>
            {resolved.errors.length > 0 && <Alert severity="error" sx={{ mb: 1 }}>{resolved.errors.join('; ')}</Alert>}
            {missing.length === 0 ? (
              <Typography sx={{ fontSize: 12 }}>All {resolved.checks.length} links found in the OpenCTI schema.</Typography>
            ) : (
              <>
                <Typography sx={{ fontSize: 12, color: '#ffb020' }}>{missing.length} of {resolved.checks.length} links to check (dashed, marked ?):</Typography>
                <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{missing.map((m) => <li key={m.text}>{m.text}</li>)}</ul>
              </>
            )}
          </Box>
        </Box>
      </Box>
      <TypePopin facts={open ? cardFacts(model, open) : undefined} onClose={() => setOpen(null)} />
    </>
  );
}
