import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from 'filigran-ui';
import { groupFor, labelFor } from '../data/display';
import { typeDescription } from '../data/typeDescriptions';
import type { CardFacts } from './canvas/cardFacts';
import { iconFor } from './icons';
import { Box } from '@mui/material';

/** Gap in filigran-ui 0.42: its close icon is an svg with role="img" and no name (axe svg-img-alt). The button already has the text "Close", so hide the icon. */
const hideUnnamedIcons = (el: HTMLElement | null) => {
  el?.querySelectorAll('svg[role="img"]:not([aria-label])').forEach((s) => s.setAttribute('aria-hidden', 'true'));
};

interface Props { facts: CardFacts | undefined; onClose: () => void }

/**
 * The use-case view's popin: what a type is, plus the same facts as the hover card.
 * Built from the Filigran design system Dialog (Radix): Escape, the close button and a click outside close it, focus is trapped.
 */
export function TypePopin({ facts, onClose }: Props) {
  const Icon = facts ? iconFor(facts.id) : undefined;
  const text = facts ? typeDescription(facts.id) : undefined;
  return (
    <Dialog open={!!facts} onOpenChange={(o) => { if (!o) onClose(); }}>
      {facts && (
        <DialogContent className="twp dark" aria-describedby="type-popin-facts" ref={hideUnnamedIcons}>
          <DialogHeader>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 36, height: 36, borderRadius: 2.5, bgcolor: groupFor(facts.id).color, color: '#04101e', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                {Icon && <Icon sx={{ fontSize: 24 }} />}
              </Box>
              <Box>
                <DialogDescription asChild><span style={{ display: 'block', fontSize: 11, letterSpacing: '.06em', textTransform: 'uppercase' }}>{`${facts.kind} · ${facts.group}`}</span></DialogDescription>
                <DialogTitle>{labelFor(facts.id)}</DialogTitle>
              </Box>
            </Box>
          </DialogHeader>
          {text && <p data-testid="type-description" style={{ fontSize: 14, lineHeight: 1.5 }}>{text}</p>}
          <p id="type-popin-facts" style={{ fontSize: 12 }}>{`${facts.outCount} outgoing and ${facts.inCount} incoming link types`}</p>
        </DialogContent>
      )}
    </Dialog>
  );
}
