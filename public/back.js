// From the song list: go back in history, so nav.js restores its scroll position
export default () =>
  document.querySelector('.back-link')?.addEventListener('click', (e) => {
    if (history.state?.from !== '/') return;
    e.preventDefault();
    history.back();
  });
