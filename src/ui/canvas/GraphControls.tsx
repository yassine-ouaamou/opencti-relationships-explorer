import { Box, IconButton, Tooltip } from '@mui/material';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from 'filigran-ui';
import { hideUnnamedIcons } from '../fdsDialog';
import { Add, CenterFocusWeak, FitScreen, Fullscreen, FullscreenExit, KeyboardOutlined, Remove } from '@mui/icons-material';
import { SHORTCUTS } from '../shortcuts';
import { tokens } from '../theme';

interface Props {
  fullscreen: boolean;
  helpOpen: boolean;
  onZoom: (factor: number) => void;
  onFit: () => void;
  onFitSelection: () => void;
  onFullscreen: () => void;
  onHelp: (open: boolean) => void;
}

const btn = { color: 'text.primary', borderRadius: 1, '&:focus-visible': { outline: `2px solid ${tokens.accent}`, outlineOffset: 1 } } as const;

/** Zoom, fit, fit to selection, fullscreen and the shortcuts sheet. */
export function GraphControls({ fullscreen, helpOpen, onZoom, onFit, onFitSelection, onFullscreen, onHelp }: Props) {
  const item = (label: string, icon: React.ReactNode, onClick: () => void) => (
    <Tooltip title={label} placement="left">
      <IconButton size="small" aria-label={label} onClick={onClick} sx={btn}>{icon}</IconButton>
    </Tooltip>
  );
  return (
    <>
      <Box role="toolbar" aria-label="Graph controls" sx={{ position: 'absolute', right: 12, bottom: 12, zIndex: 5, display: 'flex', flexDirection: 'column', gap: 0.25, p: 0.5, borderRadius: 2, bgcolor: tokens.layer1, border: `1px solid ${tokens.layer3}` }}>
        {item('Zoom in', <Add fontSize="small" />, () => onZoom(1.4))}
        {item('Zoom out', <Remove fontSize="small" />, () => onZoom(1 / 1.4))}
        {item('Fit to view', <FitScreen fontSize="small" />, onFit)}
        {item('Fit to selection', <CenterFocusWeak fontSize="small" />, onFitSelection)}
        {item(fullscreen ? 'Exit full screen' : 'Full screen', fullscreen ? <FullscreenExit fontSize="small" /> : <Fullscreen fontSize="small" />, onFullscreen)}
        {item('Keyboard shortcuts', <KeyboardOutlined fontSize="small" />, () => onHelp(true))}
      </Box>
      <Dialog open={helpOpen} onOpenChange={(o) => { if (!o) onHelp(false); }}>
        <DialogContent className="twp dark" ref={hideUnnamedIcons} aria-describedby="shortcuts-intro">
          <DialogHeader>
            <DialogTitle>Keyboard shortcuts</DialogTitle>
            <DialogDescription id="shortcuts-intro">Work while the graph has the focus, not while you type in a field.</DialogDescription>
          </DialogHeader>
          <Box component="dl" sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 3, rowGap: 1, m: 0 }}>
            {SHORTCUTS.map((s) => (
              <Box key={s.action} sx={{ display: 'contents' }}>
                <Box component="dt"><Box component="kbd" sx={{ px: 1, py: 0.25, borderRadius: 1, border: `1px solid ${tokens.layer3}`, bgcolor: tokens.layer2, fontFamily: 'inherit', fontSize: 13 }}>{s.keys}</Box></Box>
                <Box component="dd" sx={{ m: 0, fontSize: 14 }}>{s.does}</Box>
              </Box>
            ))}
          </Box>
        </DialogContent>
      </Dialog>
    </>
  );
}
