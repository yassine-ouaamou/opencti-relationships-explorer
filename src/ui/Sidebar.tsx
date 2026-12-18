import { Box, ButtonBase, InputBase, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { GROUPS, groupFor, labelFor } from '../data/display';
import type { TypeInfo } from '../core/schema';
import { iconFor } from './icons';
import { tokens } from './theme';
import type { TypeFilter } from './urlState';

interface Props {
  types: TypeInfo[];
  selected: string;
  q: string;
  filter: TypeFilter;
  onSelect: (type: string) => void;
  onQuery: (q: string) => void;
  onFilter: (f: TypeFilter) => void;
}

export function visibleTypes(types: TypeInfo[], q: string, filter: TypeFilter): TypeInfo[] {
  const needle = q.trim().toLowerCase().replaceAll('-', ' ');
  return types.filter((t) => {
    if (filter === 'entities' && t.kind !== 'entity') return false;
    if (filter === 'observables' && t.kind !== 'observable') return false;
    return !needle || t.name.toLowerCase().replaceAll('-', ' ').includes(needle) || labelFor(t.name).toLowerCase().includes(needle);
  });
}

export function Sidebar({ types, selected, q, filter, onSelect, onQuery, onFilter }: Props) {
  const shown = visibleTypes(types, q, filter);
  return (
    <Box component="aside" aria-label="Types" sx={{ width: 260, flex: 'none', display: 'flex', flexDirection: 'column', minHeight: 0, p: '16px 12px 12px', bgcolor: tokens.layer1, borderRight: `1px solid ${tokens.layer3}` }}>
      <InputBase
        placeholder="Search types..."
        value={q}
        onChange={(e) => onQuery(e.target.value)}
        inputProps={{ 'aria-label': 'Search types' }}
        sx={{ px: 1.5, py: 0.5, border: `1px solid ${tokens.layer3}`, borderRadius: 2, bgcolor: tokens.layer0, fontSize: 13 }}
      />
      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        value={filter}
        onChange={(_, v: TypeFilter | null) => v && onFilter(v)}
        aria-label="Filter types"
        sx={{ my: 1.25 }}
      >
        <ToggleButton value="all">All</ToggleButton>
        <ToggleButton value="entities">Entities</ToggleButton>
        <ToggleButton value="observables">Observables</ToggleButton>
      </ToggleButtonGroup>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pr: 0.5 }}>
        {GROUPS.map((g) => {
          const list = shown.filter((t) => groupFor(t.name).id === g.id).sort((a, b) => labelFor(a.name).localeCompare(labelFor(b.name)));
          if (!list.length) return null;
          return (
            <section key={g.id} aria-label={g.label}>
              <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.75, pt: 1.5, pb: 0.5, px: 1, letterSpacing: '.06em', fontWeight: 600, color: 'text.secondary' }}>
                <Box component="span" sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: g.color }} />
                {`${g.label.toUpperCase()} (${list.length})`}
              </Typography>
              {list.map((t) => {
                const Icon = iconFor(t.name);
                return (
                  <ButtonBase
                    key={t.name}
                    onClick={() => onSelect(t.name)}
                    aria-current={t.name === selected ? 'true' : undefined}
                    sx={{ display: 'flex', width: '100%', justifyContent: 'flex-start', gap: 1, px: 1, py: 0.5, borderRadius: 1.5, textAlign: 'left', fontSize: 13, bgcolor: t.name === selected ? tokens.layer2 : 'transparent', '&:hover': { bgcolor: tokens.layer2 } }}
                  >
                    <Box component="span" sx={{ width: 28, height: 28, borderRadius: 1.75, bgcolor: g.color, color: '#04101e', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                      {Icon && <Icon sx={{ fontSize: 19 }} />}
                    </Box>
                    <span>{labelFor(t.name)}</span>
                  </ButtonBase>
                );
              })}
            </section>
          );
        })}
        {!shown.length && <Typography sx={{ p: 2, color: 'text.secondary' }}>No type matches.</Typography>}
      </Box>
    </Box>
  );
}
