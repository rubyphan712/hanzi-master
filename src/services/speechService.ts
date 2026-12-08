export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakChinese(text: string, rate: 0.6 | 1.0 = 1.0): void {
  if (!isSpeechSynthesisSupported() || !text.trim()) return;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'zh-CN';
  utterance.rate = rate;

  const voices = window.speechSynthesis.getVoices();
  const zhVoice =
    voices.find((v) => v.lang === 'zh-CN' && /google|microsoft|xiaoxiao|tingting/i.test(v.name)) ||
    voices.find((v) => v.lang === 'zh-CN') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('zh'));

  if (zhVoice) {
    utterance.voice = zhVoice;
  }

  window.speechSynthesis.speak(utterance);
}

export interface SpeechRecognitionResultData {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function startChineseRecognition(callbacks: {
  onResult: (data: SpeechRecognitionResultData) => void;
  onError: (friendlyMessage: string) => void;
  onEnd: () => void;
}): (() => void) | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError(
      'Trình duyệt hiện tại chưa hỗ trợ nhận diện giọng nói. Hãy dùng Google Chrome hoặc Microsoft Edge để luyện phát âm.'
    );
    callbacks.onEnd();
    return null;
  }

  const recognition = new Ctor();
  recognition.lang = 'zh-CN';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  recognition.onresult = (event) => {
    const first = event.results?.[0]?.[0];
    if (first) {
      callbacks.onResult({
        transcript: first.transcript.replace(/[。，！？、\s]/g, ''),
        confidence: first.confidence || 0,
      });
    }
  };

  recognition.onerror = (event) => {
    switch (event.error) {
      case 'not-allowed':
      case 'service-not-allowed':
        callbacks.onError('Bạn chưa cấp quyền Micro. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ để cho phép Micro.');
        break;
      case 'no-speech':
        callbacks.onError('Không nghe thấy giọng nói. Hãy bấm lại và đọc rõ gần micro hơn.');
        break;
      case 'network':
        callbacks.onError('Lỗi kết nối mạng khi nhận diện giọng nói.');
        break;
      default:
        callbacks.onError(`Không thể thu âm (${event.error}). Hãy thử lại.`);
    }
  };

  recognition.onend = () => {
    callbacks.onEnd();
  };

  try {
    recognition.start();
  } catch {
    callbacks.onError('Micro đang bận hoặc chưa sẵn sàng. Hãy thử lại.');
    callbacks.onEnd();
    return null;
  }

  return () => {
    try {
      recognition.stop();
    } catch {
      // Ignore stop errors
    }
  };
}

export function compareHanziStrings(
  target: string,
  spoken: string
): {
  chars: Array<{ char: string; matched: boolean }>;
  accuracy: number;
} {
  const cleanTarget = target.replace(/[。，！？、\s,.!?]/g, '');
  const cleanSpoken = spoken.replace(/[。，！？、\s,.!?]/g, '');
  const targetChars = Array.from(cleanTarget);
  const spokenChars = Array.from(cleanSpoken);

  let matchedCount = 0;
  const chars = targetChars.map((ch, idx) => {
    const matched = spokenChars[idx] === ch || (targetChars.length > 1 && spokenChars.includes(ch));
    if (matched) matchedCount += 1;
    return { char: ch, matched };
  });

  const accuracy = targetChars.length > 0 ? Math.round((matchedCount / targetChars.length) * 100) : 0;
  return { chars, accuracy };
}
