#!/usr/bin/env python3
"""Proves map.json holds together on foot. Exit code 1 if anything is wrong."""
import collections, itertools, json, math, pathlib, re, sys
import walk

HERE = pathlib.Path(__file__).resolve().parent
HALL = HERE.parent / 'hall'
m = json.loads((HERE / 'map.json').read_text())
pocket = lambda n: n['space'] == 'pocket'
nodes = m['nodes']; by = {n['id']: n for n in nodes}; links = m['links']
bad, WALL, EPS = [], .7, .011
MAX_STAIR, MAX_PATH = .18 / .32 + .04, .3


def test(name, fn):
    before = len(bad); info = fn(); n = len(bad) - before
    print(f"{'ok  ' if not n else 'FAIL'} {name}{': ' + info if info else ''}")


def fail(s): bad.append(s); print('     -', s)


def box(n, reserve=False):
    b = dict(n['bounds'])
    if reserve and 'reserve' in n: b.update(n['reserve'])
    return b


def edge_gap(n, p):
    b = n['bounds']
    out = max(b['x0'] - p[0], p[0] - b['x1'], b['z0'] - p[2], p[2] - b['z1'])
    return abs(out)


def within(n, p): b = n['bounds']; return b['x0'] - EPS <= p[0] <= b['x1'] + EPS and b['z0'] - EPS <= p[2] <= b['z1'] + EPS


def ends():
    if len(by) != len(nodes): fail('two places share an id')
    for e in links:
        for k in ('from', 'to'):
            if e[k] not in by: fail(f"{e['id']} {k} '{e[k]}' is not a place")
        if e['from'] == e['to']: fail(f"{e['id']} joins {e['from']} to itself")
    c = 0
    for n in nodes:
        if 'stair' not in n: continue
        c += 1
        pts = [p for e in links for p, q in ((e['points'][-1], e['to']), (e['points'][0], e['from'])) if q == n['id']]
        for which in ('foot', 'head'):
            y = n['stair'][which][1]
            if not any(abs(p[1] - y) < EPS for p in pts): fail(f"stair {n['id']} has no {which} link")
        for p in pts:
            if min(abs(p[1] - n['stair'][w][1]) for w in ('foot', 'head')) > EPS: fail(f"stair {n['id']} joined part-way up")
    return f'{len(links)} links, {c} staircases, every one joined at foot and head'


def reach():
    need = {n['id'] for n in nodes if n['kind'] != 'solid'}
    sure = walk.Graph(m).reach('terrace')
    back = {}
    for e in links:
        if e['reliable'] and not e['oneWay']: back.setdefault(e['to'], set()).add(e['from']); back.setdefault(e['from'], set()).add(e['to'])
    home = {'terrace'}; todo = ['terrace']
    while todo:
        for a in back.get(todo.pop(), ()):
            if a not in home: home.add(a); todo.append(a)
    extras = need - (sure & home)
    tricky = walk.Graph(m, reliable=False).reach('terrace')
    for i in sorted(need - tricky): fail(f'{i} cannot be reached at all')
    expected = {'requirement', 'lake', 'swivel'} | {w['id'] for w in m['hiddenWays'] if w['id'].startswith('h_')}
    for i in sorted(extras - expected): fail(f'{i} has no reliable way there and back')
    return f'{len(need - extras)} places by sure ways, {len(extras)} more only by a hidden or swinging way'


def meet():
    for e in links:
        for p, k in ((e['points'][0], 'from'), (e['points'][-1], 'to')):
            n, o = by[e[k]], by[e['to' if k == 'from' else 'from']]
            nested = o.get('inside') == n['id'] and within(n, p)
            in_tower = (n['kind'] == 'spiral' or o['kind'] == 'spiral' or e['kind'] in ('ladder', 'secret') and e['oneWay'] or e['kind'] == 'ladder') and within(n, p)
            if not (nested or in_tower or edge_gap(n, p) <= WALL): fail(f"{e['from']} -> {e['to']}: {k} end is {edge_gap(n, p):.1f} m from the wall of {n['id']}")
            ys = [n['stair']['foot'][1], n['stair']['head'][1]] if 'stair' in n else [n['y']]
            if min(abs(p[1] - y) for y in ys) > EPS: fail(f"{e['from']} -> {e['to']}: height {p[1]} does not meet {n['id']} at {ys}")
        if e['kind'] not in ('path', 'ladder', 'water') and not e['oneWay'] and math.dist(e['points'][0], e['points'][-1]) > EPS: fail(f"{e['id']} jumps")
    # A door needs room to be a door, not just a shared corner.
    for e in links:
        if e['kind'] in ('path', 'ladder', 'water') or e['oneWay']: continue
        a, b = box(by[e['from']]), box(by[e['to']])
        wx = min(a['x1'], b['x1']) - max(a['x0'], b['x0']); wz = min(a['z1'], b['z1']) - max(a['z0'], b['z0'])
        if max(wx, wz) < 1.2: fail(f"{e['from']} -> {e['to']} share only {max(wx, wz):.2f} m of wall")
    for k in m['landmarks']:
        if not within(by[k['place']], (k['x'], k['y'], k['z'])): fail(f"landmark {k['name']} is outside {k['place']}")
    return f'{2 * len(links)} link ends and {len(m["landmarks"])} landmarks on the wall and at the floor of their place'


def slopes():
    worst = 0
    for n in nodes:
        if 'stair' not in n or pocket(n): continue
        s = n['stair']; k = s['rise'] / s['run']; b = n['bounds']
        if n['kind'] == 'stair':
            worst = max(worst, k)
            if k > MAX_STAIR: fail(f"{n['id']} too steep: {k:.2f}")
            flat = math.dist(s['foot'][::2], s['head'][::2])
            if abs(flat - s['run'] - s['flats']) > EPS or max(b['x1'] - b['x0'], b['z1'] - b['z0']) < flat - EPS: fail(f"{n['id']}: run {s['run']} does not fit its footprint")
        else:
            r = min(b['x1'] - b['x0'], b['z1'] - b['z0']) / 2 * .7; turns = s['run'] / (2 * math.pi * r)
            if k > .95: fail(f"{n['id']} spiral too steep: {k:.2f}")
            if turns > .5 and s['rise'] / turns < 2.1: fail(f"{n['id']} spiral has {s['rise'] / turns:.1f} m headroom")
    for e in links:
        if e['kind'] != 'path': continue
        p, q = e['points'][0], e['points'][-1]; run = sum(math.dist(a[::2], b[::2]) for a, b in zip(e['points'], e['points'][1:]))
        if abs(p[1] - q[1]) / max(run, .01) > MAX_PATH: fail(f"path {e['from']} -> {e['to']} too steep")
        for a, b in zip(e['points'], e['points'][1:]):
            if abs(a[1] - b[1]) / max(math.dist(a[::2], b[::2]), .01) > MAX_PATH + .01: fail(f"path {e['from']} -> {e['to']} too steep at one turn")
    return f'steepest straight stair {math.degrees(math.atan(worst)):.0f} degrees'


def overlaps():
    c = 0
    for a, b in itertools.combinations(nodes, 2):
        if a.get('inside') == b['id'] or b.get('inside') == a['id']: continue
        if pocket(a) or pocket(b): continue
        A, B = box(a, True), box(b, True); c += 1
        o = [min(A[k + '1'], B[k + '1']) - max(A[k + '0'], B[k + '0']) for k in 'xyz']
        if min(o) > .02: fail(f"{a['id']} and {b['id']} overlap by {o[0]:.1f} x {o[2]:.1f} m, {o[1]:.1f} m high")
    for e in links:
        if e['kind'] != 'path': continue
        for p, q in zip(e['points'], e['points'][1:]):
            for i in range(1, 40):
                r = [p[k] + (q[k] - p[k]) * i / 40 for k in range(3)]
                for n in nodes:
                    if n['id'] not in (e['from'], e['to']) and within(n, r) and n['bounds']['y0'] <= r[1] + 1 <= n['bounds']['y1']: fail(f"path {e['from']} -> {e['to']} runs through {n['id']}"); break
    return f'{c} pairs compared in height as well as plan, with the Great Hall\'s sliding room kept clear'


SIDES = dict(left=('x0', -1), right=('x1', 1), front=('z1', 1), back=('z0', -1))


def dead_ends():
    shut = 0
    for n in nodes:
        if n['kind'] not in ('corridor', 'landing', 'threshold') or pocket(n): continue
        b = n['bounds']; mine = [(p, e) for e in links for p, q in ((e['points'][0], e['from']), (e['points'][-1], e['to'])) if q == n['id']]
        says = n.get('ends', {})
        if len(mine) < 2: fail(f"{n['id']} has only {len(mine)} way in or out")
        if n['kind'] == 'landing': continue
        long_x = b['x1'] - b['x0'] > b['z1'] - b['z0']
        for side in (('left', 'right') if long_x else ('front', 'back')):
            k, s = SIDES[side]; ax = 0 if k[0] == 'x' else 2
            # 5.1 m: a corridor's own width, so a side turning at its corner counts as its end.
            if any(abs(p[ax] - b[k]) <= 5.1 for p, _ in mine): continue
            if side not in says: fail(f"{n['id']} ends in a bare wall on the {side}"); continue
            shut += 1
        for side, what in says.items():
            if 'window' not in what: continue
            k, s = SIDES[side]; pr = dict(b); pr[k[0] + '0'], pr[k[0] + '1'] = sorted((b[k] + s * .1, b[k] + s * 1.5))
            for o in nodes:
                if o['id'] == n['id'] or pocket(o) or o['kind'] in ('courtyard', 'ground', 'water'): continue
                B = o['bounds']
                if min(min(pr[c + '1'], B[c + '1']) - max(pr[c + '0'], B[c + '0']) for c in 'xz') > .5 and B['y0'] <= b['y0'] + 1.5 < B['y1'] and 'niche' not in what: fail(f"window at the {side} of {n['id']} looks into {o['id']}")
    return f'{shut} corridor ends closed by something named; none by a bare wall'


def built():
    js = (HALL / 'c/src/layout.js').read_text(); rq = (HALL / 'requirement/src/layout.js').read_text()
    ent = {k: float(v) for k, v in re.findall(r'(\w+):\s*(-?[\d.]+)', re.search(r'ENT\s*=\s*\{([^}]*)\}', js).group(1))}
    cor = {k: float(v) for k, v in re.findall(r'(\w+):\s*(-?[\d.]+)', re.search(r'COR\s*=\s*\{([^}]*)\}', rq).group(1))}
    room = {k: float(v) for k, v in re.findall(r'(\w+):\s*(-?[\d.]+)', re.search(r'ROOM\s*=\s*\{([^}]*)\}', rq).group(1))}
    X, Z = lambda lz: 11.75 - lz, lambda lx: lx - 13
    want = {
        'entrance_hall': (X(ent['z1']), X(ent['z0']), Z(ent['x0']), Z(ent['x1'])),
        'marble1': (X(ent['z1']), X(ent['stairZ']), Z(ent['footX'] - ent['run'] * ent['steps']), Z(ent['footX'])),
        'hall_landing': (X(ent['z1']), X(ent['stairZ']), Z(ent['x0']), Z(ent['footX'] - ent['run'] * ent['steps'])),
        'first_passage': (X(ent['upZ'] + ent['upHW']), X(ent['upZ'] - ent['upHW']), Z(ent['upEnd']), Z(ent['x0'])),
        'ground_corridor': (X(ent['corEnd']), X(ent['z1']), Z(-ent['corHW']), Z(ent['corHW'])),
        'barnabas': (45, 45 + cor['z'], -51.5 - cor['x'], -51.5 + cor['x']),
        'requirement': (45 + room['z1'], 45 + room['z0'], -51.5 - room['x'], -51.5 + room['x']),
    }
    for k, w in want.items():
        b = by[k]['bounds']
        for a, v in zip(('x0', 'x1', 'z0', 'z1'), w):
            if abs(b[a] - v) > .02: fail(f"{k}.{a} is {b[a]}, the built room has {v:.2f}")
    # The two small doors need bare wall: clear of the piers beside the great doors, the columns and the hourglasses.
    vest = float(re.search(r'vest: ([\d.]+)', js).group(1)); cols = [tuple(map(float, q)) for q in re.findall(r'\[(-?[\d.]+), ([\d.]+)\]', re.search(r'ENT_COLS = (.*?);', js).group(1))]
    hours = [float(v) for v in re.findall(r'x: (-?[\d.]+)', re.search(r'HOURS = (.*?);', js).group(1))]; FRAME = 1.19
    for room in ('first_years_room', 'broom_closet'):
        p = next(e for e in links if e['to'] == room)['points'][0]; at, near = p[2] + 13, p[0] > 0
        stops = [(x, .4) for x, z in cols if (z < 12) == near] + ([(vest, .3), (-vest, .3)] + [(x, .88) for x in hours] if near else [(0, ent['corHW'] + .64)])
        for x, half in stops:
            if abs(at - x) < FRAME + half: fail(f"the door to {room} is partly behind something at local x {x}")
    if abs(ent['rise'] * ent['steps'] - m['firstRise']) > EPS: fail('floor height no longer matches the built stair')
    return f'{len(want)} places match the finished rooms\' own numbers'


def journeys():
    g = walk.Graph(m)

    def headings(trail):
        out, last = [], None
        for t in trail:
            b = g.nodes[t['place']]['bounds']; dx, df = t['to'][0] - t['frm'][0], -(t['to'][2] - t['frm'][2])
            w, d = b['x1'] - b['x0'], b['z1'] - b['z0']
            # On a small landing the body keeps the stair's heading; only the next corridor decides the turn.
            if g.nodes[t['place']]['kind'] != 'landing' and max(w, d) > 1.5 * min(w, d): last = (math.copysign(1, dx), 0) if w > d else (0, math.copysign(1, df))
            out.append(last)
        return out
    allways = walk.Graph(m, reliable=False); secs = {}
    for j in m['journeys']:
        dist, w, r, trail = (allways if j.get('tricks') else g).journey(j); h = headings(trail); secs[j['name']] = w
        for place, side in j['turns']:
            i = next((i for i, t in enumerate(trail) if t['place'] == place and i), None)
            if i is None: fail(f"{j['name']}: never walks along {place}"); continue
            a, b = h[i - 1], h[i]
            if not (a and b): fail(f"{j['name']}: no heading at {place}"); continue
            c = a[0] * b[1] - a[1] * b[0]; got = 'left' if c > 0 else 'right' if c < 0 else 'straight on'
            if got != side: fail(f"{j['name']}: turn into {place} is {got}, the book says {side}")
        if 'corners' in j:
            stop = next((i for i, t in enumerate(trail) if t['place'] == j['cornersBefore']), None)
            # The turn into the place itself is the corner round which the book sees it, so it counts.
            hs = [x for x in h[:stop + 1] if x]; got = sum(a != b for a, b in zip(hs, hs[1:]))
            if got < j['corners']: fail(f"{j['name']}: {got} corners before {j['cornersBefore']}, the book has {j['corners']}")
        if 'sight' in j:
            t = next(t for t in trail if t['place'] == j['sight'][0])
            if t['metres'] < j['sight'][1]: fail(f"{j['name']}: only {t['metres']:.0f} m of view along {j['sight'][0]}")
        if j['leastMinutes'] and w / 60 < j['leastMinutes']: fail(f"{j['name']} takes {w / 60:.1f} min, too short")
        if j['mostMinutes'] and w / 60 > j['mostMinutes']: fail(f"{j['name']} takes {w / 60:.1f} min, too long")
        print(f"     {j['name']}: {dist:.0f} m, {w / 60:.1f} min walking, {r / 60:.1f} running")
    for j in m['journeys']:
        o = j.get('quickerThan')
        if o and secs[j['name']] >= secs[o]: fail(f"{j['name']} is no quicker than {o}")
    for n in m['nearer']:
        a, b = (cost(g, n['start'], None, n[k]) for k in ('near', 'far'))
        print(f"     from {n['start']}: {n['near']} {a / 60:.1f} min, {n['far']} {b / 60:.1f} min")
        if a >= b: fail(f"{n['near']} should be nearer {n['start']} than {n['far']} is ({n['cite']})")
    for n in range(2, 7):
        a, b = by[f'marble{n}']['stair']['head'], by[f'marble{n + 1}']['stair']['foot']
        if math.dist(a, b) > 6: fail(f'{math.dist(a, b):.0f} m of landing between marble flights {n} and {n + 1}')
    b, q = by['barnabas']['bounds'], by['requirement']['bounds']
    if not q['x1'] <= b['x0'] + EPS: fail('the blank wall is not on the left of someone coming from the Fat Lady')
    return f"{len(m['journeys'])} book journeys walked in order, turns and corners as written"


def cost(g, a, p, b, q=None):
    """Walking seconds from a (at p) to b (at q, or where you first enter it)."""
    f, w = m['speeds']['stairFactor'], m['speeds']['walk']
    trail = g.route(a, b, p)
    if trail is None: return math.inf
    s = sum(t['metres'] / (f if t['stair'] else 1) + t['extra'] for t in trail)
    if q: s += math.dist(trail[-1]['path'][-1] if trail else p, q)
    return s / w


def corridors():
    wide = m['niches'][0]; c = 0
    for n in nodes:
        if n['kind'] != 'corridor' or pocket(n): continue
        b = n['bounds']; x, z = b['x1'] - b['x0'], b['z1'] - b['z0']; w = min(x, z); c += 1
        if n.get('built') or n.get('narrow') or n['level'] == -9: continue
        if w - 2 * wide['depth'] < 3: fail(f"{n['id']} is {w:.1f} m wide: portraits and armour both sides leave under 3 m")
        if b['y1'] - b['y0'] < 4: fail(f"{n['id']} is only {b['y1'] - b['y0']:.1f} m high")
        along = 'x' if x > z else 'z'; L_ = max(x, z)
        if L_ < 12: continue
        # Something to recognise: a named thing on the wall, or a hidden door. Plain doors and niches do not count.
        pts = sorted([b[along + '0'], b[along + '1']] + [k[along] for k in m['landmarks'] if k['place'] == n['id']] + [p[0 if along == 'x' else 2] for e in links for p in (e['points'][0], e['points'][-1]) if n['id'] in (e['from'], e['to']) and e['kind'] == 'corridor'])
        gap = max(q - p for p, q in zip(pts, pts[1:]))
        if gap > 32: fail(f"{n['id']} has {gap:.0f} m with nothing to recognise")
    by_wall = {}
    for k in m['niches']:
        n = by[k['corridor']]; b = n['bounds']
        if not within(n, (k['x'], k['y'], k['z'])) or edge_gap(n, (k['x'], k['y'], k['z'])) > EPS and min(abs(k['x'] - b['x0']), abs(k['x'] - b['x1']), abs(k['z'] - b['z0']), abs(k['z'] - b['z1'])) > EPS: fail(f"niche {k['id']} is not on a wall of {n['id']}")
        if k['height'] > b['y1'] - b['y0']: fail(f"niche {k['id']} is taller than {n['id']}")
        by_wall.setdefault((k['corridor'], k['wall']), []).append(k)
        for e in links:
            if n['id'] not in (e['from'], e['to']) or k['holds']: continue
            for p in (e['points'][0], e['points'][-1]):
                if math.dist((p[0], p[2]), (k['x'], k['z'])) < 1.6: fail(f"niche {k['id']} blocks the way {e['from']} -> {e['to']}")
    for (c_, w_), ks in by_wall.items():
        v = sorted(k['x'] + k['z'] for k in ks)  # one of the two is the same along a wall
        if any(q - p < 1.6 for p, q in zip(v, v[1:])): fail(f'niches overlap on the {w_} wall of {c_}')
    return f"{c} corridors wide and high enough, {len(m['niches'])} niches clear of doors, no long blank reach"


def pockets():
    c = v = 0
    for n in nodes:
        if n['space'] not in ('solid', 'pocket'): fail(f"{n['id']} is neither solid nor pocket")
        if not pocket(n): continue
        c += 1; t = n['trueSize']
        if min(t.values()) < 1: fail(f"{n['id']} has no size of its own")
        doors = [e for e in links if n['id'] in (e['from'], e['to'])]
        if not doors: fail(f"{n['id']} has no door")
        for e in doors:
            if not e.get('portal'): fail(f"{e['id']} joins pocket {n['id']} but is not marked as a portal")
            if e['oneWay']: fail(f"{n['id']} has no way back through {e['id']}")
            o = by[e['to'] if e['from'] == n['id'] else e['from']]
            if pocket(o): continue
            p = e['points'][0 if e['from'] == o['id'] else -1]
            if edge_gap(o, p) > WALL and o['kind'] != 'spiral': fail(f"the doorway of {n['id']} is not in a wall of {o['id']}")
            b = o['bounds']; on_x = min(abs(p[0] - b['x0']), abs(p[0] - b['x1'])) < min(abs(p[2] - b['z0']), abs(p[2] - b['z1']))
            room = min(p[2] - b['z0'], b['z1'] - p[2]) if on_x else min(p[0] - b['x0'], b['x1'] - p[0])
            if o['kind'] != 'spiral' and room < .6: fail(f"the doorway of {n['id']} does not fit the wall of {o['id']}")
        if 'windowView' not in n: fail(f"{n['id']} does not say what its windows see"); continue
        w = n['windowView']
        if not w: continue
        v += 1
        for w in n.get('windowViews', [w]):
            d = dict(left=(-1, 0), right=(1, 0), front=(0, 1), back=(0, -1))[w['facing']]
            for far in (1, 5, 15, 30):
                q = (w['x'] + d[0] * far, w['y'], w['z'] + d[1] * far)
                for o in nodes:
                    if not pocket(o) and o['kind'] not in ('ground', 'water', 'courtyard') and within(o, q) and o['bounds']['y0'] < q[1] < o['bounds']['y1']: fail(f"the window of {n['id']} would look into {o['id']}")
    return f'{c} pockets, each with a doorway that fits, a way back and its own size; {v} with an outside view'


def hidden():
    worlds = {w['id']: w for w in m['worlds']}; used = set(); shut = 0; g0, g1 = walk.Graph(m), walk.Graph(m, reliable=False)
    for h in m['hiddenWays']:
        for k in ('seen', 'opening', 'through', 'back', 'status', 'cite', 'cert'):
            if not h.get(k): fail(f"{h['id']} has no '{k}'")
        if h['status'] not in ('open', 'closed for now', 'caved in'): fail(f"{h['id']}: status {h['status']}")
        s = h['spot']; n = by.get(s['place'])
        if not n: fail(f"{h['id']} starts nowhere"); continue
        if not within(n, (s['x'], s['y'], s['z'])): fail(f"{h['id']} is not in {n['id']}")
        r = h['returnTo']
        if r['place'] != s['place'] or math.dist((r['x'], r['z']), (s['x'], s['z'])) > 1 or r['facing'] == s['facing']: fail(f"{h['id']} does not bring you back out where you went in")
        f = h['far']
        if ('world' in f) == ('place' in f): fail(f"{h['id']} needs one far end"); continue
        if not f.get('facing'): fail(f"{h['id']} does not say which way you face on arrival")
        if 'world' in f:
            if f['world'] not in worlds: fail(f"{h['id']} leads to {f['world']}, which is not there"); continue
            used.add(f['world'])
            if not any(q['bounds']['x0'] <= f['x'] <= q['bounds']['x1'] and q['bounds']['z0'] <= f['z'] <= q['bounds']['z1'] and abs(f['y'] - q['bounds']['y0']) < EPS for q in worlds[f['world']]['parts']): fail(f"{h['id']} arrives outside {f['world']}")
            if h['status'] == 'open': fail(f"{h['id']} is open but {f['world']} is not built")
        elif not within(by[f['place']], (f['x'], f['y'], f['z'])): fail(f"{h['id']} arrives outside {f['place']}")
        shut += h['status'] != 'open'
        if h['id'].startswith('h_'):
            a, b = [s['x'], s['y'], s['z']], [f['x'], f['y'], f['z']]
            t0, t1 = cost(g0, s['place'], a, f['place'], b), cost(g1, s['place'], a, f['place'], b)
            if t1 >= t0: fail(f"{h['id']} is no shorter than walking round ({t1:.0f} s against {t0:.0f} s)")
        if 'shorterBetween' in h:
            p, q = h['shorterBetween']; a, b = [p['x'], p['y'], p['z']], [q['x'], q['y'], q['z']]
            t0, t1 = cost(g0, p['place'], a, q['place'], b), cost(g1, p['place'], a, q['place'], b)
            print(f"     {h['name']}, landing to landing: {t1:.0f} s against {t0:.0f} s by the stairs")
            if t1 >= t0: fail(f"{h['id']} does not beat the stairs from landing to landing")
    t = next(h for h in m['hiddenWays'] if h['id'] == 'h_tapestry')['far']; b = by[t['place']]['bounds']
    if abs((t['x'] - b['x0']) / (b['x1'] - b['x0']) - .5) > .08: fail('the trick-step tapestry is not about halfway along its corridor (B4 c25)')
    for w in worlds.values():
        ids = {p['id']: p['bounds'] for p in w['parts']}; seen = {w['parts'][0]['id']}
        for a, b in itertools.combinations(ids.values(), 2):
            if min(min(a[k + '1'], b[k + '1']) - max(a[k + '0'], b[k + '0']) for k in 'xyz') > .02: fail(f"two parts of {w['id']} overlap")
        for j in w['joins']:
            for k in ('from', 'to'):
                b = ids[j[k]]; p = j['at']
                if abs(max(b['x0'] - p[0], p[0] - b['x1'], b['z0'] - p[2], p[2] - b['z1'])) > EPS: fail(f"{w['id']}: {j['from']} -> {j['to']} misses {j[k]}")
            if j['from'] in seen: seen.add(j['to'])
        if set(ids) - seen: fail(f"{w['id']}: no way to {set(ids) - seen}")
        if w['id'] not in used: fail(f"nothing leads to {w['id']}")
        # Far places must stay changeable on their own: nothing in the castle may name their parts.
        castle = {i for e in links for i in (e['from'], e['to'])} | set(by)
        if castle & (set(ids) | {w['id']}): fail(f"the castle's own list depends on {w['id']}")
    for need in ('w_honeydukes', 'w_mirror', 'w_gregory', 'w_willow', 'w_hogshead', 'w_road', 'w_chamber', 'w_trapdoor'):
        if need not in {h['id'] for h in m['hiddenWays']}: fail(f'{need} is missing')
    for v in m['movingStairs']:
        if v['stair'].startswith('marble'): fail('the marble stair must never move')
        a = v['arrives']
        if not within(by[v['swingsTo']], (a['x'], a['y'], a['z'])): fail(f"{v['stair']} swings to nowhere")
        if walk.Graph(m).route(v['swingsTo'], 'marble1') is None: fail(f"{v['stair']} could strand you")
    return f"{len(m['hiddenWays'])} placed ({shut} shut for now), {len(worlds)} far places on their own origins, {len(m['movingStairs'])} swinging flights that all lead back to the marble stair"


def marks():
    """OPEN has to mean "a reader could argue with this", so a plain way may not carry it and a claim may not hide as a plain way."""
    kinds = {'BOOK', 'FAN', 'OPEN', 'CONNECTOR'}; c = collections.Counter()
    for k in ('nodes', 'links', 'landmarks', 'niches', 'hiddenWays', 'worlds'):
        for x in m[k]:
            if x['cert'] not in kinds: fail(f"{k}: {x.get('id') or x.get('name')} has mark {x['cert']!r}")
            if k == 'nodes': c[x['cert']] += 1
            if x['cert'] in ('BOOK', 'OPEN') and not x['cite'] and x.get('kind') != 'solid' and k != 'links': fail(f"{k}: {x.get('id') or x.get('name')} is {x['cert']} with no passage named")
    for h in m['hiddenWays']:
        if h['cert'] == 'CONNECTOR': fail(f"{h['name']}: a hidden way is always a claim")
    return ', '.join(f'{n} {k}' for k, n in c.most_common()) + ' places'


for t in (('links have both ends', ends), ('marks mean what they say', marks), ('every place reached from the front doors and back', reach), ('joined places meet', meet), ('stairs and paths are climbable', slopes), ('no two solid places share space', overlaps), ('pockets', pockets), ('no corridor ends at a bare wall', dead_ends), ('finished rooms fit', built), ('corridors have room for things', corridors), ('hidden ways', hidden), ('book journeys', journeys)):
    test(*t)
    if t[1] is ends and bad: break  # the other tests need every link to have two places
print(f"\n{'CLEAN' if not bad else str(len(bad)) + ' problems'}: {len(nodes)} places, {len(links)} links")
sys.exit(bool(bad))
