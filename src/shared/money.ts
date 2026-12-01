import { z } from 'zod';

export const LOCALE = 'en-GB';

export const CurrencySchema = z.enum(['EUR', 'USD', 'GBP', 'CHF', 'JPY']);
export type Currency = z.infer<typeof CurrencySchema>;
export const CURRENCIES = CurrencySchema.options;

/** Number of decimals of each currency: amounts are stored as `decimal × 10^exponent`. */
export const CURRENCY_EXPONENT: Record<Currency, number> = {
  EUR: 2,
  USD: 2,
  GBP: 2,
  CHF: 2,
  JPY: 0,
};

/** Non-negative integer amount in minor units (cents, or yen for JPY). */
export const MinorAmountSchema = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);

const DECIMAL_PATTERN = /^(\d+)(?:\.(\d*))?$/;

/**
 * Parses a user-entered decimal (e.g. "12.5") into minor units without float math.
 * Returns null when the input isn't a non-negative decimal, has more decimals than the
 * currency allows, or doesn't fit in a safe integer.
 */
export function toMinor(input: string, currency: Currency): number | null {
  const match = DECIMAL_PATTERN.exec(input.trim());
  if (!match) return null;

  const [, whole = '', fraction = ''] = match;
  const exponent = CURRENCY_EXPONENT[currency];
  if (fraction.length > exponent) return null;

  const minor = Number(whole + fraction.padEnd(exponent, '0'));
  return Number.isSafeInteger(minor) ? minor : null;
}

/** Formats minor units as a plain decimal string (e.g. 1050 EUR → "10.50"), for form values. */
export function fromMinor(minor: number, currency: Currency): string {
  const exponent = CURRENCY_EXPONENT[currency];
  if (exponent === 0) return String(minor);

  const sign = minor < 0 ? '-' : '';
  const digits = String(Math.abs(minor)).padStart(exponent + 1, '0');
  return `${sign}${digits.slice(0, -exponent)}.${digits.slice(-exponent)}`;
}

const formatters = new Map<Currency, Intl.NumberFormat>();

/** Formats minor units for display in the app locale (e.g. 125000 EUR → "€1,250.00"). */
export function formatMoney(minor: number, currency: Currency): string {
  let formatter = formatters.get(currency);
  if (!formatter) {
    const exponent = CURRENCY_EXPONENT[currency];
    formatter = new Intl.NumberFormat(LOCALE, {
      style: 'currency',
      currency,
      minimumFractionDigits: exponent,
      maximumFractionDigits: exponent,
    });
    formatters.set(currency, formatter);
  }
  return formatter.format(minor / 10 ** CURRENCY_EXPONENT[currency]);
}
