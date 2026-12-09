import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

beforeEach(() => {
  // The mode lives in jsdom's shared storage and <html>, so each test starts in light mode.
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

afterEach(() => cleanup());
