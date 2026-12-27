import type { Language } from '../types/synapse';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toLocalizedDigits(value: string | number, lang: Language): string {
  const str = String(value);
  if (lang === 'bn') {
    return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
  }
  return str;
}

export function formatINR(amount: number, lang: Language): string {
  const hasDecimals = Math.abs(amount - Math.round(amount)) > 0.001;
  const formatted = amount.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  });
  return `₹${toLocalizedDigits(formatted, lang)}`;
}

export function formatDistance(meters: number, lang: Language): string {
  const num = toLocalizedDigits(meters, lang);
  if (lang === 'bn') return `${num} মি`;
  if (lang === 'hi') return `${num} मी`;
  return `${num}m`;
}

export function formatMinutes(mins: number | string, lang: Language): string {
  const num = toLocalizedDigits(mins, lang);
  if (lang === 'bn') return `${num} মিনিট`;
  if (lang === 'hi') return `${num} मिनट`;
  return `${num} min`;
}

export function formatCountdown(totalSeconds: number, lang: Language): string {
  const safe = Math.max(0, totalSeconds);
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return toLocalizedDigits(`${m}:${s}`, lang);
}
