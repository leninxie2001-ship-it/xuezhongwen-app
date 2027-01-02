import { Platform } from 'react-native';

// Putting the browser version on the home screen of a phone. Chrome and others offer a button for it, Safari only its own menu.

type Offer = Event & { prompt: () => Promise<unknown> };
const web = Platform.OS === 'web' && typeof window !== 'undefined';
let offer: Offer | null = null;
if (web) {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e as Offer; });
  window.addEventListener('appinstalled', () => { offer = null; });
}

export const apple = web && /iPhone|iPad|iPod/.test(navigator.userAgent);
/** A phone browser in which the app does not already run from its own icon. */
export const canInstall = () => web && (apple || /Android/.test(navigator.userAgent)) && !window.matchMedia('(display-mode: standalone)').matches && !(navigator as { standalone?: boolean }).standalone;
/** Opens the browser's own question. False where there is none, so that the steps have to be explained. */
export function install() {
  if (!offer) return false;
  offer.prompt().catch(() => {});
  offer = null; // it can be used once
  return true;
}
