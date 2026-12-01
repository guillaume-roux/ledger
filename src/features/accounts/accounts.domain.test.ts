import { AccountNameSchema, CreateAccountRequestSchema, ListAccountsQuerySchema } from './accounts.domain';

describe('AccountNameSchema', () => {
  it('trims the name', () => {
    expect(AccountNameSchema.parse('  Holidays ')).toBe('Holidays');
  });

  it.each([[''], ['   '], ['x'.repeat(51)]])('rejects %p', (name) => {
    expect(AccountNameSchema.safeParse(name).success).toBe(false);
  });

  it('accepts 50 characters', () => {
    expect(AccountNameSchema.safeParse('x'.repeat(50)).success).toBe(true);
  });
});

describe('CreateAccountRequestSchema', () => {
  it('defaults the initial balance to 0', () => {
    expect(CreateAccountRequestSchema.parse({ ownerId: 1, name: 'Main', currency: 'EUR' })).toEqual({
      ownerId: 1,
      name: 'Main',
      currency: 'EUR',
      initialBalance: 0,
    });
  });

  it.each([
    ['a negative balance', { initialBalance: -1 }],
    ['a fractional balance', { initialBalance: 1.5 }],
    ['an unknown currency', { currency: 'BTC' }],
    ['an invalid owner', { ownerId: 0 }],
  ])('rejects %s', (_, override) => {
    const body = { ownerId: 1, name: 'Main', currency: 'EUR', ...override };
    expect(CreateAccountRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe('ListAccountsQuerySchema', () => {
  it.each([
    [{}, undefined],
    [{ ownerId: '2' }, 2],
  ])('parses %p', (query, ownerId) => {
    expect(ListAccountsQuerySchema.parse(query)).toEqual({ ownerId });
  });

  it.each([[''], ['0'], ['-1'], ['1.5'], ['abc'], ['1e2']])('rejects ownerId %p', (ownerId) => {
    expect(ListAccountsQuerySchema.safeParse({ ownerId }).success).toBe(false);
  });
});
