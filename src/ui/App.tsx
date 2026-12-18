import { Box, CssBaseline, ThemeProvider, Typography } from '@mui/material';
import { schema } from '../data';
import { DetailsPanel } from './DetailsPanel';
import { ExploreView } from './ExploreView';
import { defaultModel } from './graphModel';
import { Sidebar } from './Sidebar';
import { theme, tokens } from './theme';
import { useExplorerState } from './useExplorerState';

const typeNames = schema.types.map((t) => t.name);
const model = defaultModel();

export function App() {
  const [state, update] = useExplorerState(typeNames);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Box component="header" sx={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 2, px: 2.5, py: 1.25, bgcolor: tokens.layer1, borderBottom: `1px solid ${tokens.layer3}` }}>
          <Typography component="h1" sx={{ fontWeight: 600, fontSize: 15 }}>OpenCTI Relationship Explorer</Typography>
          <Typography sx={{ ml: 'auto', fontSize: 12, color: 'text.secondary' }}>Schema from OpenCTI {schema.source.commit}</Typography>
        </Box>
        <Box sx={{ flex: 1, minHeight: 0, display: 'flex' }}>
          <Sidebar
            types={schema.types}
            selected={state.type}
            q={state.q}
            filter={state.filter}
            onSelect={(type) => update({ type })}
            onQuery={(q) => update({ q })}
            onFilter={(filter) => update({ filter })}
          />
          <Box component="main" aria-label="Explorer" sx={{ flex: 1, minWidth: 0, display: 'flex' }}>
            <ExploreView type={state.type} generic={state.generic} onGeneric={(generic) => update({ generic })} onSelect={(type) => update({ type })} />
          </Box>
          <DetailsPanel model={model} type={state.type} link={state.link} generic={state.generic} onLink={(link) => update({ link: link === state.link ? '' : link })} onSelect={(type) => update({ type })} />
        </Box>
      </Box>
    </ThemeProvider>
  );
}
