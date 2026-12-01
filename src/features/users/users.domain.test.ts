import { parseUserId } from './users.domain';

it.each([
  ['1', 1],
  ['42', 42],
  [undefined, undefined],
  ['', undefined],
  ['0', undefined],
  ['-1', undefined],
  ['1.5', undefined],
  ['abc', undefined],
  ['1abc', undefined],
])('parseUserId(%p) is %p', (value, expected) => {
  expect(parseUserId(value)).toBe(expected);
});
