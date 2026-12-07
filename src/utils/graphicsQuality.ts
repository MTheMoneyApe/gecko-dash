export type GraphicsTier = '16bit' | '32bit' | '64bit';

export interface GraphicsPreset {
  tier: GraphicsTier;
  label: string;
  pixelStep: number;
  maxDpr: number;
  maxParticles: number;
  shadowBlur: number;
}

export const GRAPHICS_PRESETS: Record<GraphicsTier, GraphicsPreset> = {
  '16bit': {
    tier: '16bit',
    label: '16-BIT',
    pixelStep: 3,
    maxDpr: 1,
    maxParticles: 15,
    shadowBlur: 0,
  },
  '32bit': {
    tier: '32bit',
    label: '32-BIT',
    pixelStep: 2,
    maxDpr: 1.5,
    maxParticles: 45,
    shadowBlur: 6,
  },
  '64bit': {
    tier: '64bit',
    label: '64-BIT',
    pixelStep: 1,
    maxDpr: 2,
    maxParticles: 90,
    shadowBlur: 14,
  },
};

const STORAGE_KEY = 'gecko_dash_graphics_tier';
const EVENT_NAME = 'gecko-graphics-tier';

function isGraphicsTier(value: unknown): value is GraphicsTier {
  return value === '16bit' || value === '32bit' || value === '64bit';
}

export function detectDefaultGraphicsTier(): GraphicsTier {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return '32bit';
  }

  const isTouchOrMobile =
    (typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 0) ||
    Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
    /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

  const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 4;

  if (isTouchOrMobile || cores <= 4) {
    return '16bit';
  }
  if (cores <= 8) {
    return '32bit';
  }
  return '64bit';
}

export function loadGraphicsTier(): GraphicsTier {
  if (typeof window === 'undefined') {
    return '32bit';
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (isGraphicsTier(raw)) {
      return raw;
    }
  } catch {
    // ignore localStorage access errors
  }
  return detectDefaultGraphicsTier();
}

export function saveGraphicsTier(tier: GraphicsTier): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, tier);
  } catch {
    // ignore localStorage access errors
  }
  window.dispatchEvent(new CustomEvent<GraphicsTier>(EVENT_NAME, { detail: tier }));
}

export function subscribeGraphicsTier(cb: (tier: GraphicsTier) => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleCustom = (event: Event) => {
    const customEvent = event as CustomEvent<GraphicsTier>;
    if (isGraphicsTier(customEvent.detail)) {
      cb(customEvent.detail);
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY && isGraphicsTier(event.newValue)) {
      cb(event.newValue);
    }
  };

  window.addEventListener(EVENT_NAME, handleCustom);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(EVENT_NAME, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}
