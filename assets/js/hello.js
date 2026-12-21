/* The "leave your name" form at Contact. It shows only when the counter has an address; the email address above it works without it */
import { TO } from './count.js?v=20';
const box = document.getElementById('leave'), form = box && box.querySelector('form');
if (TO && form) {
  const say = box.querySelector('[role=status]'), btn = form.querySelector('button');
  box.hidden = false;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()]));
    if (!f.name && !f.email && !f.message) { say.textContent = 'All three boxes are empty.'; form.elements.name.focus(); return; }
    btn.disabled = true; say.textContent = 'Sending...';
    let r = 0;
    try { r = (await fetch(TO + '/hello', { method: 'POST', body: JSON.stringify(f), credentials: 'omit', signal: AbortSignal.timeout(12000) })).status; } catch (x) {}
    btn.disabled = false;
    if (r === 204) { form.reset(); say.textContent = 'Received. Thank you.'; }
    else say.textContent = r === 400 ? 'Please check the email address, then send it again.' : 'This did not go through. Your words are still here; please send them by email instead.';
  });
}
