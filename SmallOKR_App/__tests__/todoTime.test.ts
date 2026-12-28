import { formatTodoTime } from '../src/service/todoTime';

it.each([
  ['00:00', '00:00'],
  ['08:45', '08:45'],
  ['23:59:59', '23:59'],
  ['2026-12-28 09:15:00', '09:15'],
  ['2026-12-28T10:30', '10:30'],
  ['25:00', ''],
  ['invalid', ''],
  [null, ''],
])('formats todo time %s', (input, expected) => {
  expect(formatTodoTime(input)).toBe(expected);
});
