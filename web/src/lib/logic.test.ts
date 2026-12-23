import { describe, expect, it } from 'vitest';
import map from '../floormap.json'; import { homes, plateOutline, project } from '../project.config'; import { bandOf, clock, floorHomes, freeOn, statusOf, storeysAt } from './inventory'; import { centre, plans } from './plans'; import { cover } from './media'; import { check, ics, phone } from './visit';
const area = (p: number[][]) => Math.abs(p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * y; }, 0)) / 2;
describe('inventory', () => {
  it('is stable and covers every home', () => { let free = 0; for (let f = 1; f <= 20; f++) { expect(floorHomes(f)).toHaveLength(6); expect(bandOf(f)).toBeTruthy(); free += freeOn(f); } expect(free).toBeGreaterThan(30); expect(free).toBeLessThan(90); expect(statusOf(7, 'B')).toBe(statusOf(7, 'B')); });
  it('rejects unknown homes', () => { expect(() => statusOf(0, 'A')).toThrow(); expect(() => statusOf(3, 'Z')).toThrow(); });
  it('counts storeys from empty plot to full height', () => { expect(storeysAt(0.3)).toBe(0); expect(storeysAt(1)).toBe(23); for (let u = 0, p = 0; u <= 1; u += 0.01) { const s = storeysAt(u); expect(s).toBeGreaterThanOrEqual(p); p = s; } });
  it('reads the evening clock', () => { expect(clock(0)).toBe('4:45 pm'); expect(clock(1)).toBe(project.evening.sunset); expect(clock(3)).toBe('7:15 pm'); });
});
describe('geometry', () => {
  it('has a drawn plan for every type, with labels inside rooms', () => { for (const h of homes) { const p = plans[h.label]; expect(p).toBeTruthy(); for (const r of p.rooms) { const [x, y] = centre(r.poly); expect(x).toBeGreaterThan(p.box[0]); expect(x).toBeLessThan(p.box[0] + p.box[2]); expect(y).toBeGreaterThan(p.box[1]); expect(y).toBeLessThan(p.box[1] + p.box[3]); } } });
  it('keeps homes inside the plate and near their published size', () => { const total = homes.reduce((a, h) => a + area(h.outline), 0); expect(total).toBeLessThan(area(plateOutline)); for (const h of homes) expect(area(h.outline) * 10.764 / h.unit, h.id).toBeGreaterThan(0.6); });
  it('stacks floor hit areas upwards', () => { const f = map.floors as unknown as Record<string, number[][]>; for (let i = 2; i <= 20; i++) expect(f[i][1][1]).toBeLessThan(f[i - 1][1][1]); });
  it('covers any screen', () => { for (const [w, h] of [[390, 844], [1440, 900], [2560, 1080]]) { const b = cover(w, h, 1440, 810, 0.66, 0.46); expect(b.x).toBeLessThanOrEqual(0); expect(b.y).toBeLessThanOrEqual(0); expect(b.x + b.w).toBeGreaterThanOrEqual(w - 0.01); expect(b.y + b.h).toBeGreaterThanOrEqual(h - 0.01); } });
});
describe('visits', () => {
  it('normalises Pakistani and international numbers', () => { expect(phone('0300 1234567')).toBe('+923001234567'); expect(phone('+92 300-1234567')).toBe('+923001234567'); expect(phone('00923001234567')).toBe('+923001234567'); expect(phone('+971501234567')).toBe('+971501234567'); expect(phone('12345')).toBeNull(); expect(phone('0211234567')).toBeNull(); });
  it('needs a name, number and future day', () => { const v = { name: '', phone: '', date: '2026-01-01', slot: 'Evening', note: '' }; expect(Object.keys(check(v, '2026-01-01')).sort()).toEqual(['date', 'name', 'phone']); expect(check({ ...v, name: 'Ali', phone: '03001234567', date: '2026-01-02' }, '2026-01-01')).toEqual({}); });
  it('writes a calendar file', () => { const s = ics({ name: 'A', phone: '', date: '2026-02-03', slot: 'Morning', note: '', home: 'B', floor: 9 }); expect(s).toContain('DTSTART;TZID=Asia/Karachi:20260203T110000'); expect(s).toContain('Home B\\, floor 9'); });
});
