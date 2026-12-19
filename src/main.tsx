import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'filigran-ui/theme.css';
import 'filigran-ui/index.css';
import { App } from './ui/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
