// "← Songs" on the song page. When we came from the song list, go back in history:
// the browser then restores the list at the same scroll position. Else it is a normal link to /.
const link = document.querySelector('.back-link');
link?.addEventListener('click', (e) => {
  let from;
  try {
    from = new URL(document.referrer);
  } catch {
    return;
  }
  if (from.origin === location.origin && from.pathname === '/' && history.length > 1) {
    e.preventDefault();
    history.back();
  }
});
