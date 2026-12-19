import { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { groupFor } from '../../data/display';
import { tokens } from '../theme';
import type { CardFacts } from './cardFacts';

export const CARD_W = 280;

interface Props {
  facts: CardFacts;
  /** Position inside the canvas box, already kept within it. */
  x: number;
  y: number;
  onOpen?: (id: string) => void;
  onExplain?: (id: string, link: string) => void;
  /** Show the shortest paths from the centre to this type. */
  onPath?: (id: string) => void;
  pathLabel?: string;
  /** Link to this view for the type; the card copies it. */
  linkFor: (id: string) => string;
  onClose: () => void;
  onEnter: () => void;
  onLeave: () => void;
}

/** A small card with the key facts of a type and three actions. */
export function HoverCard({ facts, x, y, onOpen, onExplain, onPath, pathLabel, linkFor, onClose, onEnter, onLeave }: Props) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(linkFor(facts.id)); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <Box
      role="dialog" aria-label={`${facts.name} details`} data-testid="hover-card"
      onMouseEnter={onEnter} onMouseLeave={onLeave} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}
      sx={{ position: 'absolute', left: x, top: y, width: CARD_W, zIndex: 6, p: 1.5, borderRadius: 2, bgcolor: tokens.layer1, border: `1px solid ${tokens.layer3}`, boxShadow: '0 6px 24px rgba(0,0,0,0.5)', borderLeft: `4px solid ${groupFor(facts.id).color}` }}
    >
      <Typography component="h3" sx={{ fontSize: 14, fontWeight: 600 }}>{facts.name}</Typography>
      <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{facts.kind} · {facts.group}</Typography>
      <Typography sx={{ mt: 0.75, fontSize: 12 }}>{facts.outCount} outgoing and {facts.inCount} incoming link types</Typography>
      {facts.topLinks.length > 0 && (
        <Box sx={{ mt: 0.75, display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center' }}>
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Main links:</Typography>
          {facts.topLinks.map((l) => (
            onExplain
              ? <Button key={l.name} size="small" variant="text" onClick={() => onExplain(facts.id, l.name)} aria-label={`Explain ${l.label}`} sx={{ minWidth: 0, p: '0 4px', fontSize: 12, textTransform: 'none', textDecoration: 'underline' }}>{l.label}</Button>
              : <Typography key={l.name} component="span" sx={{ fontSize: 12 }}>{l.label}</Typography>
          ))}
        </Box>
      )}
      <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
        {onOpen && <Button size="small" variant="contained" onClick={() => onOpen(facts.id)}>Open</Button>}
        {onPath && <Button size="small" variant="outlined" onClick={() => onPath(facts.id)}>{pathLabel ?? 'Find path'}</Button>}
        <Button size="small" variant="outlined" onClick={copy}>Copy link</Button>
        <Typography role="status" sx={{ fontSize: 12, color: 'text.secondary' }}>{copied ? 'Copied' : ''}</Typography>
      </Box>
    </Box>
  );
}
