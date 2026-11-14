// "← Songs" on the song page. When we came from the song list (nav.js puts it in history.state), go back
// in history: nav.js then restores the list at the same scroll position. Else it is a normal link to /.
export default () =>
  document.querySelector('.back-link')?.addEventListener('click', (e) => {
    if (history.state?.from !== '/') return;
    e.preventDefault();
    history.back();
  });
