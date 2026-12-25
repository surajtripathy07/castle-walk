// Counts visits on surajtripathi.info only, with Google Analytics. A copy of this site anywhere else counts nothing.
// Open any page with ?notrack to be left out from then on, and with ?track to be counted again.
(() => {
  const ID = 'G-41BV0MG2P3'; let off = false;
  try { const q = location.search; if (/[?&]notrack\b/.test(q)) localStorage.setItem('notrack', '1'); if (/[?&]track\b/.test(q)) localStorage.removeItem('notrack'); off = localStorage.getItem('notrack') === '1'; } catch {}
  if (location.hostname !== 'surajtripathi.info' || off) return;
  window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('js', new Date()); gtag('config', ID, { allow_google_signals: false });
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.append(s);

  const go = document.getElementById('go'), name = document.getElementById('pname'); if (!go || !name) return; // the rest is for the castle page
  const sent = new Set(), once = (event, more = {}, key = event) => { if (sent.has(key)) return; sent.add(key); gtag('event', event, more); };
  const opened = () => { if (!go.disabled) once('castle_ready', { seconds: Math.round(performance.now() / 1000) }); };
  new MutationObserver(opened).observe(go, { attributes: true }); opened();
  go.addEventListener('click', () => once('castle_walk_in'));
  new MutationObserver(() => { const place = name.textContent.trim(); if (place) once('castle_place', { place }, 'at ' + place); }).observe(name, { childList: true, characterData: true, subtree: true });
  // The answer is in the event's name, so the ordinary reports show it: castle_offer_hall, castle_offer_list, castle_offer_walked.
  const offer = document.getElementById('firstgo');
  if (offer) new MutationObserver(() => once('castle_offer_' + offer.dataset.choice)).observe(offer, { attributes: true, attributeFilter: ['data-choice'] });
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('#goto, #fall')) once('castle_takeme_open');
    const row = e.target.closest?.('#list [data-n], #list [data-by]'), place = row?.querySelector('span')?.firstChild?.textContent.trim();
    if (place) once('castle_takeme_go', { place }, 'go ' + place);
  }, true);
  for (const type of ['pointerdown', 'click']) document.addEventListener(type, (e) => { const b = e.target.closest?.('button')?.textContent.trim(); if (b === 'Broom') once('castle_broom'); if (b === 'Land on the tower') once('castle_tower_landing'); }, true);
  addEventListener('error', (e) => { if (e.message) once('castle_error', { message: e.message.slice(0, 90) }); });
  document.getElementById('view')?.addEventListener('webglcontextlost', () => once('castle_error', { message: 'picture lost' }));
})();
