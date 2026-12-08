import type { PhraseAnalysis } from '../types';

const HISTORY_KEY = 'hanzi_master_history_v1';
const SAVED_KEY = 'hanzi_master_saved_v1';
const MAX_HISTORY = 30;

export function isValidPhraseAnalysis(value: unknown): value is PhraseAnalysis {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.hanzi === 'string' &&
    candidate.hanzi.trim().length > 0 &&
    Array.isArray(candidate.characters)
  );
}

function loadList(storageKey: string): PhraseAnalysis[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.removeItem(storageKey);
      return [];
    }
    const valid = parsed.filter(isValidPhraseAnalysis);
    if (valid.length !== parsed.length) {
      localStorage.setItem(storageKey, JSON.stringify(valid));
    }
    return valid;
  } catch {
    return [];
  }
}

export function loadHistory(): PhraseAnalysis[] {
  return loadList(HISTORY_KEY);
}

export function saveToHistory(entry: PhraseAnalysis): PhraseAnalysis[] {
  const current = loadHistory();
  if (!isValidPhraseAnalysis(entry)) {
    return current;
  }
  const existing = current.filter((item) => item.hanzi !== entry.hanzi);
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
      (typeof item.query === 'string' && item.query.trim().toLowerCase() === normalized)
  );
}

export function loadSaved(): PhraseAnalysis[] {
  return loadList(SAVED_KEY);
}

export function toggleSavedPhrase(entry: PhraseAnalysis): {
  savedList: PhraseAnalysis[];
  isSaved: boolean;
} {
  const current = loadSaved();
  if (!isValidPhraseAnalysis(entry)) {
    return { savedList: current, isSaved: false };
  }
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
  if (!isValidPhraseAnalysis(entry)) {
    return current;
  }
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
