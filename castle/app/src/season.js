// Christmas is chosen once, before anything is built: turning it on or off starts the page again at the same spot, so the ordinary castle never carries its cost.
const KEY = 'castle-season', LINE = /\ncastle-season=(\w+)/, page = typeof document !== 'undefined', asked = page ? new URLSearchParams(location.search).get('season') : null;
const read = () => { let v = null; try { v = localStorage.getItem(KEY); } catch { } return v || (window.name.match(LINE) || [])[1] || 'christmas'; };
// The builder's thread has no address and no memory: the page writes XMAS_ at the head of its script. The offline tools have neither, and see the ordinary castle.
export const XMAS = 'XMAS_' in globalThis ? globalThis.XMAS_ : page ? (asked || read()) === 'christmas' : false;
// The host's frame refuses localStorage, so the tab's name carries the choice too: after the remembered place and before the hour, which must stay last.
export function chooseSeason(on, keep) { const v = on ? 'christmas' : 'plain'; try { keep?.(); } catch { } try { localStorage.setItem(KEY, v); } catch { }
  try { const n = window.name.replace(LINE, ''), h = (n.match(/\ncastle-hour=\w+$/) || [''])[0]; window.name = n.slice(0, n.length - h.length) + '\ncastle-season=' + v + h; } catch { }
  // An address that names a season or a starting place would win over both.
  try { const u = new URL(location.href); u.searchParams.delete('season'); const h = u.hash.slice(1).split(/[,&]/).filter(t => /^(debug|fixed|now|dpr\d)$/.test(t)).join(); history.replaceState(null, '', u.pathname + u.search + (h ? '#' + h : '')); } catch { }
  location.reload(); }
