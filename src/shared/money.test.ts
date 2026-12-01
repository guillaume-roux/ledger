import { formatMoney, fromMinor, toMinor } from './money';

describe('toMinor', () => {
  it.each([
    ['100', 'EUR', 10000],
    ['100.5', 'EUR', 10050],
    ['100.05', 'USD', 10005],
    ['0.1', 'GBP', 10],
    ['0', 'CHF', 0],
    ['12.', 'EUR', 1200],
    [' 7.25 ', 'EUR', 725],
    ['150000', 'JPY', 150000],
  ] as const)('parses %p %s as %p', (input, currency, expected) => {
    expect(toMinor(input, currency)).toBe(expected);
  });

  it('avoids float drift', () => {
    // 1.15 * 100 === 114.99999999999999 in floating point
    expect(toMinor('1.15', 'EUR')).toBe(115);
  });

  it.each([
    ['1.234', 'EUR'],
    ['1.5', 'JPY'],
    ['-1', 'EUR'],
    ['', 'EUR'],
    ['.5', 'EUR'],
    ['1,5', 'EUR'],
    ['abc', 'EUR'],
    ['1e3', 'EUR'],
    ['99999999999999999', 'EUR'],
  ] as const)('rejects %p %s', (input, currency) => {
    expect(toMinor(input, currency)).toBeNull();
  });
});

describe('fromMinor', () => {
  it.each([
    [125000, 'EUR', '1250.00'],
    [5, 'USD', '0.05'],
    [0, 'GBP', '0.00'],
    [150000, 'JPY', '150000'],
  ] as const)('formats %p %s as %p', (minor, currency, expected) => {
    expect(fromMinor(minor, currency)).toBe(expected);
  });

  it('round-trips with toMinor', () => {
    expect(toMinor(fromMinor(98050, 'GBP'), 'GBP')).toBe(98050);
  });
});

describe('formatMoney', () => {
  it.each([
    [125000, 'EUR', '€1,250.00'],
    [30000, 'USD', 'US$300.00'],
    [98050, 'GBP', '£980.50'],
    [150000, 'JPY', 'JP¥150,000'],
  ] as const)('formats %p %s as %p', (minor, currency, expected) => {
    expect(formatMoney(minor, currency)).toBe(expected);
  });

  it('formats CHF with its code', () => {
    expect(formatMoney(0, 'CHF')).toMatch(/^CHF\s?0\.00$/);
  });
});
