import { CURRENCY_EXPONENT, type Currency } from '@/shared/money';

/** Units of each currency for 1 EUR (SPEC §2). Static and illustrative: there is no rates endpoint. */
export const RATES: Record<Currency, number> = {
  EUR: 1,
  USD: 1.08,
  GBP: 0.85,
  CHF: 0.95,
  JPY: 160,
};

// Rates as integers (× 10^4), so conversion is exact integer math with no float drift.
const RATE_SCALE = 10_000;
const SCALED_RATES = Object.fromEntries(
  Object.entries(RATES).map(([currency, rate]) => [currency, BigInt(Math.round(rate * RATE_SCALE))]),
) as Record<Currency, bigint>;

const pow10 = (exponent: number) => BigInt(10) ** BigInt(exponent);

/** How many units of `to` one unit of `from` buys. For display and the transfer record. */
export function getRate(from: Currency, to: Currency): number {
  return Number(SCALED_RATES[to]) / Number(SCALED_RATES[from]);
}

export type Conversion = { creditedAmount: number; rate: number };

/**
 * Converts a non-negative amount in minor units of `from` into minor units of `to` (SPEC §4):
 * `round(amount × rates[to] × 10^exp(to) / (rates[from] × 10^exp(from)))`, multiplying first and
 * dividing once, in integers. Halves round up. The result can be 0 for tiny amounts (BR-4).
 */
export function convert(amount: number, from: Currency, to: Currency): Conversion {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError(`convert expects a non-negative integer amount, got ${amount}.`);
  }
  if (from === to) return { creditedAmount: amount, rate: 1 };

  const numerator = BigInt(amount) * SCALED_RATES[to] * pow10(CURRENCY_EXPONENT[to]);
  const denominator = SCALED_RATES[from] * pow10(CURRENCY_EXPONENT[from]);
  // round(n / d) = floor((2n + d) / 2d) for non-negative n and positive d.
  const two = BigInt(2);
  const creditedAmount = Number((two * numerator + denominator) / (two * denominator));

  return { creditedAmount, rate: getRate(from, to) };
}
