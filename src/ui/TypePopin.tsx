import { Box, Dialog, DialogContent, IconButton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { groupFor, labelFor } from '../data/display';
import { typeDescription } from '../data/typeDescriptions';
import type { CardFacts } from './canvas/cardFacts';
import { iconFor } from './icons';

interface Props { facts: CardFacts | undefined; onClose: () => void }

/** The use-case view's popin: what a type is, plus the same facts as the hover card. Escape, the close button and a click outside close it. */
export function TypePopin({ facts, onClose }: Props) {
  const Icon = facts ? iconFor(facts.id) : undefined;
  const text = facts ? typeDescription(facts.id) : undefined;
  return (
    <Dialog open={!!facts} onClose={onClose} aria-labelledby="type-popin-title" maxWidth="xs" fullWidth>
      {facts && (
        <DialogContent sx={{ position: 'relative', pr: 6 }}>
          <IconButton aria-label="Close" onClick={onClose} size="small" sx={{ position: 'absolute', top: 8, right: 8 }}><CloseIcon fontSize="small" /></IconButton>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ width: 36, height: 36, borderRadius: 2.5, bgcolor: groupFor(facts.id).color, color: '#04101e', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
              {Icon && <Icon sx={{ fontSize: 24 }} />}
            </Box>
            <Box>
              <Typography sx={{ fontSize: 11, letterSpacing: '.06em', color: 'text.secondary', textTransform: 'uppercase' }}>{`${facts.kind} · ${facts.group}`}</Typography>
              <Typography id="type-popin-title" component="h2" sx={{ fontSize: 19, fontWeight: 700, lineHeight: 1.2 }}>{labelFor(facts.id)}</Typography>
            </Box>
          </Box>
          {text && <Typography data-testid="type-description" sx={{ mt: 1.5, fontSize: 14, lineHeight: 1.5 }}>{text}</Typography>}
          <Typography sx={{ mt: 1.5, fontSize: 12, color: 'text.secondary' }}>{`${facts.outCount} outgoing and ${facts.inCount} incoming link types`}</Typography>
        </DialogContent>
      )}
    </Dialog>
  );
}
