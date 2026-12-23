import { project } from '../project.config';
export interface Visit { name: string; phone: string; date: string; slot: string; home?: string; floor?: number; note: string }
/** Accepts 03xx xxxxxxx, +92 3xx xxxxxxx, and other international numbers. Returns E.164 or null. */
export function phone(v: string): string | null {
  const s = v.replace(/[\s()-]/g, ''); if (/^03\d{9}$/.test(s)) return '+92' + s.slice(1); if (/^(\+|00)92/.test(s)) { const n = s.replace(/^(\+|00)92/, ''); return /^3\d{9}$/.test(n) ? '+92' + n : null; } return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
}
export function check(v: Visit, today: string) {
  const e: Partial<Record<keyof Visit, string>> = {}; if (v.name.trim().length < 2) e.name = 'Enter your name'; if (!phone(v.phone)) e.phone = 'Enter a mobile number, for example 0300 1234567'; if (!v.date) e.date = 'Choose a day'; else if (v.date <= today) e.date = 'Choose a day from tomorrow onwards'; return e;
}
export const subject = (v: Visit) => (v.home ? `Home ${v.home}, floor ${v.floor}` : project.name);
export function ics(v: Visit) {
  const h = { Morning: 11, Afternoon: 15, Evening: 17 }[v.slot] ?? 17, d = v.date.replace(/-/g, ''), t = (n: number) => `${d}T${String(n).padStart(2, '0')}0000`, x = (s: string) => s.replace(/([,;\\])/g, '\\$1');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Emaar Karachi concept//EN', 'BEGIN:VEVENT', `UID:${d}-${h}-visit@concept`, `DTSTAMP:${d}T000000Z`, `DTSTART;TZID=Asia/Karachi:${t(h)}`, `DTEND;TZID=Asia/Karachi:${t(h + 1)}`, `SUMMARY:${x('Visit ' + subject(v))}`, `LOCATION:${x(project.contact.visitAddress)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
/** Sends to the configured endpoint; without one, keeps the request in this browser and says so. */
export async function send(v: Visit): Promise<'sent' | 'saved'> {
  const body = { ...v, phone: phone(v.phone) }; if (project.contact.leadEndpoint) { const r = await fetch(project.contact.leadEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(String(r.status)); return 'sent'; }
  const k = 'visit-requests', all = JSON.parse(localStorage.getItem(k) ?? '[]') as unknown[]; localStorage.setItem(k, JSON.stringify([...all, body])); return 'saved';
}
