import { useState } from 'react';

// Light or dark mode (spec R7a). The browser keeps the choice in local storage; index.html applies it before
// the first paint with the same key and attribute, so keep the two in step.

export type Mode = 'light' | 'dark';

const KEY = 'accountable-theme';

/** The saved mode. Anything but "dark", or storage that can't be read, means light. */
export function readTheme(): Mode {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** Shows the mode at once and saves it for next time. */
export function applyTheme(mode: Mode) {
  document.documentElement.dataset.theme = mode;
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    // Storage is unavailable (blocked or private window): the mode still applies until the page closes.
  }
}

export function useTheme() {
  const [mode, setMode] = useState<Mode>(readTheme);
  function toggle() {
    const next: Mode = mode === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    setMode(next);
  }
  return { mode, toggle };
}
