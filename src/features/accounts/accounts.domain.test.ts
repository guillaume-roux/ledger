import {
  AccountNameSchema,
  CreateAccountFormSchema,
  CreateAccountRequestSchema,
  ListAccountsQuerySchema,
  toCreateAccountRequest,
  type CreateAccountFormValues,
} from './accounts.domain';

describe('CreateAccountFormSchema', () => {
  const values = (override: Partial<CreateAccountFormValues>): CreateAccountFormValues => ({
    name: 'Main',
    currency: 'EUR',
    initialBalance: '0',
    ...override,
  });

  const fieldErrors = (input: CreateAccountFormValues) => {
    const result = CreateAccountFormSchema.safeParse(input);
    return result.success ? {} : Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]));
  };

  it.each([
    ['EUR', '12.34'],
    ['EUR', '12.'],
    ['EUR', ' 7 '],
    ['JPY', '1500'],
  ] as const)('accepts %s %p', (currency, initialBalance) => {
    expect(fieldErrors(values({ currency, initialBalance }))).toEqual({});
  });

  it.each([
    ['EUR', '1.234', 'Too many decimals for this currency.'],
    ['JPY', '1.5', 'Too many decimals for this currency.'],
    ['EUR', '-1', 'Enter an amount of 0 or more.'],
    ['EUR', '', 'Enter an amount of 0 or more.'],
    ['EUR', 'abc', 'Enter an amount of 0 or more.'],
  ] as const)('rejects %s %p', (currency, initialBalance, message) => {
    expect(fieldErrors(values({ currency, initialBalance }))).toEqual({ initialBalance: message });
  });

  it('reports the name and decimals errors together', () => {
    expect(fieldErrors(values({ name: '', initialBalance: '1.234' }))).toEqual({
      name: 'Name is required.',
      initialBalance: 'Too many decimals for this currency.',
    });
  });

  it('converts valid values into a request body in minor units', () => {
    expect(toCreateAccountRequest(values({ name: ' Pot ', initialBalance: '12.5' }), 3)).toEqual({
      ownerId: 3,
      name: 'Pot',
      currency: 'EUR',
      initialBalance: 1250,
    });
  });
});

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
