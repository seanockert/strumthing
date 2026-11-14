// Register the service worker (/sw.js, made by the server). It makes the app work offline.
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

// Native app feel.
(() => {
  // Block pinch zoom. iOS Safari ignores user-scalable=no.
  const block = (e) => e.preventDefault();
  document.addEventListener('gesturestart', block);
  document.addEventListener('gesturechange', block);
  document.addEventListener('touchmove', (e) => e.touches.length > 1 && e.preventDefault(), { passive: false });

  // iOS shows :active styles only when a touch listener exists.
  document.addEventListener('touchstart', () => {}, { passive: true });

  // Haptic tick. Android: vibrate. iOS 18+: tap a hidden switch input (the only web haptic on iOS).
  let label;
  const tick = () => {
    if (navigator.vibrate) return navigator.vibrate(8);
    if (!label?.isConnected) {
      // nav.js swaps the body: make the switch again
      label = document.createElement('label');
      label.hidden = true;
      label.ariaHidden = 'true';
      label.innerHTML = '<input type="checkbox" switch tabindex="-1">';
      document.body.append(label);
    }
    label.click();
  };
  // Keep the screen on while a page with data-awake shows (song, tuner). iOS drops the lock when the app hides.
  // pagechange: nav.js put a new page in.
  if (navigator.wakeLock) {
    let lock;
    const wake = async () => {
      if (document.visibilityState !== 'visible' || !document.body.hasAttribute('data-awake')) {
        lock?.release().catch(() => {});
        lock = null;
      } else if (!lock || lock.released) lock = await navigator.wakeLock.request('screen').catch(() => null);
    };
    wake();
    document.addEventListener('visibilitychange', wake);
    addEventListener('pagechange', wake);
  }

  const HAPTIC = '.play-button, .strum, .star-toggle, .speed-control button, .panel-handle';
  document.addEventListener('click', (e) => e.target.closest?.(HAPTIC) && tick(), true);
})();
