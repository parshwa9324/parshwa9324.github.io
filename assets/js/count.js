/* Counts visits for Parshwa. No cookies, no names, nothing you type. What is kept and how to opt out: work/this-site.html#privacy */
export const TO = 'https://visits.parshwa9324.workers.dev';   /* the counter's address; while it is empty, nothing below runs */
const d = document, S = 'sessionStorage', L = 'localStorage';
const kept = (s, k, v) => { try { if (v) window[s].setItem(k, v); return window[s].getItem(k) || ''; } catch (e) { return ''; } };
if (TO) {
  const u = new URL(location.href), q = u.searchParams, me = q.get('me'), nav = navigator, sent = {};
  const ref = (q.get('ref') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
  if (q.has('ref') || me) { q.delete('ref'); q.delete('me'); history.replaceState(history.state, '', u); }
  if (me === '1') kept(L, 'pp-me', '1'); else if (me === '0') try { localStorage.removeItem('pp-me'); } catch (e) {}
  if (/^[01]$/.test(me)) alert(`Visits from this browser are ${me === '1' ? 'not counted now' : 'counted again'}.`);
  if (!(nav.webdriver || nav.globalPrivacyControl || nav.doNotTrack === '1' || kept(L, 'pp-me'))) {
    const label = kept(S, 'pp-ref', ref) || ref;   /* the label of the link, for this tab only */
    const p = d.querySelector('.nf') ? '/404' : location.pathname.replace(/index\.html$/, '').replace(/\/[^/.]+$/, '$&.html');
    const send = (n, more) => fetch(TO + '/v', { method: 'POST', body: JSON.stringify({ n, p, l: label, ...more }), keepalive: true, credentials: 'omit' }).catch(() => {});
    const once = (n, i) => { if (!sent[n + i]) { sent[n + i] = 1; send(n, i && { i }); } };
    const page = () => {
      let r = ''; try { r = new URL(d.referrer).hostname; } catch (e) {}
      send('page', { r: r === location.hostname ? '' : r, a: ref ? 1 : 0 });
    };
    const start = () => d.prerendering ? d.addEventListener('prerenderingchange', page, { once: true }) : page();
    d.readyState === 'complete' ? start() : addEventListener('load', start, { once: true });
    const demo = /uk-receptionist/.test(p) ? 'receptionist' : 'check';
    d.addEventListener('submit', e => { if (e.target.id === 'ask') once(demo); }, true);
    d.addEventListener('click', e => {
      const on = s => e.target.closest && e.target.closest(s);
      if (on('.chip, #qs button, #seg button')) once(demo);
      if (on('a[href^="mailto:"], [data-copy]')) once('contact');
      if (on('a[href*="linkedin.com/"]')) once('linkedin');
    }, true);
    for (const n of ['tour-start', 'tour-end']) d.addEventListener(n, () => once(n));
    d.addEventListener('case-open', e => { const x = e.detail; setTimeout(() => x.classList.contains('on') && once('project', x.id.slice(5)), 3000); });   /* kept open, not only passed over */
  }
}
