import type { TrafficSource, UtmMeta } from '@shared/types';
import { getTelegramWebApp } from './telegram';

const ATTR_KEY = 'woopy_papi_attribution';

export interface AttributionState {
  source: TrafficSource;
  utm: UtmMeta;
}

export function captureAttribution(): AttributionState {
  if (typeof window === 'undefined') {
    return { source: 'web', utm: {} };
  }

  const params = new URLSearchParams(window.location.search);
  const utm: UtmMeta = {
    utm_source: params.get('utm_source') ?? undefined,
    utm_medium: params.get('utm_medium') ?? undefined,
    utm_campaign: params.get('utm_campaign') ?? undefined,
    utm_content: params.get('utm_content') ?? undefined,
    ref: params.get('ref') ?? undefined,
  };

  const hasUrlUtm = Object.values(utm).some(Boolean);
  const ua = navigator.userAgent || '';
  const isInstagramUa = /Instagram/i.test(ua);
  const isTelegramMiniApp = Boolean(getTelegramWebApp());

  let source: TrafficSource | null = null;
  if (isTelegramMiniApp || utm.utm_source?.toLowerCase().includes('telegram') || utm.ref === 'tg') {
    source = 'telegram_miniapp';
  } else if (
    isInstagramUa ||
    utm.utm_source?.toLowerCase().includes('instagram') ||
    utm.utm_source?.toLowerCase() === 'ig' ||
    utm.ref === 'ig'
  ) {
    source = 'instagram';
  }

  const savedRaw = window.sessionStorage.getItem(ATTR_KEY);
  const saved: AttributionState | null = savedRaw ? (JSON.parse(savedRaw) as AttributionState) : null;

  const finalState: AttributionState = {
    source: source ?? saved?.source ?? 'web',
    utm: hasUrlUtm ? utm : (saved?.utm ?? {}),
  };

  window.sessionStorage.setItem(ATTR_KEY, JSON.stringify(finalState));
  return finalState;
}

export function buildTelegramUrl(handle: string, message?: string): string {
  const stripped = handle
    .replace(/^@/, '')
    .replace(/^https?:\/\/t\.me\//i, '')
    .replace(/[^A-Za-z0-9_]/g, '')
    .slice(0, 32);
  const clean = stripped || 'woopypapi_manager';
  if (!message) return `https://t.me/${clean}`;
  return `https://t.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function buildInstagramUrl(handle: string): string {
  const stripped = handle
    .replace(/^@/, '')
    .replace(/^https?:\/\/(www\.)?(instagram\.com|ig\.me\/m)\//i, '')
    .replace(/[^A-Za-z0-9._]/g, '')
    .slice(0, 30);
  const clean = stripped || 'woopy.uz';
  return `https://instagram.com/${clean}`;
}

/**
 * Official Meta deep-link that opens the Instagram Direct (DM) thread directly
 * on both Instagram mobile apps (iOS/Android) and desktop browsers.
 */
export function buildInstagramDirectUrl(handle: string): string {
  const stripped = handle
    .replace(/^@/, '')
    .replace(/^https?:\/\/(www\.)?(instagram\.com|ig\.me\/m)\//i, '')
    .replace(/[^A-Za-z0-9._]/g, '')
    .slice(0, 30);
  const clean = stripped || 'woopy.uz';
  return `https://ig.me/m/${clean}`;
}
