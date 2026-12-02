const DEFAULT_API_BASE_URL = 'https://api.friendly-e-shop.duckdns.org';

interface AppConfig {
  apiBaseUrl?: string;
}

declare global {
  interface Window {
    __APP_CONFIG__?: AppConfig;
  }
}

export function getApiBaseUrl(): string {
  return (
    window.__APP_CONFIG__?.apiBaseUrl ||
    import.meta.env.VITE_API_BASE_URL ||
    DEFAULT_API_BASE_URL
  );
}
