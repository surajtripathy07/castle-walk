// node tools/bake-dorm.mjs <boys|girls> <outdir>: the same baker (bake.mjs) run on a dormitory.
import { build } from 'esbuild'; import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
import { dormAlias } from './dorm-alias.mjs';
const here = import.meta.dirname, [who, out] = process.argv.slice(2), tmp = path.join(here, `../.bake-dorm-${process.pid}.mjs`);
// Bundled next to node_modules so three and three-mesh-bvh resolve from there; the baker's workers reload this same file.
await build({ entryPoints: [path.join(here, 'bake.mjs')], bundle: true, platform: 'node', format: 'esm', target: 'node20', outfile: tmp, external: ['three', 'three/*', 'three-mesh-bvh'], plugins: [dormAlias(who)], logLevel: 'warning' });
const r = spawnSync(process.execPath, [tmp, out], { stdio: 'inherit' }); fs.unlinkSync(tmp); process.exit(r.status ?? 1);
