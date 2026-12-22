const DEFAULT_PANEL_BASE_URL = 'https://panel.friendly-e-shop.duckdns.org';

export function getPanelBaseUrl(): string {
  const configured = import.meta.env.VITE_PANEL_BASE_URL?.trim();
  const baseUrl =
    configured !== undefined && configured.length > 0 ? configured : DEFAULT_PANEL_BASE_URL;

  return baseUrl.replace(/\/+$/, '');
}
