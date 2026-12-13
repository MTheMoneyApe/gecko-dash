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

const SHOW_FPS_STORAGE_KEY = 'gecko_dash_show_fps';
const SHOW_FPS_EVENT_NAME = 'gecko-show-fps';

export function loadShowFps(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    const raw = window.localStorage.getItem(SHOW_FPS_STORAGE_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // ignore localStorage access errors
  }
  return false;
}

export function saveShowFps(show: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SHOW_FPS_STORAGE_KEY, String(show));
  } catch {
    // ignore localStorage access errors
  }
  window.dispatchEvent(new CustomEvent<boolean>(SHOW_FPS_EVENT_NAME, { detail: show }));
}

export function subscribeShowFps(cb: (show: boolean) => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleCustom = (event: Event) => {
    const customEvent = event as CustomEvent<boolean>;
    if (typeof customEvent.detail === 'boolean') {
      cb(customEvent.detail);
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === SHOW_FPS_STORAGE_KEY) {
      if (event.newValue === 'true') {
        cb(true);
      } else if (event.newValue === 'false' || event.newValue === null) {
        cb(false);
      }
    }
  };

  window.addEventListener(SHOW_FPS_EVENT_NAME, handleCustom);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(SHOW_FPS_EVENT_NAME, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}

const SHOW_ITEM_TOASTS_STORAGE_KEY = 'gecko_show_item_toasts';
const ITEM_TOASTS_SEEN_STORAGE_KEY = 'gecko_item_toasts_seen';
const SHOW_ITEM_TOASTS_EVENT_NAME = 'gecko-show-item-toasts';

export function loadShowItemToasts(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }
  try {
    const raw = window.localStorage.getItem(SHOW_ITEM_TOASTS_STORAGE_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return window.localStorage.getItem(ITEM_TOASTS_SEEN_STORAGE_KEY) !== 'true';
  } catch {
    // ignore localStorage access errors
  }
  return true;
}

export function saveShowItemToasts(show: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SHOW_ITEM_TOASTS_STORAGE_KEY, String(show));
  } catch {
    // ignore localStorage access errors
  }
  window.dispatchEvent(new CustomEvent<boolean>(SHOW_ITEM_TOASTS_EVENT_NAME, { detail: show }));
}

export function markItemToastsFirstRunDone(): void {
  if (typeof window === 'undefined') return;
  let hasExplicitPref = false;
  try {
    window.localStorage.setItem(ITEM_TOASTS_SEEN_STORAGE_KEY, 'true');
    hasExplicitPref = window.localStorage.getItem(SHOW_ITEM_TOASTS_STORAGE_KEY) !== null;
  } catch {
    // ignore localStorage access errors
  }
  if (!hasExplicitPref) {
    window.dispatchEvent(new CustomEvent<boolean>(SHOW_ITEM_TOASTS_EVENT_NAME, { detail: false }));
  }
}

export function subscribeShowItemToasts(cb: (show: boolean) => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleCustom = (event: Event) => {
    const customEvent = event as CustomEvent<boolean>;
    if (typeof customEvent.detail === 'boolean') {
      cb(customEvent.detail);
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === SHOW_ITEM_TOASTS_STORAGE_KEY ||
      event.key === ITEM_TOASTS_SEEN_STORAGE_KEY ||
      event.key === null
    ) {
      cb(loadShowItemToasts());
    }
  };

  window.addEventListener(SHOW_ITEM_TOASTS_EVENT_NAME, handleCustom);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(SHOW_ITEM_TOASTS_EVENT_NAME, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}


