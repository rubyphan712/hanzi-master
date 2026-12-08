import type { PhraseAnalysis } from '../types';
import { isValidPhraseAnalysis } from '../utils/storage';

export async function analyzeChineseQuery(
  query: string,
  options?: { askNewStoryForChar?: string }
): Promise<PhraseAnalysis> {
  let response: Response;
  try {
    response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: query.trim(),
        askNewStoryForChar: options?.askNewStoryForChar,
      }),
    });
  } catch {
    throw new Error('Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.');
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    // Fallback if server returned non-JSON response
  }

  if (!response.ok) {
    const serverError =
      payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : 'Có lỗi xảy ra khi tra cứu với Gemini. Vui lòng thử lại.';
    throw new Error(serverError);
  }

  if (!isValidPhraseAnalysis(payload)) {
    throw new Error('Phản hồi từ máy chủ không hợp lệ. Vui lòng bấm Thử lại.');
  }

  return payload;
}
