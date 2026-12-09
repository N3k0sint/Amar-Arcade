const THEME_KEY = 'amar_theme';
export const THEME_EVENT = 'amar:theme-changed';

export function getStoredTheme() {
  if (typeof window === 'undefined') return 'dark';
  try {
    const val = window.localStorage.getItem(THEME_KEY);
    return val === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyTheme(theme) {
  const next = theme === 'light' ? 'light' : 'dark';
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', next === 'dark');
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_KEY, next);
      window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: next }));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function toggleTheme() {
  const current = getStoredTheme();
  return applyTheme(current === 'dark' ? 'light' : 'dark');
}
