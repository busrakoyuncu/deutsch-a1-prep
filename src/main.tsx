import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './i18n';
import '@fontsource-variable/hanken-grotesk';
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import './styles.css';
import { registerOffline } from './providers/offline';
import { watchInput } from './ui/watch-input';

watchInput();
registerOffline();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
