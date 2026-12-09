const NICKNAME_KEY = 'amar_nickname';
export const NICKNAME_EVENT = 'amar:nickname-changed';

export function sanitizeNickname(raw) {
  return String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 16);
}

export function getStoredNickname() {
  if (typeof window === 'undefined') return '';
  try {
    return sanitizeNickname(window.localStorage.getItem(NICKNAME_KEY) || '');
  } catch {
    return '';
  }
}

export function saveStoredNickname(raw) {
  const cleaned = sanitizeNickname(raw);
  if (typeof window === 'undefined') return cleaned;
  try {
    if (cleaned) {
      window.localStorage.setItem(NICKNAME_KEY, cleaned);
    } else {
      window.localStorage.removeItem(NICKNAME_KEY);
    }
    window.dispatchEvent(new CustomEvent(NICKNAME_EVENT, { detail: cleaned }));
  } catch {
    // Ignore storage errors
  }
  return cleaned;
}
