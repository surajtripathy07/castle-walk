# Turns the authored places into map.json. Run by build_map.py.
import itertools, os, walk  # noqa: E402

NICHE = dict(width=1.6, depth=.9, height=3.0)
EVERY = 6.0
# Numbers left unused after a corridor that lost niches. The app draws what stands in a niche from its number, so every other niche keeps its own.
UNUSED = dict(wilfred1=5, wilfred3=3)
# Books put a suit of armour, vase or statue here; the niche nearest takes it.
HOLDS = ('armour', 'vase', 'plinth', 'witch', 'bust', 'paracelsus', 'wilfred', 'lachlan', 'boris', 'gregory', 'griffin', 'gargoyle')


def niches():
    """Recesses along both long walls of every wide corridor, clear of doors, stairs and things already hung there."""
    out, num = [], itertools.count()
    for n in N:
        if n['kind'] != 'corridor' or n['level'] < 0 or n.get('built'): continue
        x0, x1, f0, f1 = n['rect']; along_x = x1 - x0 > f1 - f0
        if min(x1 - x0, f1 - f0) < 4.9: continue
        a0, a1 = (x0, x1) if along_x else (f0, f1)
        for side, wall in ((('front', f0), ('back', f1)) if along_x else (('left', x0), ('right', x1))):
            used = []
            for e in L:
                if n['id'] not in (e['from'], e['to']): continue
                for p in e.get('path', [e['at']]):
                    if abs((p[1] if along_x else p[0]) - wall) < .05: used.append((p[0] if along_x else p[1], 2.6 if e['kind'] in ('corridor', 'stair') else 1.9))
            for s in S:
                if s['place'] == n['id'] and abs((s['at'][1] if along_x else s['at'][0]) - wall) < .05 and s['kind'] == 'sign': used.append((s['at'][0] if along_x else s['at'][1], 1.8))
            k = max(1, int((a1 - a0 - 3) // EVERY)); gap = (a1 - a0 - 3) / k
            for i in range(k + 1):
                c = a0 + 1.5 + i * gap
                if any(abs(c - u) < r + NICHE['width'] / 2 for u, r in used): continue
                out.append(dict(id=f"n{next(num)}", corridor=n['id'], wall=side, at=(c, wall) if along_x else (wall, c), **NICHE, holds=None, cite='', cert=C))
        for _ in range(UNUSED.get(n['id'], 0)): next(num)
    for s in S:
        low = s['name'].lower()
        if s['cite'] and any(w in low for w in HOLDS) and P[s['place']]['kind'] == 'corridor':
            r = P[s['place']]['rect']; out.append(dict(id=f"n{next(num)}", corridor=s['place'], wall=face(r, s['at']), at=s['at'], **NICHE, holds=s['name'], cite=s['cite'], cert=s['cert']))
    return out


def export():
    nodes = []
    for n in N:
        x0, x1, f0, f1 = n['rect']
        o = {k: v for k, v in n.items() if k not in ('rect', 'stair', 'y0', 'y1', 'inside', 'reserve', 'ends', 'view', 'views')}
        o['space'] = n.get('space', 'solid')
        o['size'] = dict(x=round(x1 - x0, 2), y=round(n['y1'] - n['y0'], 2), z=round(f1 - f0, 2))
        o.update(x=round((x0 + x1) / 2, 3), y=n['y0'], z=round(-(f0 + f1) / 2, 3))
        dx, df = x1 - x0, f1 - f0
        o['orientation'] = 'left-right' if dx > df * 1.15 else 'front-back' if df > dx * 1.15 else 'square'
        o['bounds'] = dict(x0=x0, x1=x1, z0=-f1, z1=-f0, y0=n['y0'], y1=n['y1'])
        if 'inside' in n: o['inside'] = n['inside']
        if 'ends' in n: o['ends'] = n['ends']
        if 'reserve' in n: r = n['reserve']; o['reserve'] = dict(x0=r[0], x1=r[1], z0=-r[3], z1=-r[2])
        if 'stair' in n: s = n['stair']; o['stair'] = dict(foot=[s['foot'][0], n['y0'], -s['foot'][1]], head=[s['head'][0], round(n['y0'] + s['rise'], 3), -s['head'][1]], rise=s['rise'], run=s['run'], shape=s['shape'], flats=s['flats'], **({'length': s['length']} if 'length' in s else {}))
        if o['space'] == 'pocket':
            o['origin'] = 'its own; `bounds` is only where the plan draws it'
            see = lambda v: dict(x=v[0][0], y=round(v[0][1], 2), z=-v[0][2], facing=v[1])
            o['windowView'] = see(n['view']) if 'view' in n else None
            if 'views' in n: o['windowViews'] = [see(v) for v in n['views']]
            o.setdefault('trueSize', o['size'])
        nodes.append(o)
    links = []
    for i, e in enumerate(L):
        q = {k: v for k, v in e.items() if k not in ('at', 'y', 'path')}
        pts = e.get('path', [e['at'], e['at']]); run = [0]
        for u, v in zip(pts, pts[1:]): run.append(run[-1] + math.dist(u, v))
        q['id'] = f'k{i}'
        if q['cert'] == O and not q['cite']: q['cert'] = C
        q['points'] = [[p[0], round(e['y'][0] + (e['y'][1] - e['y'][0]) * (run[j] / run[-1] if run[-1] else j), 3), -p[1] + 0.0] for j, p in enumerate(pts)]
        a, b = P[e['from']], P[e['to']]
        if 'pocket' in (a.get('space'), b.get('space')): q['portal'] = True
        links.append(q)
    xyz = lambda pl, p, y=None: dict(x=p[0], y=P[pl]['y0'] if y is None else y, z=-p[1] + 0.0)
    ways = []
    for h in H:
        at = P[h['at']]; y = at['y0']
        if h['id'] == 'd_eagle': y = P['ravenclaw']['y0']
        far = h['far']
        if far[0] == 'world': f = dict(world=far[1], x=far[2][0], y=far[2][1], z=-far[2][2] + 0.0, facing=far[3])
        else: f = dict(place=far[1], **xyz(far[1], far[2:4]), facing=far[4])
        w = {k: h[k] for k in ('id', 'name', 'kind', 'seen', 'opening', 'through', 'back', 'status', 'cite', 'cert', 'position')}
        w.update(spot=dict(place=h['at'], **xyz(h['at'], h['spot'], y), facing=h['facing']), far=f, returnTo=dict(place=h['at'], **xyz(h['at'], h['spot'], y), facing=turn(h['facing'])))
        if h['shorter']: w['shorterBetween'] = [dict(place=p, **xyz(p, q)) for p, q in h['shorter']]
        ways.append(w)
    worlds = []
    for w in WORLDS.values():
        w = dict(w); w['parts'] = [dict(id=p['id'], name=p['name'], cert=p['cert'], bounds=dict(x0=p['rect'][0], x1=p['rect'][1], z0=-p['rect'][3] + 0.0, z1=-p['rect'][2] + 0.0, y0=p['y'], y1=p['y'] + p['h'])) for p in w['parts']]
        w['joins'] = [{**j, 'at': [j['at'][0], j['y'], -j['at'][1] + 0.0]} for j in w['joins']]; worlds.append(w)
    return dict(about='Plan of an unofficial, fan-made Hogwarts. Positions come from the seven books first. Entries with cert FAN follow LukeGki\'s floor plans (hogwartslukegki.wordpress.com), used as a reference and credited.', units='metres',
                axes=dict(x='right as you enter (south)', y='up', z='toward the visitor (west); inside the castle z is negative'), origin='centre of the front doors at floor level',
                levelHeights={str(i): Y(i) for i in range(-1, 8)}, firstRise=FIRST, floorHeight=FLOOR, flight=dict(rise=RISE, going=GOING),
                rects='Solid places are measured to the wall line they share; keep 0.3 m inside for the wall. Built rooms carry their real inside size. Pocket places have their own origin and `trueSize`; only the doorway in `links` is fixed in the castle.',
                speeds=dict(walk=WALK, run=RUNNING, stairFactor=STAIR_FACTOR),
                levels={'-9': 'Grounds', '-1': 'Dungeons and basement', **{str(i): ORD[i].capitalize() + ' floor' for i in range(8)}, '8': 'Tower rooms', '9': 'Tower tops'},
                nodes=nodes, links=links, landmarks=[dict(name=k['name'], place=k['place'], label=k['label'], cite=k['cite'], cert=k['cert'], **xyz(k['place'], k['at'])) for k in S],
                niches=[{**{k: v for k, v in n.items() if k != 'at'}, **xyz(n['corridor'], n['at'])} for n in niches()],
                hiddenWays=ways, worlds=worlds, unplacedWays=[dict(name=a, cite=b, why=c) for a, b, c in UNPLACED],
                movingStairs=[{**m, 'arrives': xyz(m['swingsTo'], m['arrives'])} for m in MOVES], nearer=NEARER, journeys=J)


def put(name, text):
    """Swapped in whole, so a reader never sees half a file."""
    part = HERE / (name + '.part'); part.write_text(text); os.replace(part, HERE / name)


def main():
    m = export()
    put('map.json', json.dumps(m, indent=1, ensure_ascii=False) + '\n')
    g = walk.Graph(m); times = [(j, *(walk.Graph(m, False) if j.get('tricks') else g).journey(j)) for j in J]
    for j, d, w, r, _ in times: print(f"  {j['name']}: {d:.0f} m, {mm(w)} walk, {mm(r)} run")
    print(len(m['nodes']), 'places,', len(m['links']), 'links,', len(m['niches']), 'niches,', len(m['hiddenWays']), 'hidden ways')


mm = lambda s: f'{int(s // 60)}:{int(s % 60):02d}'
