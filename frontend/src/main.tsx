import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initI18n } from './i18n';
import { useAppStore } from './store/useAppStore';
import './index.css';

async function bootstrap() {
  const initialLang = useAppStore.getState().language;
  await initI18n(initialLang);

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

bootstrap();
