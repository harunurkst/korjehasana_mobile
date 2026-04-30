const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;
const EN_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export function toBengaliNumerals(input: string | number): string {
  const s = String(input);
  return s.replace(/\d/g, (d) => BN_DIGITS[Number(d)]!);
}

export function toEnglishNumerals(input: string): string {
  return input.replace(/[০-৯]/g, (d) => {
    const idx = BN_DIGITS.indexOf(d as (typeof BN_DIGITS)[number]);
    return idx >= 0 ? EN_DIGITS[idx]! : d;
  });
}

export function formatBengaliCurrency(amount: number): string {
  if (!Number.isFinite(amount)) return '৳ ০';
  const grouped = formatWithCommas(Math.round(amount));
  return `৳ ${toBengaliNumerals(grouped)}`;
}

export function formatBengaliInt(n: number): string {
  return toBengaliNumerals(formatWithCommas(Math.round(n)));
}

function formatWithCommas(n: number): string {
  return n.toLocaleString('en-IN');
}
