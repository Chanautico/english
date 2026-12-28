const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const money = (cents: number) => brl.format(cents / 100);
export const num = (n: number) => n.toLocaleString('pt-BR');

/** "1.234,56", "1234.56", "R$ 50" -> centavos; null se inválido. */
export function parseMoney(raw: string): number | null {
  let s = raw.replace(/[R$\s]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const cents = Math.round(Number(s) * 100);
  return cents <= 1e12 ? cents : null;
}
export const moneyInput = (cents: number) => (cents / 100).toFixed(2).replace('.', ',');

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Meio-dia local evita erros de fuso e horário de verão. */
export const toDate = (iso: string) => new Date(`${iso}T12:00:00`);
export const today = () => isoDate(new Date());
export function addDays(iso: string, n: number) {
  const d = toDate(iso);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}
export const daysBetween = (a: string, b: string) =>
  Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86_400_000);
export const shortDate = (iso: string) =>
  toDate(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
export const longDate = (iso: string) =>
  toDate(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
export const monthName = (ym: string) =>
  toDate(`${ym}-01`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
export function addMonths(ym: string, n: number) {
  const d = toDate(`${ym}-01`);
  d.setMonth(d.getMonth() + n);
  return isoDate(d).slice(0, 7);
}
export const monthsBetween = (a: string, b: string) =>
  (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
