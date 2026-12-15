"""Draws castle/map.json as one SVG plan per floor into maps/inside, using castle/plan.py's drawing."""
import json, sys, re, html
from pathlib import Path
TOP = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(TOP / 'castle')); import plan
m = json.load(open(TOP / 'castle' / 'map.json')); out = TOP / 'maps' / 'inside'; out.mkdir(exist_ok=True)
nodes, by = m['nodes'], {n['id']: n for n in m['nodes']}; Y = lambda v: m['levelHeights'][str(v)]
inside = [n['bounds'] for n in nodes if 0 <= n['level'] <= 9]
frame = dict(x0=min(b['x0'] for b in inside), x1=max(b['x1'] for b in inside), z0=min(b['z0'] for b in inside), z1=max(b['z1'] for b in inside))
e = html.escape
CSS = 'svg text{font:bold 10.5px Helvetica,Arial,sans-serif;text-anchor:middle;fill:#1d1a14;paint-order:stroke;stroke:#fffdf7;stroke-width:2.8px;stroke-linejoin:round}text.m{fill:#0f5a45}text.h{font:bold 20px Georgia,serif;text-anchor:start;stroke:none}text.k{font:11px Helvetica,Arial,sans-serif;stroke:none}\nrect,ellipse{stroke:#4c463b;stroke-width:.9}.corridor,.landing,.threshold{stroke:#c3b48d;stroke-width:.5}.solid{stroke:#b9b2a4}.ground,.water,.courtyard{stroke:#9fb08c;stroke-width:.6}.pocket{stroke:#7a3f91;stroke-width:1.2;stroke-dasharray:2.5 2}.ghost{stroke:#b9b2a4;stroke-dasharray:3 3;stroke-width:.8}.flight{stroke:#7a5a1e}\n.tread{stroke:#c9a25a;stroke-width:.6;fill:none}.up{stroke:#7a2f12;stroke-width:1.5}.door{fill:#fffdf7;stroke:#4c463b;stroke-width:.8}.path{stroke:#8a7a52;stroke-width:1.8;stroke-dasharray:5 3;fill:none}.lead{stroke:#6b6353;stroke-width:.7;fill:none}.mark{fill:#1f7a61;stroke:#fffdf7;stroke-width:.7}\n'
files, lost = [], []
for lv, fn in ((-1, 'level-b-dungeons'), (0, 'level-0-ground'), (1, 'level-1'), (2, 'level-2'), (3, 'level-3'), (4, 'level-4'), (5, 'level-5'), (6, 'level-6'), (7, 'level-7'), (8, 'level-8-tower-tops'), (-9, 'castle-grounds')):
    here = [n for n in nodes if (n['level'] == lv or lv == 8 and n['level'] == 9) and not n['id'].startswith('h_')]
    if 0 <= lv < 8:
        here += [n for n in nodes if n['kind'] == 'solid' and n['level'] < lv < 8 and n['bounds']['y1'] > Y(lv) + 1]
        here += [n for n in nodes if n['kind'] == 'stair' and n['level'] == lv - 1 and n['space'] == 'solid' and not n.get('inside') and abs(n['stair']['head'][1] - Y(lv)) < .02]
    if lv in (4, 5, 6): here += [by['courtyard']]
    if lv == 8: here = [n for n in here if n['kind'] != 'spiral' and n['id'] not in ('trapdoor_landing', 'girls_dorm')]
    else: here = [n for n in here if not (n['kind'] == 'solid' and any(o['kind'] in ('spiral', 'tower') and o['bounds']['x0'] == n['bounds']['x0'] and o['bounds']['z0'] == n['bounds']['z0'] for o in here))]
    here = [dict(n, short='') if n['kind'] == 'solid' and lv > 0 or n['id'] == 'courtyard' and lv > 1 else n for n in {n['id']: n for n in here}.values()]
    ids = {n['id'] for n in here}; ghosts = [by['entrance_hall'], by['great_hall']] if 0 < lv < 9 else [by['entrance_hall']] if lv == -1 else []
    fr, pad = frame, 2
    if lv == -9:
        cast = dict(by['entrance_hall'], id='castle', short='The castle', kind='solid', bounds=dict(x0=-109, x1=95, z0=-135, z1=0, y0=0, y1=50))
        crop = {'lake': dict(by['lake']['bounds'], x1=235, z0=-190, z1=140), 'forest': dict(by['forest']['bounds'], x0=-285)}
        here = [cast] + [dict(n, bounds=crop[n['id']]) if n['id'] in crop else n for n in here if n['kind'] != 'stair' and n['id'] != 'terrace']; fr, pad = None, 4
    links = [q for q in m['links'] if {q['from'], q['to']} & ids and (lv != -9 or q['kind'] == 'path') and (lv == -9 or q['kind'] != 'path') and (lv != 8 or q['kind'] == 'ladder') and abs(q['points'][0][1] - (Y(lv) if -2 < lv < 8 else q['points'][0][1])) < .1 and not any(i.startswith('h_') for i in (q['from'], q['to']))]
    marks = [q for q in m['landmarks'] if q['place'] in ids and by[q['place']]['level'] == lv]
    niches = [q for q in m['niches'] if by[q['corridor']]['level'] == lv and not q['holds']]
    name = 'Grounds near the castle' if lv == -9 else 'Tower tops' if lv == 8 else m['levels'][str(lv)]
    svg, miss = plan.draw(here, links, (), [g for g in ghosts if g['id'] not in ids], marks, niches, (), fr, pad, (), name, lv)
    svg = re.sub(r' class=(\w+)>', r' class="\1">', svg)
    lost += [(lv, s) for s in miss]
    bs = [fr] if fr else [n['bounds'] for n in here]
    u0, u1 = min(-b['z1'] for b in bs) - pad, max(-b['z0'] for b in bs) + pad
    k = 374 / (u1 - u0)
    vb = re.match(r'<svg viewBox="0 0 (\S+) (\S+)"', svg); W, H = 374, float(vb.group(2))
    inner = svg.replace(vb.group(0), f'<svg x="8" y="66" width="{W}" height="{H}" viewBox="0 0 {W} {H}"', 1)
    step = next(s for s in (5, 10, 20, 25, 50, 100, 200) if s * k >= 50)
    top = 66 + H + 18; TW = W + 16
    key = [('Stairs, arrow points up', f'<path d="M14 {top+26}H40" class="up" marker-end="url(#a)"/>'),
           ('Door between two places', f'<circle cx="27" cy="{top+44}" r="2.6" class="door"/>'),
           ('Something to know the place by', f'<path d="M27 {top+57}l4 4l-4 4l-4 -4z" class="mark"/>'),
           ('Own room: the door opens into a room of its own size', f'<rect x="17" y="{top+74}" width="20" height="10" class="pocket" fill="#e7d3ee"/>'),
           ('Dashed grey: Entrance Hall and Great Hall, ground floor', f'<rect x="17" y="{top+92}" width="20" height="10" class="ghost" fill="none"/>')]
    if lv in (0, 8): key = key[:4]
    if lv == -9: key = [('Path', f'<path d="M14 {top+26}H40" class="path"/>')] + key[2:3]
    legend = ''.join(f'{g}<text x="48" y="{top+30+18*i}" class="k">{e(t)}</text>' for i, (t, g) in enumerate(key))
    sb = f'<path d="M14 {top}h{step*k:.1f}" stroke="#2b261d" stroke-width="3"/><text x="14" y="{top-4}" class="k" style="text-anchor:start">0</text><text x="{14+step*k:.1f}" y="{top-4}" class="k">{step} m</text>'
    TH = top + 30 + 18 * len(key)
    sub = ['North at the top. You enter by the front doors', 'at the left edge. Every floor is drawn in the same frame.'] if lv != -9 else ['North at the top. The front doors face the left edge.']
    doc = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {TW} {TH:.0f}" width="100%" role="img" aria-label="{e(name)}">
<title>{e(name)}, castle plan</title>
<style>{CSS}</style>
<defs><marker id="a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8z" fill="#7a2f12"/></marker></defs>
<rect width="100%" height="100%" fill="#faf6ec"/>
<text x="12" y="26" class="h">{e(name)}</text>{''.join(f'<text x="12" y="{42+13*i}" class="k" style="text-anchor:start">{e(t)}</text>' for i, t in enumerate(sub))}
{inner}
{sb}{legend}
</svg>
'''
    doc = doc.replace('<text x="48"', '<text style="text-anchor:start" x="48"')
    (out / f'{fn}.svg').write_text(doc); files.append((fn, name))
print('drew', len(files), 'floors;', 'labels that did not fit:', lost or 'none')
