// node scripts/shots.mjs <outDir> <scene...>   Screenshots of key states, and any console errors.
import { chromium } from 'playwright-core';
const [, , out, ...want] = process.argv, base = process.env.URL ?? 'http://localhost:5199/';
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: process.env.CHROME ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--enable-gpu'] });
const scroll = (p, u) => p.evaluate((u) => { const f = document.getElementById('tower'); scrollTo(0, (f.offsetHeight - innerHeight) * 0.9 * u + (u === 1 ? 20 : 0)); }, u);
const film = (u) => async (p) => { await scroll(p, u); await p.waitForTimeout(1800); };
const plate = async (p) => { await film(1)(p); await p.getByRole('button', { name: 'See the floor plan' }).click(); await p.waitForTimeout(700); };
const inside = async (p) => { await film(1)(p); await p.getByRole('button', { name: 'Step inside' }).click(); await p.waitForSelector('.residence', { timeout: 15000 }); await p.waitForTimeout(3500); };
const at = (id, k) => async (p) => { await p.evaluate(([id, k]) => { const e = document.getElementById(id); scrollTo(0, e.getBoundingClientRect().top + scrollY + (e.offsetHeight - innerHeight) * k); }, [id, k]); await p.waitForTimeout(3200); };
const S = {
  model1: at('model', 0.12), ma: at('model', 0), mb: at('model', 0.2), mc: at('model', 0.33), md: at('model', 0.5), me: at('model', 0.72), model2: at('model', 0.9), eve1: at('evening', 0.1), eve2: at('evening', 0.5), eve3: at('evening', 0.95), draw1: at('homes', 0.12), draw2: at('homes', 0.62), place1: at('place', 0.12), place2: at('place', 0.9), life2: at('life', 0.5), end: at('end', 0),
  open: film(0), fall: film(0.12), land: film(0.29), build: film(0.5), rise: film(0.72), pick: film(1), plate,
  plan: async (p) => { await plate(p); await p.locator('.homes button').first().click(); await p.waitForTimeout(600); }, planC: async (p) => { await plate(p); await p.locator('.homes button').nth(2).click(); await p.waitForTimeout(600); },
  model: async (p) => { await S.plan(p); await p.getByRole('button', { name: 'Model' }).click(); await p.waitForTimeout(1800); },
  visit: async (p) => { await p.evaluate(() => document.querySelector('.nav nav .btn').click()); await p.waitForTimeout(400); await p.locator('.visit form .btn').click(); await p.waitForTimeout(300); },
  inside, sea: async (p) => { await inside(p); await p.waitForTimeout(7500); }, night: async (p) => { await S.sea(p); await p.locator('.evening input').fill('3'); await p.waitForTimeout(1500); },
  kitchen: async (p) => { await inside(p); await p.locator('.rooms button').nth(2).click(); await p.waitForTimeout(3500); }, balcony: async (p) => { await inside(p); await p.locator('.rooms button').nth(4).click(); await p.waitForTimeout(3500); },
  homes: async (p) => { await p.evaluate(() => document.getElementById('homes').scrollIntoView()); await p.waitForTimeout(1500); }, place: async (p) => { await p.evaluate(() => document.getElementById('place').scrollIntoView()); await p.waitForTimeout(1500); }, life: async (p) => { await p.evaluate(() => document.getElementById('life').scrollIntoView()); await p.waitForTimeout(1500); },
};
await Promise.all(want.map(async (w) => { const [n, mob] = w.split('@'); const c = await b.newContext(mob ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 810 } }), p = await c.newPage(); const errs = []; p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', (e) => errs.push(String(e)));
  try { await p.goto(base); await p.waitForSelector('.opening', { state: 'attached', timeout: 8000 }); await p.waitForTimeout(700); await S[n](p); } catch (e) { errs.push('STEP ' + String(e).split('\n')[0]); } await p.screenshot({ path: `${out}/${w}.png` }); console.log(w, errs.length ? errs.slice(0, 4) : 'ok'); await c.close(); }));
await b.close();
