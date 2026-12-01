import { convert, getRate } from './fx.domain';

describe('convert', () => {
  it.each([
    // SPEC §4 example: €100.00 → $108.00
    [10000, 'EUR', 'USD', 10800],
    [10800, 'USD', 'EUR', 10000],
    // 0-decimal currency on either side
    [10000, 'EUR', 'JPY', 16000],
    [150000, 'JPY', 'EUR', 93750],
    // Cross rate, rounded to the nearest minor unit: 980.50 × 108 / 85 = 1245.8117…
    [98050, 'GBP', 'USD', 124581],
    [1, 'JPY', 'GBP', 1],
  ] as const)('converts %p %s to %s as %p', (amount, from, to, expected) => {
    expect(convert(amount, from, to).creditedAmount).toBe(expected);
  });

  it('rounds halves up', () => {
    // 4 JPY = 0.025 EUR = 2.5 cents
    expect(convert(4, 'JPY', 'EUR').creditedAmount).toBe(3);
  });

  it('keeps the amount and a rate of 1 for the same currency', () => {
    expect(convert(12345, 'CHF', 'CHF')).toEqual({ creditedAmount: 12345, rate: 1 });
  });

  it('returns 0 for 0', () => {
    expect(convert(0, 'EUR', 'JPY').creditedAmount).toBe(0);
  });

  it('stays exact for large amounts', () => {
    // 90,000,000,000.00 EUR in JPY: past where float multiplication stays exact.
    expect(convert(9_000_000_000_000, 'EUR', 'JPY').creditedAmount).toBe(14_400_000_000_000);
  });

  it('returns the rate with the amount', () => {
    expect(convert(10000, 'EUR', 'USD').rate).toBeCloseTo(1.08);
  });

  it.each([-1, 1.5, Number.NaN])('rejects %p', (amount) => {
    expect(() => convert(amount, 'EUR', 'USD')).toThrow(RangeError);
  });
});

describe('getRate', () => {
  it('derives cross rates from the EUR table', () => {
    expect(getRate('EUR', 'USD')).toBeCloseTo(1.08);
    expect(getRate('USD', 'EUR')).toBeCloseTo(1 / 1.08);
    expect(getRate('GBP', 'JPY')).toBeCloseTo(160 / 0.85);
  });
});
