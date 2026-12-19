import { useCallback, useMemo } from 'react';
import { Box, CssBaseline, Tab, Tabs, ThemeProvider, Typography } from '@mui/material';
import { schema } from '../data';
import { DetailsPanel } from './DetailsPanel';
import { PathPanel } from './PathPanel';
import { buildPathGraph } from './pathGraph';
import { ExploreView } from './ExploreView';
import { defaultModel } from './graphModel';
import { Sidebar } from './Sidebar';
import { theme, tokens } from './theme';
import { UseCaseView } from './UseCaseView';
import { useExplorerState } from './useExplorerState';

const typeNames = schema.types.map((t) => t.name);
const model = defaultModel();

export function App() {
  const [state, update] = useExplorerState(typeNames);
  const pathResult = useMemo(() => (state.path.length === 2 ? buildPathGraph(state.path[0]!, state.path[1]!, model) : null), [state.path]);
  const onPath = useCallback((to: string | null) => update(to ? { path: [state.type, to] } : { path: [] }), [update, state.type]);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Box component="header" sx={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 2, px: 2.5, py: 1.25, bgcolor: tokens.layer1, borderBottom: `1px solid ${tokens.layer3}` }}>
          <Typography component="h1" sx={{ fontWeight: 600, fontSize: 15 }}>OpenCTI Relationship Explorer</Typography>
          <Tabs value={state.view} onChange={(_, view) => update({ view })} aria-label="View" sx={{ minHeight: 0, '& .MuiTab-root': { minHeight: 0, py: 0.75, textTransform: 'none' } }}>
            <Tab value="explore" label="Explore" />
            <Tab value="usecases" label="Use cases" />
          </Tabs>
          <Typography sx={{ ml: 'auto', fontSize: 12, color: 'text.secondary' }}>Schema from OpenCTI {schema.source.commit}</Typography>
        </Box>
        <Box sx={{ flex: 1, minHeight: 0, display: 'flex' }}>
          {state.view === 'usecases' ? (
            <UseCaseView uc={state.uc} onUc={(uc) => update({ uc })} />
          ) : (
            <>
          <Sidebar
            types={schema.types}
            selected={pathResult ? state.path[0]! : state.type}
            q={state.q}
            filter={state.filter}
            onSelect={(type) => update({ type })}
            onQuery={(q) => update({ q })}
            onFilter={(filter) => update({ filter })}
          />
          <Box component="main" aria-label="Explorer" sx={{ flex: 1, minWidth: 0, display: 'flex' }}>
            <ExploreView type={pathResult ? state.path[0]! : state.type} path={pathResult} onPath={onPath} hide={state.hide} onHide={(hide) => update({ hide })} onSelect={(type) => update({ type })} onExplain={(type, link) => update({ type, link })} />
          </Box>
          {pathResult ? (
            <PathPanel from={state.path[0]!} to={state.path[1]!} result={pathResult} onClose={() => onPath(null)} />
          ) : (
          <DetailsPanel model={model} type={state.type} link={state.link} onLink={(link) => update({ link: link === state.link ? '' : link })} onSelect={(type) => update({ type })} />
          )}
            </>
          )}
        </Box>
      </Box>
    </ThemeProvider>
  );
}
