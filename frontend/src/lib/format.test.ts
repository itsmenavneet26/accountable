import { date, dateTime, dueIn, money, monthLabel, percent, plural, shortMoney } from './format';

test('money has its currency, and cents only when present', () => {
  expect(money(12500)).toBe('$12,500');
  expect(money(0)).toBe('$0');
  expect(money(12500.5)).toBe('$12,500.50');
  expect(money(1234567)).toBe('$1,234,567');
});

test('short money for cards and charts', () => {
  expect(shortMoney(12500)).toBe('$12.5k');
  expect(shortMoney(48000)).toBe('$48k');
  expect(shortMoney(1200000)).toBe('$1.2M');
  expect(shortMoney(1000000)).toBe('$1M');
  expect(shortMoney(999999)).toBe('$1M');
  expect(shortMoney(950)).toBe('$950');
  expect(shortMoney(0)).toBe('$0');
});

test('percentages have no decimals', () => {
  expect(percent(60)).toBe('60%');
  expect(percent(33.4)).toBe('33%');
});

test('dates read 12 Mar 2026 whatever the time zone', () => {
  expect(date('2026-03-12')).toBe('12 Mar 2026');
  expect(date('2026-12-01T23:30:00')).toBe('1 Dec 2026');
  expect(date(null)).toBe('');
  expect(dateTime('2026-12-04T14:05:00')).toBe('4 Dec 2026, 14:05');
  expect(monthLabel('2026-01')).toBe('Jan');
});

test('follow-ups read as relative days', () => {
  expect(dueIn(3)).toBe('In 3 days');
  expect(dueIn(1)).toBe('Tomorrow');
  expect(dueIn(0)).toBe('Today');
  expect(dueIn(-1)).toBe('1 day overdue');
  expect(dueIn(-2)).toBe('2 days overdue');
});

test('plurals', () => {
  expect(plural(1, 'deal')).toBe('1 deal');
  expect(plural(3, 'activity', 'activities')).toBe('3 activities');
});
