import { Box, Chip, ButtonBase, Typography } from '@mui/material';
import type { Model, LinkKind } from '../core/model';
import { genericDescriptions, refDescriptions, relationshipDescriptions } from '../data/descriptions';
import { groupFor, labelFor } from '../data/display';
import { iconFor } from './icons';
import { tokens } from './theme';

interface Props {
  model: Model;
  type: string;
  link: string;
  generic: boolean;
  onLink: (name: string) => void;
  onSelect: (type: string) => void;
}

export function describeLink(name: string, kind: LinkKind): string {
  const text = kind === 'ref' ? refDescriptions[name] : kind === 'generic' ? genericDescriptions[name] : relationshipDescriptions[name];
  return text ?? 'No description written yet.';
}

const originBadge = (stix: number, openCti: number): string | null => {
  if (!stix && !openCti) return null;
  if (stix && !openCti) return 'STIX 2.1';
  if (!stix && openCti) return 'OpenCTI addition';
  return 'STIX 2.1 + OpenCTI';
};

function TypeChips({ types, onSelect }: { types: string[]; onSelect: (t: string) => void }) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.75 }}>
      {types.map((t) => (
        <Chip key={t} label={labelFor(t)} size="small" variant="outlined" onClick={() => onSelect(t)} sx={{ borderColor: groupFor(t).color, fontSize: 12 }} />
      ))}
    </Box>
  );
}

export function DetailsPanel({ model, type, link, generic, onLink, onSelect }: Props) {
  const info = model.type(type);
  const group = groupFor(type);
  const Icon = iconFor(type);
  const out = model.linkTypes(type, 'out');
  const inn = model.linkTypes(type, 'in');
  const touching = model.touching(type, { includeGeneric: generic });
  const explained = link ? model.explain(link) : undefined;

  const section = (title: string, items: ReturnType<Model['linkTypes']>) => (
    <Box component="section" aria-label={title} sx={{ mt: 2.5 }}>
      <Typography component="h3" sx={{ fontSize: 13, fontWeight: 700 }}>{`${title} (${items.length} link ${items.length === 1 ? 'type' : 'types'})`}</Typography>
      {!items.length && <Typography sx={{ mt: 0.5, color: 'text.secondary', fontSize: 12 }}>None.</Typography>}
      {items.map((l) => (
        <Box key={`${l.kind}|${l.name}|${l.label}`} sx={{ py: 1, borderBottom: `1px solid ${tokens.layer3}` }}>
          <ButtonBase onClick={() => onLink(l.name)} aria-pressed={link === l.name} sx={{ fontSize: 13, fontWeight: 600, color: tokens.accent, textDecoration: 'underline', textUnderlineOffset: 3 }}>
            {l.label}
          </ButtonBase>
          {l.kind === 'ref' && <Typography component="span" sx={{ ml: 1, fontSize: 11, color: 'text.secondary' }}>nested</Typography>}
          <TypeChips types={l.types} onSelect={onSelect} />
        </Box>
      ))}
    </Box>
  );

  return (
    <Box component="aside" aria-label="Details" sx={{ width: 340, flex: 'none', minHeight: 0, overflowY: 'auto', p: 2.25, bgcolor: tokens.layer1, borderLeft: `1px solid ${tokens.layer3}` }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box sx={{ width: 36, height: 36, borderRadius: 2.5, bgcolor: group.color, color: '#04101e', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
          {Icon && <Icon sx={{ fontSize: 24 }} />}
        </Box>
        <Box>
          <Typography sx={{ fontSize: 11, letterSpacing: '.06em', color: 'text.secondary', textTransform: 'uppercase' }}>{`${info?.kind ?? ''} · ${group.label}${info?.container ? ' · container' : ''}`}</Typography>
          <Typography component="h2" sx={{ fontSize: 19, fontWeight: 700, lineHeight: 1.2 }}>{labelFor(type)}</Typography>
        </Box>
      </Box>
      <Typography sx={{ mt: 1.25, fontSize: 12, color: 'text.secondary' }}>
        {`${model.neighbors(type).length} connected types · ${out.length} outgoing and ${inn.length} incoming link types`}
      </Typography>

      {link && (
        <Box component="section" aria-label="Link explained" sx={{ mt: 2, p: 1.75, borderRadius: 3, border: `1px solid ${tokens.layer3}`, bgcolor: tokens.layer2 }}>
          {explained ? (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Typography component="h3" sx={{ fontSize: 15, fontWeight: 700, color: tokens.accent }}>{explained.labels[0] ?? explained.name}</Typography>
                {explained.kind === 'ref' && <Chip size="small" label="nested reference" />}
                {explained.kind === 'generic' && <Chip size="small" label="any two types" />}
                {originBadge(explained.origins.stix, explained.origins.openCti) && <Chip size="small" color="primary" variant="outlined" label={originBadge(explained.origins.stix, explained.origins.openCti)} />}
              </Box>
              <Typography sx={{ mt: 1, fontSize: 13, lineHeight: 1.5 }}>{describeLink(explained.name, explained.kind)}</Typography>
              {explained.kind !== 'generic' && (
                <Typography sx={{ mt: 1, fontSize: 12, color: 'text.secondary' }}>{`Allowed between ${explained.pairs.length} type ${explained.pairs.length === 1 ? 'pair' : 'pairs'} in this model.`}</Typography>
              )}
            </>
          ) : (
            <Typography sx={{ fontSize: 13 }}>This link is not part of the model.</Typography>
          )}
        </Box>
      )}

      {section('Outgoing', out)}
      {section('Incoming', inn)}

      <Box component="section" aria-label="Who touches this type" sx={{ mt: 2.5 }}>
        <Typography component="h3" sx={{ fontSize: 13, fontWeight: 700 }}>{`Who touches ${labelFor(type)} (${touching.length})`}</Typography>
        <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.25 }}>Every type linked to or from it, by any relationship.</Typography>
        {touching.map((t) => (
          <ButtonBase key={t.type} onClick={() => onSelect(t.type)} sx={{ display: 'flex', width: '100%', justifyContent: 'flex-start', gap: 1, py: 0.5, textAlign: 'left', fontSize: 13 }}>
            <Box component="span" aria-label={t.direction === 'both' ? 'both directions' : t.direction === 'out' ? 'outgoing' : 'incoming'} sx={{ width: 18, color: 'text.secondary' }}>{t.direction === 'both' ? '⇄' : t.direction === 'out' ? '→' : '←'}</Box>
            <Box component="span" sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: groupFor(t.type).color, flex: 'none' }} />
            <span>{labelFor(t.type)}</span>
          </ButtonBase>
        ))}
        {!touching.length && <Typography sx={{ mt: 0.5, color: 'text.secondary', fontSize: 12 }}>No other type is linked to it.</Typography>}
      </Box>
    </Box>
  );
}
