import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/inter/900.css';
import '@fontsource/caveat/600.css';
import '@fontsource/caveat/700.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/main.css';
import './styles/screens.css';
import { App } from './App';
import { afficherFenetre, installerComportementNatif } from './platform/fenetre';

document.documentElement.dataset.theme = 'nuit';
installerComportementNatif();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

afficherFenetre();
