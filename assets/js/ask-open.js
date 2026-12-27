/* The 404 page has no app.js, so this small file gives it the "Ask the site" button: it shows the button and loads the box when asked. */
const btn = document.getElementById('askBtn');
if (btn && 'showModal' in document.createElement('dialog')) {
  btn.hidden = false;
  const open = () => import('./ask.js?v=25').then(m => m.openAsk(btn)).catch(() => {});
  btn.addEventListener('click', open);
  addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName) || (e.target && e.target.isContentEditable);
    const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing, k = (e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey) && !e.altKey;
    if ((slash || k) && !document.querySelector('dialog[open]')) { e.preventDefault(); open(); }
  });
}
