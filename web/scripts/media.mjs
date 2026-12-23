// Converts Blender PNGs to WebP and writes public/media/manifest.json.
// npm run media            final renders, using drafts for anything not rendered yet
import { execFile } from 'node:child_process'; import { promisify } from 'node:util'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const run = promisify(execFile), R = path.resolve(import.meta.dirname, '../../blender/renders'), O = path.resolve(import.meta.dirname, '../public/media');
const ls = (d) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.png') && !f.includes('.tmp')) : []);
// frames per finished sequence, as in blender/scripts/film.py and interior.py
const LEN = { film: 170, 'fly/low': 36, 'fly/mid': 36, 'fly/high': 36, tour: 30 };
/** Final frames only once they cover the whole sequence evenly: every frame, or every second one. */
const even = (d, fin) => { const has = new Set(fin.map((f) => +f.replace('.png', ''))), n = LEN[d]; for (const step of [1, 2]) { const need = [...new Set([...Array.from({ length: Math.ceil(n / step) }, (_, i) => i * step), n - 1])]; if (need.every((i) => has.has(i))) return need.map((i) => String(i).padStart(4, '0') + '.png'); } return null; };
const LOG = path.join(O, '.sources.json'), src = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : {};
const jobs = [], man = { film: [], filmLast: 169, fly: {}, tour: [], panos: [], views: [], stills: [], version: Date.now().toString(36) };
const dirs = { film: 80, 'fly/low': 78, 'fly/mid': 78, 'fly/high': 78, tour: 82, panos: 86, views: 82, stills: 84 };
for (const [d, q] of Object.entries(dirs)) {
  const fin = ls(path.join(R, d)), dr = ls(path.join(R, 'draft', d)), seq = !['panos', 'views', 'stills'].includes(d);
  let full;
  // sequences must not mix two qualities; single images may
  const use = seq ? ((full = even(d, fin)) ? full.map((f) => [R, f]) : dr.map((f) => [path.join(R, 'draft'), f])) : [...new Set([...fin, ...dr])].map((f) => [fin.includes(f) ? R : path.join(R, 'draft'), f]);
  const out = path.join(O, d); fs.mkdirSync(out, { recursive: true }); const names = use.map(([, f]) => f.replace('.png', '')).sort();
  for (const f of fs.readdirSync(out)) if (f.endsWith('.webp') && !names.includes(f.replace('.webp', ''))) fs.unlinkSync(path.join(out, f));
  for (const [r, f] of use) { const s = path.join(r, d, f), t = path.join(out, f.replace('.png', '.webp')); const key = path.relative(O, t), sig = `${path.relative(R, s)}@${fs.statSync(s).mtimeMs}`; if (!fs.existsSync(t) || src[key] !== sig) jobs.push([s, t, q, key, sig]); }
  const nums = names.filter((n) => /^\d+$/.test(n)).map(Number);
  if (d.startsWith('fly/')) man.fly[d.slice(4)] = nums; else man[d] = seq ? nums : names;
}
let done = 0; const work = async () => { for (let j; (j = jobs.shift()); done++) await run('cwebp', ['-quiet', '-q', String(j[2]), '-m', '5', j[0], '-o', j[1]]).then(() => { src[j[3]] = j[4]; }); };
await Promise.all(Array.from({ length: Math.max(2, os.cpus().length - 4) }, work)); fs.writeFileSync(LOG, JSON.stringify(src)); fs.writeFileSync(path.join(O, 'manifest.json'), JSON.stringify(man));
console.log(`converted ${done}; film ${man.film.length}, fly ${Object.values(man.fly).map((a) => a.length)}, tour ${man.tour.length}, panos ${man.panos.length}, views ${man.views.length}, stills ${man.stills.length}`);
