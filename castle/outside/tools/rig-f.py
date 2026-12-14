#!/usr/bin/env python3
"""Tries f/patches-f.json on a copy of the castle's map builder, at the lower height. The real map is only read.
Usage: rig-f.py [-v]  ->  f/map-low.json, f/walks.json"""
import json, pathlib, shutil, subprocess, sys, tempfile
OUT = pathlib.Path(__file__).resolve().parent.parent; CASTLE = OUT.parent; ROOT = CASTLE.parent
P = json.loads((OUT / 'f/patches-f.json').read_text()); walks = {}
for height in ('low',):
    d = pathlib.Path(tempfile.mkdtemp()); c = d / 'castle'; c.mkdir()
    for f in [*CASTLE.glob('*.py'), *CASTLE.glob('*.md')]: shutil.copy(f, c / f.name)
    for f in ('hall', 'text', 'data'):
        if (ROOT / f).exists(): (d / f).symlink_to(ROOT / f)
    run = lambda *a: subprocess.run([sys.executable, *a], cwd=c, capture_output=True, text=True)
    run('build_map.py'); print(height, '| copy rebuilds the real map exactly:', (c / 'map.json').read_bytes() == (CASTLE / 'map.json').read_bytes())
    for q in P[height]:
        f = c / q.get('file', 'build_map.py'); s = f.read_text(); n = s.count(q['from'])
        if n != 1: sys.exit(f"{q['id']}: found {n} times: {q['from'][:90]}")
        f.write_text(s.replace(q['from'], q['to']))
    r = run('build_map.py')
    if r.returncode: sys.exit(r.stderr[-1500:])
    r = run('check.py'); t = r.stdout.splitlines(); print('\n'.join(t if '-v' in sys.argv else t[-4:]), r.stderr[-800:], 'exit', r.returncode)
    m = json.loads((c / 'map.json').read_text()); (OUT / f'f/map-{height}.json').write_bytes((c / 'map.json').read_bytes())
    sys.path.insert(0, str(c)); sys.modules.pop('walk', None); import walk
    g = walk.Graph(m); walks[height] = {}
    for k in ('harbour', 'beech', 'tomb', 'pitch', 'hut'):
        metres, w, r, _ = g.journey({'name': k, 'via': ['front_steps', k]}); walks[height][k] = dict(metres=round(metres), walk='%d:%02d' % divmod(round(w), 60), run='%d:%02d' % divmod(round(r), 60))
    sys.path.pop(0)
    print(height, walks[height], {n['id']: n['bounds'] for n in m['nodes'] if n['id'] in ('lake', 'harbour', 'beech', 'tomb', 'forest')}); shutil.rmtree(d)
(OUT / 'f/walks.json').write_text(json.dumps(walks, indent=1))
