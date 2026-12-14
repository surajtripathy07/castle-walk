"""Shortest walks over map.json, shared by check.py and build_map.py."""
import heapq, math


class Graph:
    def __init__(self, m, reliable=True):
        self.m, self.nodes = m, {n['id']: n for n in m['nodes']}
        self.steps = {}  # place -> [(next place, link, point leaving, point entering)]
        for e in m['links']:
            if reliable and (not e['reliable'] or e['oneWay']): continue
            a, b, p = e['from'], e['to'], e['points']
            self.steps.setdefault(a, []).append((b, e, p))
            if not e['oneWay']: self.steps.setdefault(b, []).append((a, e, p[::-1]))
        self.s = m['speeds']

    def inside(self, nid, p, q):
        n = self.nodes[nid]
        if 'stair' in n and abs(p[1] - q[1]) > .01: return n['stair'].get('length') or math.hypot(n['stair']['run'], n['stair']['rise']), True
        return math.dist(p, q), False

    def route(self, a, b, start=None):
        """From inside place a (at start) to the first point of place b. Returns (cost, trail)."""
        n = self.nodes[a]; start = start or [n['x'], n['y'], n['z']]
        if a == b: return []
        heap, seen, tie = [(0, 0, a, start, [])], set(), 0
        while heap:
            c, _, at, p, trail = heapq.heappop(heap)
            if at == b: return trail
            key = (at, tuple(p))
            if key in seen: continue
            seen.add(key)
            for nx, e, pts in self.steps.get(at, []):
                d, st = self.inside(at, p, pts[0])
                extra = sum(math.dist(u, v) for u, v in zip(pts, pts[1:]))
                tie += 1
                heapq.heappush(heap, (c + d / (self.s['stairFactor'] if st else 1) + extra, tie, nx, pts[-1], trail + [dict(place=at, frm=p, to=pts[0], path=pts, next=nx, metres=d, stair=st, extra=extra, link=e['id'])]))
        return None

    def journey(self, j):
        n = self.nodes[j['via'][0]]
        # Great Hall walks start at its doors, where you leave the table, not at its middle.
        p = [11.75, 0, -13] if n['id'] == 'great_hall' else None
        trail, at = [], j['via'][0]
        for nx in j['via'][1:]:
            r = self.route(at, nx, p)
            assert r is not None, f"{j['name']}: no way from {at} to {nx}"
            trail += r; at = nx
            if r: p = r[-1]['path'][-1]
        last = self.nodes[at]
        # A walk that ends in a corridor ends at the thing in it, so go on to its middle.
        if last['kind'] == 'corridor': trail.append(dict(place=at, frm=p, to=[last['x'], last['y'], last['z']], path=[], next=at, metres=math.dist(p, [last['x'], last['y'], last['z']]), stair=False, extra=0, link=None))
        flat = sum(t['metres'] for t in trail if not t['stair']) + sum(t['extra'] for t in trail)
        st = sum(t['metres'] for t in trail if t['stair'])
        sec = lambda v: flat / v + st / (v * self.s['stairFactor'])
        return flat + st, sec(self.s['walk']), sec(self.s['run']), trail

    def reach(self, start):
        seen, todo = {start}, [start]
        while todo:
            for nx, *_ in self.steps.get(todo.pop(), []):
                if nx not in seen: seen.add(nx); todo.append(nx)
        return seen
