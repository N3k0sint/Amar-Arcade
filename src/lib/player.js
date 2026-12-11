const NICKNAME_KEY = 'amar_nickname';
const HIDE_LEADERBOARD_KEY = 'amar_hide_leaderboard';
const PLAYER_TOKEN_KEY = 'amar_player_token';

export const NICKNAME_EVENT = 'amar:nickname-changed';
export const PRIVACY_EVENT = 'amar:privacy-changed';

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

export function getHideOnLeaderboard() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(HIDE_LEADERBOARD_KEY) === '1';
  } catch {
    return false;
  }
}

export function setHideOnLeaderboard(hidden) {
  if (typeof window === 'undefined') return Boolean(hidden);
  const val = Boolean(hidden);
  try {
    window.localStorage.setItem(HIDE_LEADERBOARD_KEY, val ? '1' : '0');
    window.dispatchEvent(new CustomEvent(PRIVACY_EVENT, { detail: val }));
  } catch {
    // Ignore storage errors
  }
  return val;
}

export function getOrCreatePlayerToken() {
  if (typeof window === 'undefined') return '';
  try {
    let token = window.localStorage.getItem(PLAYER_TOKEN_KEY);
    if (!token) {
      token =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `amar-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      window.localStorage.setItem(PLAYER_TOKEN_KEY, token);
    }
    return token;
  } catch {
    return '';
  }
}

export function clearAllLocalData() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(NICKNAME_KEY);
    window.localStorage.removeItem(HIDE_LEADERBOARD_KEY);
    window.localStorage.removeItem(PLAYER_TOKEN_KEY);
    window.localStorage.removeItem('amar_theme');
    window.localStorage.removeItem('amar_muted');
    window.dispatchEvent(new CustomEvent(NICKNAME_EVENT, { detail: '' }));
    window.dispatchEvent(new CustomEvent(PRIVACY_EVENT, { detail: false }));
  } catch {
    // Ignore storage errors
  }
}
