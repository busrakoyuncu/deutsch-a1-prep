import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, fetchFirstPage } from './app/App';
import './i18n';
import '@fontsource-variable/hanken-grotesk';
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import './styles.css';
import { registerOffline } from './providers/offline';
import { watchInput } from './ui/watch-input';

watchInput();
registerOffline();

/** How long the first page may take before the header is shown without it, in milliseconds. */
const PATIENCE = 150;

// Drawn once, with the page in it. On a slow connection the header comes first.
void Promise.race([fetchFirstPage(window.location.pathname), new Promise((done) => setTimeout(done, PATIENCE))]).then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
