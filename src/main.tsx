import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { preloadShopTheme } from './app/shared/lib/shop-theme/preload-shop-theme';
import './styles.css';

async function bootstrap(): Promise<void> {
  await preloadShopTheme();

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void bootstrap();
