if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

(() => {
  const block = (e) => e.preventDefault();
  document.addEventListener('gesturestart', block);
  document.addEventListener('gesturechange', block);

  document.addEventListener('touchstart', () => {}, { passive: true });

  let label;
  const tick = () => {
    if (navigator.vibrate) return navigator.vibrate(8);
    if (!label?.isConnected) {
      label = document.createElement('label');
      label.hidden = true;
      label.ariaHidden = 'true';
      label.innerHTML = '<input type="checkbox" switch tabindex="-1">';
      document.body.append(label);
    }
    label.click();
  };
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

  const HAPTIC = '.play-button, .strum, .star-toggle, .segments button, .tool-button, .panel-handle';
  document.addEventListener('click', (e) => e.target.closest?.(HAPTIC) && tick(), true);
})();
