// node scripts/e2e.mjs [part of a test name]   Clicks through the whole visit in a real browser. Needs the dev server (URL env to override).
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const base = process.env.URL ?? 'http://localhost:5199/';
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: process.env.CHROME ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--enable-gpu'] });
const must = (c, m) => { if (!c) throw new Error(m); };
const pick = async (p) => { await p.evaluate(() => { const f = document.getElementById('tower'); scrollTo(0, (f.offsetHeight - innerHeight) * 0.9 + 20); }); await p.waitForTimeout(1800); };
const btn = (p, n) => p.getByRole('button', { name: n, exact: true });
const pixels = (p) => p.locator('.residence canvas').screenshot();
const T = {
  'floor slider changes the floor': async (p) => { await pick(p); await p.locator('.slider input').first().fill('4'); await p.waitForTimeout(300); must((await p.getByText('Floor 4', { exact: true }).count()) > 0, 'heading did not change'); },
  'plate, plan, download, Escape and Back': async (p) => {
    await pick(p); await btn(p, 'See the floor plan').click(); await p.waitForSelector('.homes button'); must((await p.locator('.homes button').count()) === 6, 'expected 6 homes');
    await p.locator('.homes button').first().click(); await btn(p, 'Download the plan').waitFor(); const [d] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), btn(p, 'Download the plan').click()]); const f = await d.path(); must(readFileSync(f).length > 1000, 'plan file is empty'); 
    await p.keyboard.press('Escape'); await p.waitForSelector('.homes button'); await p.goBack(); await p.waitForTimeout(500); must((await p.locator('.homes button').count()) === 0 || (await btn(p, 'Download the plan').count()) > 0, 'Back did nothing');
  },
  'booking and calendar': async (p) => {
    await p.evaluate(() => document.querySelector('.nav nav .btn').click()); const f = p.locator('.visit'); await f.locator('[name=name]').fill('Test Visitor'); await f.locator('[name=phone]').fill('12'); await f.locator('form .btn').click(); must((await f.locator('em').count()) >= 1, 'bad phone accepted');
    await f.locator('[name=phone]').fill('0300 1234567'); await f.locator('[name=date]').fill(new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10)); await f.locator('form .btn').click(); await p.getByText('Visit saved').waitFor({ timeout: 4000 });
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), btn(p, 'Add to calendar').click()]); must(readFileSync(await d.path(), 'utf8').includes('BEGIN:VEVENT'), 'bad calendar file'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); must(!(await f.evaluate((e) => e.open)), 'dialog still open');
  },
  'fly in, drag, evening, change room, leave': async (p) => {
    await pick(p); await btn(p, 'Step inside').click(); await p.waitForSelector('.residence', { timeout: 15000 }); await p.waitForTimeout(3000); must((await p.locator('.notice').count()) === 0, 'room did not load: ' + (await p.locator('.notice').first().innerText().catch(() => '')));
    await p.mouse.move(700, 300); await p.mouse.down(); await p.mouse.move(500, 320, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(1500); const a = await pixels(p); await p.mouse.move(700, 300); await p.mouse.down(); await p.mouse.move(300, 300, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(1500); const c = await pixels(p); must(!a.equals(c), 'drag did not turn the view');
    await p.locator('.evening input').fill('3'); await p.waitForTimeout(1200); must(!c.equals(await pixels(p)), 'evening slider did nothing'); await p.locator('.rooms button').nth(3).click(); await p.waitForTimeout(2500); must((await p.locator('.room-panel h2').innerText()).includes('bedroom'), 'room did not change');
    await btn(p, 'Back to the tower').click(); await p.waitForTimeout(500); must((await p.locator('.residence').count()) === 0, 'still inside');
  },
  'clicking a floor flies into that floor': async (p) => { await pick(p); const h = p.locator('.floors .hit').nth(8); await h.hover(); await h.click(); await p.waitForSelector('.residence', { timeout: 15000 }); await p.waitForTimeout(1500); const t = await p.locator('.room-panel h2').innerText(); must(t.startsWith('Floor 9,'), 'arrived at: ' + t); },
  'a touchpad pinch cannot push the page out of the window': async (p) => {
    const blocked = (dy) => p.evaluate((dy) => !document.body.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, ctrlKey: true, bubbles: true, cancelable: true })), dy);
    must(await blocked(-5), 'pinch-in still zooms'); must(!(await blocked(5)), 'pinch-out is blocked, so a zoomed visitor is stuck'); await p.keyboard.down('Control'); must(!(await blocked(-100)), 'Ctrl + wheel zoom is blocked'); await p.keyboard.up('Control');
  },
  'controls clear the footer note on every screen shape': async (p) => {
    for (const [width, height] of [[1280, 600], [1100, 500], [844, 390], [667, 375], [390, 844], [320, 568]]) {
      await p.setViewportSize({ width, height });
      for (const [id, k, sel] of [['tower', 1, '.picker .btn'], ['homes', 0.9, '.plans-s .btn, .tabs button'], ['life', 0.05, '.life-t li']]) {
        await p.evaluate(([id, k]) => { const e = document.getElementById(id); scrollTo(0, e.offsetTop + (e.offsetHeight - innerHeight) * k); }, [id, k]); await p.waitForTimeout(700);
        const low = await p.evaluate((sel) => { const top = document.querySelector('.disclaimer').getBoundingClientRect().top; return [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > top + 1 || r.top < 0 || r.right > innerWidth || r.left < 0; }).map((e) => e.textContent); }, sel); must(!low.length, `${width}x${height} ${id}: ${low.join(', ')}`);
      }
    }
  },
  'the room stays in view on small screens': async (p) => {
    await p.setViewportSize({ width: 390, height: 844 }); await pick(p); await btn(p, 'Step inside').click(); await p.waitForSelector('.residence', { timeout: 15000 }); await p.waitForTimeout(1500);
    const clear = () => p.evaluate(() => document.querySelector('.room-panel').getBoundingClientRect().top / innerHeight);
    for (const [width, height, least] of [[390, 844, 0.75], [320, 568, 0.65], [844, 390, 0.55]]) { await p.setViewportSize({ width, height }); await p.waitForTimeout(300); const k = await clear(); must(k > least, `${width}x${height}: only ${Math.round(k * 100)}% of the room is clear`); }
    await p.setViewportSize({ width: 390, height: 844 }); await btn(p, 'Options').click(); must(await p.locator('.evening input').isVisible(), 'options did not open'); await p.locator('.evening input').fill('2');
    await p.mouse.move(200, 250); await p.mouse.down(); await p.mouse.move(120, 250, { steps: 4 }); await p.mouse.up(); must(!(await p.locator('.evening input').isVisible()), 'options stayed open while looking around');
  },
  'no sideways scroll on a phone': async (p) => { await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(500); const w = await p.evaluate(() => document.documentElement.scrollWidth); must(w <= 390, 'page is ' + w + 'px wide'); },
};
let bad = 0; await Promise.all(Object.entries(T).filter(([n]) => n.includes(process.argv[2] ?? '')).map(async ([n, f]) => { const c = await b.newContext({ viewport: { width: 1440, height: 810 }, acceptDownloads: true }), p = await c.newPage(), errs = []; p.setDefaultTimeout(12000); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  try { await p.goto(base); await p.waitForSelector('.opening', { state: 'attached' }); await p.waitForTimeout(700); await f(p); if (errs.length) throw new Error('console: ' + errs[0]); console.log('PASS', n); } catch (e) { bad++; console.log('FAIL', n, '|', String(e).split('\n')[0]); } await c.close(); }));
await b.close(); process.exit(bad ? 1 : 0);
