// node scripts/warpcheck.mjs <outDir>   Rebuilds real rendered frames from their neighbours and measures the error (0-255). Needs the dev server.
import { chromium } from 'playwright-core'; import fs from 'node:fs';
const out = process.argv[2], b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu'] }), p = await b.newPage({ viewport: { width: 1440, height: 810 } });
await p.goto(process.env.URL ?? 'http://localhost:5199/');
const jobs = [['film', 'film', 169, [21, 45, 53, 71, 95, 121, 145]], ['fly/high', 'fly', 35, [9, 21, 27, 31]], ['tour', 'tour', 29, [7, 15, 23]]];
for (const [dir, kind, last, list] of jobs) for (const i of list) {
  const r = await p.evaluate(async ([dir, kind, last, i]) => {
    const { Player } = await import('/src/lib/warp.ts'), S = await import('/src/lib/shots.ts'), u = (n) => `/media/${dir}/${String(n).padStart(4, '0')}.webp`;
    const rig = kind === 'film' ? S.filmRig : kind === 'fly' ? S.flyRig('high') : S.tourRig, c = document.createElement('canvas'); c.style.cssText = 'position:fixed;left:0;top:0;width:1440px;height:810px;z-index:9999'; document.body.append(c);
    // only the two neighbours exist: three "frames" i-1, i (missing), i+1
    const local = { ...rig, shot: (t) => rig.shot((i - 1 + t * 2) / last) }, pl = new Player(c, [u(i - 1), '/none', u(i + 1)], local); void pl.load(); const box = (w, h) => ({ x: 0, y: 0, w, h });
    for (let k = 0; k < 200 && !(pl.draw(0, box) && pl.draw(1, box) && pl.loaded >= 2 && pl.tex.size >= 2); k++) await new Promise((r) => setTimeout(r, 20));
    pl.last = ''; pl.draw(0.5, box); const t = document.createElement('canvas'); t.width = 1440; t.height = 810; const g = t.getContext('2d', { willReadFrequently: true }), px = () => g.getImageData(0, 0, 1440, 810).data;
    g.drawImage(c, 0, 0, 1440, 810); const shot = t.toDataURL('image/png'), W = px(); const im = async (n) => { const e = new Image(); e.src = u(n); await e.decode(); g.clearRect(0, 0, 1440, 810); g.drawImage(e, 0, 0, 1440, 810); return px(); };
    const R = await im(i), A = await im(i - 1), B = await im(i + 1), err = (f) => { let s = 0; for (let k = 0; k < R.length; k += 4) s += Math.abs(f(k) - R[k]); return +(s / (R.length / 4)).toFixed(2); }; pl.stop(); c.remove();
    return { shot, hold: err((k) => A[k]), fade: err((k) => (A[k] + B[k]) / 2), warp: err((k) => W[k]) };
  }, [dir, kind, last, i]); fs.writeFileSync(`${out}/w_${kind}_${i}.png`, Buffer.from(r.shot.split(',')[1], 'base64')); console.log(kind, i, 'hold', r.hold, '| crossfade', r.fade, '| new', r.warp);
}
await b.close();
