// The web page version, added to a phone's home screen: keeps a copy of the game on the phone so it
// opens without internet, and moves to a new version as soon as no match is being played.
export const hosted = /\.github\.io$/.test(location.hostname);
let look = () => {};
export const checkNew = () => look();
export function keepFresh(busy) {
  if (window.Capacitor || !('serviceWorker' in navigator) || !(hosted || location.search === '?offline')) return;
  const had = !!navigator.serviceWorker.controller; let turned = false, reg = null;
  const swap = () => { if (reg?.waiting && !busy()) reg.waiting.postMessage('go'); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !turned) { turned = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; swap(); look = () => r.update().catch(() => {}); r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && had) swap(); }); }); }).catch(() => { /* the game works without it */ });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
  setInterval(swap, 3000); // a version that arrived during a match waits for the menu
}
