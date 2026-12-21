export default () =>
  document.querySelector('.back-link')?.addEventListener('click', (e) => {
    if (history.state?.from !== '/') return;
    e.preventDefault();
    history.back();
  });
