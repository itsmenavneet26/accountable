import { act, renderHook } from '@testing-library/react';
import { vi } from 'vitest';
import { applyTheme, readTheme, useTheme } from './theme';

const KEY = 'accountable-theme';

afterEach(() => vi.restoreAllMocks());

test('readTheme gives light when nothing is stored', () => {
  expect(readTheme()).toBe('light');
});

test('readTheme gives dark when dark is stored', () => {
  localStorage.setItem(KEY, 'dark');
  expect(readTheme()).toBe('dark');
});

test('readTheme gives light for any other stored value', () => {
  localStorage.setItem(KEY, 'blue');
  expect(readTheme()).toBe('light');
});

test('readTheme gives light when storage cannot be read', () => {
  localStorage.setItem(KEY, 'dark');
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(readTheme()).toBe('light');
});

test('applyTheme sets the attribute and saves the mode', () => {
  applyTheme('dark');
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  expect(localStorage.getItem(KEY)).toBe('dark');
  applyTheme('light');
  expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  expect(localStorage.getItem(KEY)).toBe('light');
});

test('applyTheme still sets the attribute when storage cannot be written', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  applyTheme('dark');
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
});

test('useTheme toggles light to dark and back', () => {
  const { result } = renderHook(() => useTheme());
  expect(result.current.mode).toBe('light');
  act(() => result.current.toggle());
  expect(result.current.mode).toBe('dark');
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  act(() => result.current.toggle());
  expect(result.current.mode).toBe('light');
  expect(document.documentElement).toHaveAttribute('data-theme', 'light');
});
