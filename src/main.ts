/* Lazy loader for Firebase Cloud / War Arena matchmaking.
 * Keeps Firebase App, Auth iframe, GAPI, and Firestore long-polling completely
 * out of initial startup memory until the player opens War Arena or signs in.
 */

type CloudService = typeof import('./firebase-bridge')['RootholdCloud'];

declare global {
  interface Window {
    RootholdCloud?: CloudService;
    RootholdCloudLoader?: {
      load: () => Promise<CloudService | null>;
      isLoaded: () => boolean;
      isLoading: () => boolean;
    };
  }
}

let loadPromise: Promise<CloudService | null> | null = null;
let loaded = false;

function loadCloud(): Promise<CloudService | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.RootholdCloud) {
    loaded = true;
    return Promise.resolve(window.RootholdCloud);
  }
  if (!loadPromise) {
    loadPromise = import('./firebase-bridge')
      .then((mod) => {
        loaded = true;
        return mod.RootholdCloud || window.RootholdCloud || null;
      })
      .catch((err) => {
        console.warn('[CLOUD] Failed to load cloud module:', err);
        loadPromise = null;
        return null;
      });
  }
  return loadPromise;
}

if (typeof window !== 'undefined') {
  window.RootholdCloudLoader = {
    load: loadCloud,
    isLoaded: () => loaded || !!window.RootholdCloud,
    isLoading: () => !!loadPromise && !loaded,
  };
}
