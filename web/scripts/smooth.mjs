// node scripts/smooth.mjs   Scrolls through the tower film with the wheel and reports how evenly it draws. Needs the dev server.
import { chromium } from 'playwright-core';
const b = await chromium.launch({ headless: false, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--window-position=0,0'] }), p = await b.newPage({ viewport: { width: 1440, height: 780 } }); const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(process.env.URL ?? 'http://localhost:5199/'); await p.waitForTimeout(4000); await p.mouse.move(900, 400);
for (const pass of ['first pass', 'back up']) {
  await p.evaluate(() => { window.__t = []; window.__s = []; window.__on = true; let was = 0; const f = (n) => { if (was && n - was > 34) window.__s.push(Math.round(n - was) + 'ms at ' + (scrollY / innerHeight).toFixed(1)); was = n; window.__t.push(n); if (window.__on) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  for (let i = 0; i < 90; i++) { await p.mouse.wheel(0, pass === 'back up' ? -65 : 65); await p.waitForTimeout(90); }
  const r = await p.evaluate(() => { window.__on = false; const d = window.__t.slice(1).map((v, i) => v - window.__t[i]).sort((a, b) => a - b); return { fps: Math.round(1000 / (d.reduce((a, b) => a + b, 0) / d.length)), typical: d[d.length >> 1].toFixed(1), p99: d[Math.floor(d.length * 0.99)].toFixed(1), worst: d.at(-1).toFixed(1), slow: d.filter((x) => x > 34).length, of: d.length, where: window.__s, film: '0 to 7.2 screens' }; }); console.log(pass, JSON.stringify(r)); await p.waitForTimeout(300);
}
console.log('errors', errs.slice(0, 3)); await b.close();
