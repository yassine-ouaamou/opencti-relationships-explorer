import { createTheme } from '@mui/material/styles';

// Values copied from the Filigran design system dark tokens (see issue on adopting FDS).
export const tokens = {
  layer0: '#070d18',
  layer1: '#0d172b',
  layer2: '#13213e',
  layer3: '#1f3965',
  textPrimary: '#f2f2f3',
  textSecondary: '#afb0b6',
  accent: '#0fbcff',
  warning: '#ffb020',
} as const;

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: tokens.accent },
    background: { default: tokens.layer0, paper: tokens.layer1 },
    text: { primary: tokens.textPrimary, secondary: tokens.textSecondary },
    divider: tokens.layer3,
  },
  typography: { fontFamily: "'IBM Plex Sans', system-ui, sans-serif", fontSize: 13 },
  shape: { borderRadius: 8 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { scrollbarColor: `${tokens.layer3} ${tokens.layer1}`, scrollbarWidth: 'thin' },
        '*::-webkit-scrollbar': { width: 8, height: 8 },
        '*::-webkit-scrollbar-thumb': { background: tokens.layer3, borderRadius: 4 },
        '*::-webkit-scrollbar-track': { background: tokens.layer1 },
      },
    },
  },
});
