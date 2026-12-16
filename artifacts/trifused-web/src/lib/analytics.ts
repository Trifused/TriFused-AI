// Google Analytics Integration
declare global {
  interface Window {
    dataLayer: any[];
    gtag: (...args: any[]) => void;
  }
}

export const initGA = () => {
  const measurementId = getActiveMeasurementId();

  if (!measurementId) {
    console.warn('Missing Google Analytics measurement ID for this domain.');
    return;
  }

  if (!document.querySelector('[data-google-analytics-loader]')) {
    const loader = document.createElement('script');
    loader.async = true;
    loader.dataset.googleAnalyticsLoader = 'true';
    loader.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(loader);
  }

  if (!window.gtag) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
  }

  configureMeasurementId(measurementId);

  trackPageView(`${window.location.pathname}${window.location.search}`);
};

const configuredMeasurementIds = new Set<string>();

function configureMeasurementId(measurementId: string): void {
  if (configuredMeasurementIds.has(measurementId) || !window.gtag) return;
  window.gtag('config', measurementId, { send_page_view: false });
  configuredMeasurementIds.add(measurementId);
}

function getActiveMeasurementId(): string | undefined {
  const trifusedMeasurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;
  const vibe2aMeasurementId = import.meta.env.VITE_VIBE2A_GA_MEASUREMENT_ID;
  if (typeof window === 'undefined') return trifusedMeasurementId;

  const hostname = window.location.hostname.toLowerCase();
  const isVibe2AProductionHost = hostname === 'vibe2a.com' || hostname.endsWith('.vibe2a.com');
  if (isVibe2AProductionHost) return vibe2aMeasurementId;

  const isDevPreviewHost =
    hostname.endsWith('.replit.dev') || hostname === 'localhost' || hostname === '127.0.0.1';
  if (isDevPreviewHost) {
    const pathname = window.location.pathname.toLowerCase();
    const isVibe2AEntryPath = pathname === '/vibe2a' || pathname.startsWith('/vibe2a/');
    const isVibe2AAuthReturn = new URLSearchParams(window.location.search).get('source') === 'vibe2a';
    try {
      if (isVibe2AEntryPath || isVibe2AAuthReturn) {
        window.sessionStorage.setItem('vibe2a-ga-preview', 'true');
        return vibe2aMeasurementId;
      }
      if (pathname === '/') {
        window.sessionStorage.removeItem('vibe2a-ga-preview');
        return trifusedMeasurementId;
      }
      if (window.sessionStorage.getItem('vibe2a-ga-preview') === 'true') {
        return vibe2aMeasurementId;
      }
    } catch {
      // Storage may be unavailable; the current path still selects the right stream.
      if (isVibe2AEntryPath || isVibe2AAuthReturn) return vibe2aMeasurementId;
    }
  }

  return trifusedMeasurementId;
}

export const trackPageView = (url: string) => {
  if (typeof window === 'undefined' || !window.gtag) return;

  const measurementId = getActiveMeasurementId();
  if (!measurementId) return;
  configureMeasurementId(measurementId);

  window.gtag('event', 'page_view', {
    page_path: url,
    send_to: measurementId,
  });
};

export const trackEvent = (
  action: string, 
  category?: string, 
  label?: string, 
  value?: number
) => {
  if (typeof window === 'undefined' || !window.gtag) return;
  const measurementId = getActiveMeasurementId();
  if (!measurementId) return;
  configureMeasurementId(measurementId);
  
  window.gtag('event', action, {
    event_category: category,
    event_label: label,
    value: value,
    send_to: measurementId,
  });
};
