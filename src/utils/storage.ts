import type { PhraseAnalysis } from '../types';

const HISTORY_KEY = 'hanzi_master_history_v1';
const SAVED_KEY = 'hanzi_master_saved_v1';
const USER_API_KEY_STORAGE = 'hanzi_master_user_api_key';
const MAX_HISTORY = 30;

export function loadHistory(): PhraseAnalysis[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as PhraseAnalysis[]) : [];
  } catch {
    return [];
  }
}

export function saveToHistory(entry: PhraseAnalysis): PhraseAnalysis[] {
  const existing = loadHistory().filter((item) => item.hanzi !== entry.hanzi);
  const updated = [entry, ...existing].slice(0, MAX_HISTORY);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function findInCache(query: string): PhraseAnalysis | undefined {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return undefined;
  const all = [...loadSaved(), ...loadHistory()];
  return all.find(
    (item) =>
      item.hanzi === query.trim() ||
      item.query.trim().toLowerCase() === normalized
  );
}

export function loadSaved(): PhraseAnalysis[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    return raw ? (JSON.parse(raw) as PhraseAnalysis[]) : [];
  } catch {
    return [];
  }
}

export function toggleSavedPhrase(entry: PhraseAnalysis): {
  savedList: PhraseAnalysis[];
  isSaved: boolean;
} {
  const current = loadSaved();
  const exists = current.some((item) => item.hanzi === entry.hanzi);
  const updated = exists
    ? current.filter((item) => item.hanzi !== entry.hanzi)
    : [entry, ...current];
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return { savedList: updated, isSaved: !exists };
}

export function updateSavedEntry(entry: PhraseAnalysis): PhraseAnalysis[] {
  const current = loadSaved();
  const exists = current.some((item) => item.hanzi === entry.hanzi);
  if (!exists) return current;
  const updated = current.map((item) => (item.hanzi === entry.hanzi ? entry : item));
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function getStoredUserApiKey(): string {
  try {
    return localStorage.getItem(USER_API_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setStoredUserApiKey(key: string): void {
  try {
    if (key.trim()) {
      localStorage.setItem(USER_API_KEY_STORAGE, key.trim());
    } else {
      localStorage.removeItem(USER_API_KEY_STORAGE);
    }
  } catch {
    // Ignore storage quota errors
  }
}
