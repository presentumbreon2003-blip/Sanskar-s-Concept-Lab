// PWA: service worker registration, update notifications, and the install prompt.
import { toast } from './ui.js';

let deferredPrompt = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());
export const onInstallChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const canPromptInstall = () => !!deferredPrompt;

export function platform() {
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/edg\//i.test(ua)) return 'edge';
  if (/firefox/i.test(ua)) return 'firefox';
  if (/chrome|chromium|crios/i.test(ua)) return 'chrome';
  if (/safari/i.test(ua)) return 'safari';
  return 'other';
}

export async function promptInstall() {
  if (!deferredPrompt) return 'unavailable';
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null; notify();
  return outcome;
}

export const INSTALL_STEPS = {
  android: ['Open Sanskar’s Concept Lab in Chrome on your Android phone.', 'Tap the ⋮ menu in the top-right corner.', 'Choose “Install app” (or “Add to Home screen”).', 'Confirm. Sanskar’s Concept Lab appears in your app drawer and opens full-screen, even offline.'],
  ios: ['Open Sanskar’s Concept Lab in Safari.', 'Tap the Share button (square with an arrow).', 'Scroll down and choose “Add to Home Screen”.', 'Tap “Add”. Launch it from your home screen.'],
  chrome: ['Look for the install icon (a monitor with a down arrow) at the right end of the address bar.', 'Or open the ⋮ menu → “Cast, save and share” → “Install page as app”.', 'Confirm “Install”.'],
  edge: ['Click the “App available” icon in the address bar.', 'Or open … → Apps → “Install this site as an app”.', 'Confirm “Install”.'],
  firefox: ['Desktop Firefox does not install web apps. You can still bookmark Sanskar’s Concept Lab — it works offline after the first visit.', 'On Android, Firefox offers ⋮ → “Install” / “Add to Home screen”.'],
  safari: ['On macOS Sonoma or later: File → “Add to Dock”.', 'On older versions, bookmark Sanskar’s Concept Lab — it still works offline after the first visit.'],
  other: ['Open your browser menu and look for “Install app” or “Add to Home screen”.', 'If your browser has neither, bookmark the page — core features still work offline after the first visit.'],
};

export function initPWA() {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; notify(); });
  window.addEventListener('appinstalled', () => { deferredPrompt = null; notify(); toast('Sanskar’s Concept Lab is now installed on this device.', { title: 'Installed', type: 'success' }); });

  if (!('serviceWorker' in navigator)) return;
  if (location.protocol === 'file:') return; // service workers need http(s)
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('service-worker.js', { scope: './' });
      const offerUpdate = (worker) => toast('A new version of Sanskar’s Concept Lab is ready.', {
        title: 'Update available', timeout: 0,
        actions: [{ label: 'Later' }, { label: 'Reload now', primary: true, onClick: () => worker.postMessage({ type: 'SKIP_WAITING' }) }],
      });
      if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed') {
            if (navigator.serviceWorker.controller) offerUpdate(w);
            else toast('Sanskar’s Concept Lab is saved for offline use.', { title: 'Ready offline', type: 'success' });
          }
        });
      });
      // Reload only when an *existing* worker is replaced by an update — never on the very first install,
      // when the new worker simply claims the page for the first time.
      let refreshing = false;
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hadController || refreshing) return; refreshing = true; location.reload(); });
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    } catch (err) {
      console.warn('Service worker registration failed', err);
    }
  });
  window.addEventListener('offline', () => toast('You are offline. Sanskar’s Concept Lab keeps working with saved content.', { title: 'Offline', type: 'warning' }));
  window.addEventListener('online', () => toast('Back online.', { type: 'success', timeout: 2500 }));
}
