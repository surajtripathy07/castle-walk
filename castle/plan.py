"""Draws map.json as plan.html: one floor per drawing, front doors at the left, north up, names on the drawing, readable at 390 px."""
import html, re

TIPS = {7: 'The one to learn. The marble stair arrives in the middle of the left side. Up the page, then right, is the Fat Lady. Down the page, the second turning is the trolls; go on and round two corners to the gargoyle at the bottom right.',
        6: 'From the stair hall, go up the page along the courtyard to the boys\' bathroom. The right edge is Slughorn\'s side.',
        5: 'Down the page from the stair hall is Boris and the prefects. At the top left, Ravenclaw. At the bottom right, Gregory.',
        4: 'The library is just above the stair hall. The Owlery way runs to the top edge. Below the stair hall, the armour way.',
        3: 'Defence is at the top left, Charms at the bottom left, the witch in the middle below the stair hall, the hospital wing at the right edge.',
        2: 'Myrtle is at the top left, round one corner. Below the stair hall, the Argyllshire corridor.',
        1: 'You arrive over the Entrance Hall. Classrooms are above the stair hall, a quiet side corridor below it.',
        0: 'You come in at the left edge. The Great Hall fills the bottom left. The stair is straight ahead, a little above the middle of the hall.',
        -1: 'Two cellars that do not meet. The cold one, upper half, winds to Slytherin. The bright one, lower half, goes to the kitchens.',
        8: 'Round rooms at the tops of the towers, drawn where they stand.',
        -9: 'The castle on its cliff. The gates are at the left, the lake at the bottom right, far below, the forest along the top. The beech and the tomb are waiting for you to choose their shore.'}
COL = dict(corridor='#f0e4c6', landing='#f6d58c', room='#cbd9e6', washroom='#bfe0da', hall='#b7cbe0', threshold='#f0e4c6', courtyard='#d3e3c3', tower='#cbd9e6', solid='#e6e1d8', ground='#d3e3c3', water='#b9d7e6', cave='#d8d2c6')
FONT, LINE = 10.5, 11
e = lambda s: html.escape(str(s))


def label(status):
    return {'open': 'IN THE FIRST CASTLE', 'closed for now': 'ADDED LATER'}.get(status, status.upper())


def wrap(s):
    """Two balanced lines when that makes the name narrower."""
    w = s.split()
    if len(w) < 2 or len(s) < 9: return [s]
    i = min(range(1, len(w)), key=lambda i: max(len(' '.join(w[:i])), len(' '.join(w[i:]))))
    return [' '.join(w[:i]), ' '.join(w[i:])]


class Labels:
    """Puts each name on its place, or beside it with a thin line, never over another name."""

    def __init__(self, W, H): self.W, self.H, self.used, self.out, self.lost = W, H, [], [], []

    def block(self, x, y, w, h): self.used.append((x - w / 2, y - h / 2, x + w / 2, y + h / 2))

    def put(self, s, x, y, box=None, cls=''):
        best = None
        for lines in ([s], wrap(s)):
            w, h = max(len(t) for t in lines) * FONT * .56 + 4, len(lines) * LINE + 1
            spots = [(x, y, 0)]
            if box:
                bx, by, bw, bh = box
                spots += [(x + (bw - w) / 2 * t, y + (bh - h) / 2 * u, 1 + abs(t) + abs(u)) for t in (0, .5, -.5, .95, -.95) for u in (0, .5, -.5, .95, -.95) if (bw > w or t == 0) and (bh > h or u == 0)]
                spots += [(bx + dx, by + dy, 9) for dx in (0, -bw / 3, bw / 3) for dy in (-(bh + h) / 2 - 1, (bh + h) / 2 + 1)] + [(bx + dx, by, 9) for dx in (-(bw + w) / 2 - 2, (bw + w) / 2 + 2)]
            for r in (12, 18, 24, 30, 38, 46, 56): spots += [(x + r * a * 1.4, y + r * b, 8 + r) for a, b in ((0, -1), (0, 1), (1, 0), (-1, 0), (.7, -.7), (-.7, -.7), (.7, .7), (-.7, .7))]
            for cx, cy, c in spots:
                cx = min(max(cx, w / 2 + 1), self.W - w / 2 - 1); cy = min(max(cy, h / 2 + 1), self.H - h / 2 - 1)
                a = (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
                if any(min(a[2], u[2]) - max(a[0], u[0]) > 0 and min(a[3], u[3]) - max(a[1], u[1]) > 0 for u in self.used): continue
                fits = box and w <= box[2] + 1 and h <= box[3] + 1
                c += (0 if fits else 6) + 1.5 * (len(lines) - 1)
                if best is None or c < best[0]: best = (c, cx, cy, a, lines)
        if not best: self.lost.append(s); return
        c, cx, cy, a, lines = best; self.used.append(a)
        if box:
            bx, by, bw, bh = box; qx, qy = min(max(cx, bx - bw / 2 + 2), bx + bw / 2 - 2), min(max(cy, by - bh / 2 + 2), by + bh / 2 - 2)
        else: qx, qy = x, y
        if max(a[0] - qx, qx - a[2], a[1] - qy, qy - a[3]) > 3: self.out.append(f'<path d="M{min(max(qx, a[0]), a[2]):.1f} {min(max(qy, a[1]), a[3]):.1f}L{qx:.1f} {qy:.1f}" class="lead"/>')
        for i, t in enumerate(lines): self.out.append(f'<text x="{cx:.1f}" y="{cy + FONT * .36 + (i - (len(lines) - 1) / 2) * LINE:.1f}"{f" class={cls}" if cls else ""}>{e(t)}</text>')


def draw(nodes, links, walks=(), ghosts=(), marks=(), niches=(), hides=(), frame=None, pad=2, extra=(), alt='', lv=0):
    bs = [frame] if frame else [n['bounds'] for n in nodes]
    u0, u1 = min(-b['z1'] for b in bs) - pad, max(-b['z0'] for b in bs) + pad
    v0, v1 = min(b['x0'] for b in bs) - pad, max(b['x1'] for b in bs) + pad
    W = 374; k = W / (u1 - u0); H = max((v1 - v0) * k, 60); sh = (H - (v1 - v0) * k) / 2
    U, V = lambda z: (-z - u0) * k, lambda x: (x - v0) * k + sh
    o = [f'<svg viewBox="0 0 {W} {H:.0f}" role="img" aria-label="{e(alt)}">']; lab = Labels(W, H)
    round_ = lambda n: n['kind'] in ('spiral', 'tower') or n['kind'] == 'solid' and n['id'].endswith('_base')

    def shape(n, cls, fill='none'):
        b = n['bounds']; x, y, w, h = U(b['z1']), V(b['x0']), (b['z1'] - b['z0']) * k, (b['x1'] - b['x0']) * k
        if round_(n): return f'<ellipse cx="{x + w / 2:.1f}" cy="{y + h / 2:.1f}" rx="{w / 2:.1f}" ry="{h / 2:.1f}" class="{cls}" fill="{fill}"/>'
        return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" class="{cls}" fill="{fill}"/>'
    area = lambda n: (n['bounds']['x1'] - n['bounds']['x0']) * (n['bounds']['z1'] - n['bounds']['z0'])
    for n in ghosts: o.append(shape(n, 'ghost'))
    flights = []
    for n in sorted(nodes, key=lambda n: (n['kind'] == 'stair', n['kind'] != 'solid', -area(n))):
        if n['kind'] == 'stair': flights.append(n); continue
        o.append(shape(n, 'pocket' if n['space'] == 'pocket' else n['kind'], '#e7d3ee' if n['space'] == 'pocket' else COL.get(n['kind'], '#eee')))
    d = ''
    for n in niches: d += f'M{U(n["z"])-1.1:.1f} {V(n["x"])-1.1:.1f}h2.2v2.2h-2.2z'
    if d: o.append(f'<path d="{d}" fill="#a2937a"/>')
    for n in flights:
        b, s = n['bounds'], n['stair']; o.append(shape(n, 'flight', '#fffaf0')); f, h = s['foot'], s['head']; az = abs(f[2] - h[2]) > abs(f[0] - h[0]); t = ''
        a0, a1 = (U(b['z1']), U(b['z0'])) if az else (V(b['x0']), V(b['x1'])); c0, c1 = (V(b['x0']), V(b['x1'])) if az else (U(b['z1']), U(b['z0'])); m = max(4, int((a1 - a0) / 3))
        for i in range(1, m): q = a0 + (a1 - a0) * i / m; t += f'M{q:.1f} {c0:.1f}V{c1:.1f}' if az else f'M{c0:.1f} {q:.1f}H{c1:.1f}'
        o.append(f'<path d="{t}" class="tread"/><path d="M{U(f[2]):.1f} {V(f[0]):.1f}L{U(h[2]):.1f} {V(h[0]):.1f}" class="up" marker-end="url(#a)"/>')
    for q in links:
        p = q['points']
        if q['kind'] == 'path': o.append('<path d="M' + 'L'.join(f'{U(a[2]):.1f} {V(a[0]):.1f}' for a in p) + '" class="path"/>')
        elif q['kind'] in ('door', 'secret') and not q['oneWay']: o.append(f'<circle cx="{U(p[0][2]):.1f}" cy="{V(p[0][0]):.1f}" r="2" class="door"/>')
    for pts in walks: o.append('<path d="M' + 'L'.join(f'{U(a[2]):.1f} {V(a[0]):.1f}' for a in pts) + '" class="walk"/>')
    o += [x(U, V) for x in extra]
    for q in hides:
        x, y = U(q['z']), V(q['x']); x, y = min(max(x, 7), W - 7), min(max(y, 7), H - 7); lab.block(x, y, 12, 12)
        o.append(f'<g><title>Hidden way {q["n"]}</title><circle cx="{x:.1f}" cy="{y:.1f}" r="5.6" class="hid"/><text x="{x:.1f}" y="{y+3.6:.1f}" class="q">{q["n"]}</text></g>')
    for q in marks:
        x, y = U(q['z']), V(q['x'])
        if q['cite'] and not any(abs(q['x'] - h['x']) + abs(q['z'] - h['z']) < 2 for h in hides): o.append(f'<path d="M{x:.1f} {y-3.6:.1f}l3.6 3.6l-3.6 3.6l-3.6 -3.6z" class="mark"/>'); lab.block(x, y, 6, 6)
    names = {q['label'] for q in marks if q['label']}
    want = []
    for n in nodes:
        if n['kind'] == 'stair':
            n = dict(n, short='Marble stair' if n['id'].startswith('marble') else '' if n['id'].startswith('back') else n['short'] if n['level'] != lv - 1 else '')
        if not n['short'] or n['short'] in names: continue
        names.add(n['short'])
        b = n['bounds']; bx = (U((b['z0'] + b['z1']) / 2), V((b['x0'] + b['x1']) / 2), (b['z1'] - b['z0']) * k, (b['x1'] - b['x0']) * k)
        want.append((n['kind'] in ('corridor', 'landing'), area(n), n['short'], bx))
    for _, _, s, bx in sorted(want): lab.put(s, bx[0], bx[1], bx)
    for q in marks:
        if q['label']: lab.put(q['label'], U(q['z']), V(q['x']), None, 'm')
    return '\n'.join(o + lab.out + ['</svg>']), lab.lost


def through(n, p, q):
    """Keeps the drawn walk in the middle of a corridor rather than cutting its corners."""
    b = n['bounds']; w, d = b['x1'] - b['x0'], b['z1'] - b['z0']
    if n['kind'] not in ('corridor', 'landing'): return [p, q]
    if w > d: return [p, [p[0], p[1], n['z']], [q[0], q[1], n['z']], q]
    return [p, [n['x'], p[1], p[2]], [n['x'], q[1], q[2]], q]


def write(m, times, out):
    nodes, by = m['nodes'], {n['id']: n for n in m['nodes']}; Y = lambda v: m['levelHeights'][str(v)]
    lines = {}
    for t in times[0][4] + next(t for t in times if t[0]['name'].startswith('Fat Lady to the gargoyle'))[4]: lines.setdefault(by[t['place']]['level'], []).append(through(by[t['place']], t['frm'], t['to']))
    inside = [n['bounds'] for n in nodes if 0 <= n['level'] <= 9]
    frame = dict(x0=min(b['x0'] for b in inside), x1=max(b['x1'] for b in inside), z0=min(b['z0'] for b in inside), z1=max(b['z1'] for b in inside))
    sec, lost = [], []
    for lv in (7, 6, 5, 4, 3, 2, 1, 0, -1, 8, -9):
        here = [n for n in nodes if (n['level'] == lv or lv == 8 and n['level'] == 9) and not n['id'].startswith('h_')]
        if 0 <= lv < 8:
            here += [n for n in nodes if n['kind'] == 'solid' and n['level'] < lv < 8 and n['bounds']['y1'] > Y(lv) + 1]
            # The flight that brings you up belongs on the floor it reaches as much as the one it leaves.
            here += [n for n in nodes if n['kind'] == 'stair' and n['level'] == lv - 1 and n['space'] == 'solid' and not n.get('inside') and abs(n['stair']['head'][1] - Y(lv)) < .02]
        if lv in (4, 5, 6): here += [by['courtyard']]
        if lv == 8: here = [n for n in here if n['kind'] != 'spiral' and n['id'] not in ('trapdoor_landing', 'girls_dorm')]
        else: here = [n for n in here if not (n['kind'] == 'solid' and any(o['kind'] in ('spiral', 'tower') and o['bounds']['x0'] == n['bounds']['x0'] and o['bounds']['z0'] == n['bounds']['z0'] for o in here))]
        here = [dict(n, short='') if n['kind'] == 'solid' and lv > 0 or n['id'] == 'courtyard' and lv > 1 else n for n in {n['id']: n for n in here}.values()]
        ids = {n['id'] for n in here}; ghosts = [by['entrance_hall'], by['great_hall']] if 0 < lv < 9 else [by['entrance_hall']] if lv == -1 else []
        wn = {w['id']: w['name'] for w in m['worlds']}; seen_, rows_ = {}, []
        for h in m['hiddenWays']:
            f = h['far']; here_ = by[h['spot']['place']]['level'] == lv; there = h['id'].startswith('h_') and by[f['place']]['level'] == lv
            if not (here_ or there): continue
            k_ = len(rows_) + 1; to = wn[f['world']] if 'world' in f else by[f['place']]['name']
            if there and not here_: to = by[h['spot']['place']]['name']
            to = re.sub(r', \w+ floor$', '', to); end = by[f['place']] if here_ and 'place' in f else by[h['spot']['place']] if there else None
            if end and end['level'] != lv and end['level'] < 8: to += ', ' + m['levels'][str(end['level'])].lower()
            how = h['opening'].replace('OPEN: no book says how it opened; ours', 'Our idea, no book says: it').replace('OPEN: no book says; ours', 'Our idea, no book says: it').replace('OPEN: ', 'Our idea: ').replace(' (no book says)', '')
            rows_.append(f'<li value="{k_}"><b>{e(h["name"])}</b> <i class="{"" if h["status"] == "open" else "open"}">{label(h["status"])}</i><span><u>Opens</u> {e(how)}.</span><span><u>Leads to</u> {e(to)}.</span></li>')
            seen_[h['id']] = k_
        hides = [dict(p, n=seen_[h['id']]) for h in m['hiddenWays'] if h['id'] in seen_ for p, on in ((h['spot'], True), (h['far'], h['id'].startswith('h_'))) if on and by[p['place']]['level'] == lv]
        hid = f'<h3>Hidden ways</h3><ol class="ways">{"".join(rows_)}</ol>' if rows_ else ''
        fr, pad = frame, 2
        if lv == -9:
            cast = dict(by['entrance_hall'], id='castle', short='The castle', kind='solid', bounds=dict(x0=-109, x1=95, z0=-135, z1=0, y0=0, y1=50))
            crop = {'lake': dict(by['lake']['bounds'], x1=235, z0=-190, z1=140), 'forest': dict(by['forest']['bounds'], x0=-285)}
            here = [cast] + [dict(n, bounds=crop[n['id']]) if n['id'] in crop else n for n in here if n['kind'] != 'stair' and n['id'] != 'terrace']; fr, pad = None, 4
        svg, miss = draw(here, [q for q in m['links'] if {q['from'], q['to']} & ids and (lv != -9 or q['kind'] == 'path') and (lv == -9 or q['kind'] != 'path') and (lv != 8 or q['kind'] == 'ladder') and abs(q['points'][0][1] - (Y(lv) if -2 < lv < 8 else q['points'][0][1])) < .1 and not any(i.startswith('h_') for i in (q['from'], q['to']))],
                         lines.get(lv, []), [g for g in ghosts if g['id'] not in ids], [q for q in m['landmarks'] if q['place'] in ids and by[q['place']]['level'] == lv], [q for q in m['niches'] if by[q['corridor']]['level'] == lv and not q['holds']], hides, fr, pad, (), 'Floor plan, front doors at the left, north at the top', lv)
        lost += [(lv, s) for s in miss]
        name = 'Grounds' if lv == -9 else 'Tower tops' if lv == 8 else m['levels'][str(lv)]
        li = ''.join(f'<li><b>{e(n["name"])}</b> <i class="{n["cert"].lower()}">{n["cert"]}</i>{" <i class=p>OWN ROOM</i>" if n["space"] == "pocket" else ""}</li>' for n in sorted(here, key=lambda n: n['name']) if n['kind'] not in ('solid', 'stair', 'spiral') and n['level'] in (lv, lv + 1) and n['id'] != 'castle')
        sec.append(f'<section id="f{lv}"><h2>{e(name)}</h2><p>{e(TIPS[lv])}</p>{svg}{hid}<details><summary>Every place here, and how sure we are</summary><ul>{li}</ul></details></section>')
    far = []
    for w in m['worlds']:
        if len(w['parts']) < 3: continue
        ns = [dict(p, short=p['name'], kind='corridor' if min(p['bounds']['x1'] - p['bounds']['x0'], p['bounds']['z1'] - p['bounds']['z0']) < 6 else 'room', space='pocket') for p in w['parts']]
        svg, miss = draw(ns, [dict(points=[j['at'], j['at']], kind='door', oneWay=False) for j in w['joins']], pad=9 if len(w['parts']) > 3 else 1, alt=w['name']); lost += [(w['id'], s) for s in miss]; far.append(f'<h3>{e(w["name"])}</h3>{svg}')
    far.append('<h3>Places with a name only, so far</h3><p>' + ', '.join(e(w['name']) for w in m['worlds'] if len(w['parts']) < 3) + '.</p>')
    btn = lambda v, t: f'<a href="#f{v}">{t}</a>'
    nav = '<div>' + ''.join(btn(v, t) for v, t in ((7, '7'), (6, '6'), (5, '5'), (4, '4'), (3, '3'), (2, '2'), (1, '1'), (0, 'G'))) + '</div><div>' + ''.join(btn(v, t) for v, t in ((-1, 'Dungeons'), (8, 'Towers'), (-9, 'Grounds'), ('far', 'Far'), ('time', 'Times'))) + '</div>'
    ms = lambda s: f'{int(s // 60)}:{int(s % 60):02d}'
    rows = ''.join(f'<tr><td>{e(j["name"])}</td><td>{d:.0f} m</td><td>{ms(w)}</td><td>{ms(r)}</td></tr>' for j, d, w, r, _ in times)
    out.write_text(f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Castle plan</title>
<style>
:root{{color-scheme:light}}*{{box-sizing:border-box}}html{{scroll-padding-top:104px}}body{{margin:0;background:#faf6ec;color:#2b261d;font:16px/1.45 Georgia,serif}}main{{max-width:620px;margin:auto;padding:8px}}
h1{{font-size:26px;margin:12px 0 4px}}h2{{font-size:24px;margin:34px 0 2px}}h3{{font-size:18px;margin:18px 0 4px}}p{{margin:4px 0 10px}}
nav{{position:sticky;top:0;background:#2b261d;padding:4px;z-index:2}}nav div{{display:flex;max-width:620px;margin:auto}}nav a{{flex:1 1 auto;min-height:44px;display:flex;align-items:center;justify-content:center;margin:1px;border-radius:5px;background:#463e30;color:#fbeecb;font:bold 14px Helvetica,Arial,sans-serif;text-decoration:none}}nav div:first-child a{{flex:1 1 0;font-size:17px}}nav a:focus-visible,summary:focus-visible{{outline:3px solid #d0331c;outline-offset:-3px}}
svg{{display:block;width:100%;height:auto;background:#fffdf7;border:1px solid #cfc6b2;border-radius:4px}}
svg text{{font:bold {FONT}px Helvetica,Arial,sans-serif;text-anchor:middle;fill:#1d1a14;paint-order:stroke;stroke:#fffdf7;stroke-width:2.8px;stroke-linejoin:round}}svg text.m{{fill:#0f5a45}}svg text.q{{fill:#fff;stroke:none;font-size:10px}}
rect,ellipse{{stroke:#4c463b;stroke-width:.9}}.corridor,.landing,.threshold{{stroke:#c3b48d;stroke-width:.5}}.solid{{stroke:#b9b2a4}}.ground,.water,.courtyard{{stroke:#9fb08c;stroke-width:.6}}.pocket{{stroke:#7a3f91;stroke-width:1.2;stroke-dasharray:2.5 2}}.ghost{{stroke:#b9b2a4;stroke-dasharray:3 3;stroke-width:.8}}.flight{{stroke:#7a5a1e}}
.tread{{stroke:#c9a25a;stroke-width:.6;fill:none}}.up{{stroke:#7a2f12;stroke-width:1.5}}.door{{fill:#fffdf7;stroke:#4c463b;stroke-width:.8}}.path{{stroke:#8a7a52;stroke-width:1.8;stroke-dasharray:5 3;fill:none}}.walk{{stroke:#d0331c;stroke-width:2.4;fill:none;stroke-linecap:round;stroke-linejoin:round;opacity:.85}}.lead{{stroke:#6b6353;stroke-width:.7;fill:none}}.mark{{fill:#1f7a61;stroke:#fffdf7;stroke-width:.7}}.hid{{fill:#4a2a6b;stroke:#fffdf7;stroke-width:1}}
.key{{display:grid;grid-template-columns:auto 1fr;gap:6px 10px;margin:10px 0;font-size:15px;align-items:center}}.key svg{{width:26px;border:0;background:none}}
ol.ways{{padding-left:26px;margin:4px 0}}ol.ways li{{margin:0 0 12px}}ol.ways span{{display:block;font-size:15px}}u{{text-decoration:none;color:#5b5344;font-style:italic}}summary{{min-height:44px;padding:11px 0;color:#5a2a12;font-weight:bold;cursor:pointer}}ul{{padding-left:20px;margin:0 0 10px}}li{{margin:0 0 5px}}
i{{font:bold 11px Helvetica,Arial,sans-serif;padding:1px 5px;border-radius:3px;background:#dfe8d6;color:#2f4a1e}}i.fan{{background:#d9e2f0;color:#22406b}}i.open{{background:#f6dcc4;color:#78380a}}i.connector{{background:#e8e4da;color:#5a5348}}i.p{{background:#e7d3ee;color:#4f2063}}
table{{border-collapse:collapse;width:100%;font-size:15px}}td,th{{border-bottom:1px solid #cfc6b2;padding:6px 4px;text-align:left;vertical-align:top}}
</style></head><body><svg width="0" height="0" style="position:absolute;border:0"><defs><marker id="a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8z" fill="#7a2f12"/></marker></defs></svg>
<nav aria-label="Floors">{nav}</nav><main><h1>Castle plan</h1>
<p>You walk in at the <b>left edge</b>, toward the right. <b>Top</b> is your left hand, north. <b>Bottom</b> is your right hand, the lake side. Every floor sits in the same frame, so a spot on one is right under the same spot on the next.</p>
<div class="key"><svg viewBox="0 0 26 14"><path d="M2 7H24" class="walk"/></svg><span>The walk to learn: Great Hall to the trolls, then Fat Lady to gargoyle</span>
<svg viewBox="0 0 26 14"><rect x="3" y="2" width="20" height="10" class="pocket" fill="#e7d3ee"/></svg><span>Own room: a door here opens into a room of any size</span>
<svg viewBox="0 0 26 14"><circle cx="13" cy="7" r="5.6" class="hid"/><text x="13" y="10.6" class="q">1</text></svg><span>Hidden way, listed under the drawing</span>
<svg viewBox="0 0 26 14"><path d="M4 7H20" class="up" marker-end="url(#a)"/></svg><span>Stairs, pointing up</span>
<svg viewBox="0 0 26 14"><path d="M13 3l4 4l-4 4l-4 -4z" class="mark"/></svg><span>Something to know the place by</span></div>
{''.join(sec)}
<section id="ffar"><h2>Far places</h2><p>Not part of the castle's own plan. Each can be built later without moving a stone here.</p>{''.join(far)}</section>
<section id="ftime"><h2>How long it takes</h2><p>Walking at 1.5 metres a second, running at 3.6.</p><table><tr><th>Way</th><th>Far</th><th>Walk</th><th>Run</th></tr>{rows}</table></section>
<p><i>BOOK</i> the seven books say so. <i class="fan">FAN</i> placed from LukeGki's floor notes (hogwartslukegki.wordpress.com), with thanks. <i class="open">OPEN</i> our choice, and a reader could argue with it. <i class="connector">CONNECTOR</i> a plain way between places, nothing to argue about.</p></main></body></html>''')
    if lost: print('names with no room on the drawing:', lost)
