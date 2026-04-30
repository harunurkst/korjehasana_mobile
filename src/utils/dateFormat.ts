import { format, parseISO } from 'date-fns';
import { toBengaliNumerals } from './bengaliNumerals';

const BENGALI_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
] as const;

export function formatBengaliDate(input: Date | string): string {
  const d = typeof input === 'string' ? parseISO(input) : input;
  const day = toBengaliNumerals(d.getDate());
  const month = BENGALI_MONTHS[d.getMonth()];
  const year = toBengaliNumerals(d.getFullYear());
  return `${day} ${month} ${year}`;
}

export function formatBengaliDateRelative(input: Date | string): string {
  const d = typeof input === 'string' ? parseISO(input) : input;
  const today = new Date();
  const isToday =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
  if (isToday) return 'আজ';
  return formatBengaliDate(d);
}

export function toIsoDate(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

const BENGALI_MONTHS_SHORT = [
  'জানু', 'ফেব', 'মার্চ', 'এপ্রি', 'মে', 'জুন',
  'জুলাই', 'আগ', 'সেপ্ট', 'অক্টো', 'নভে', 'ডিসে',
] as const;

export function bengaliShortMonth(monthKey: string): string {
  // monthKey format: "2026-04"
  const parts = monthKey.split('-');
  const m = Number(parts[1] ?? '0');
  return BENGALI_MONTHS_SHORT[m - 1] ?? '';
}
