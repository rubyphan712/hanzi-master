import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, Snail, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  compareHanziStrings,
  isSpeechRecognitionSupported,
  speakChinese,
  startChineseRecognition,
} from '../services/speechService';

interface PronunciationBoxProps {
  targetHanzi: string;
  label?: string;
  compact?: boolean;
}

export function PronunciationBox({
  targetHanzi,
  label = 'Luyện phát âm',
  compact = false,
}: PronunciationBoxProps) {
  const [isListening, setIsListening] = useState(false);
  const [spoken, setSpoken] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setSpoken(null);
    setErrorMsg(null);
    if (stopRef.current) {
      stopRef.current();
      stopRef.current = null;
      setIsListening(false);
    }
  }, [targetHanzi]);

  const handleToggleRecord = () => {
    if (isListening) {
      stopRef.current?.();
      stopRef.current = null;
      setIsListening(false);
      return;
    }

    setSpoken(null);
    setErrorMsg(null);
    setIsListening(true);

    stopRef.current = startChineseRecognition({
      onResult: ({ transcript }) => {
        setSpoken(transcript);
      },
      onError: (msg) => {
        setErrorMsg(msg);
      },
      onEnd: () => {
        setIsListening(false);
        stopRef.current = null;
      },
    });
  };

  const comparison = spoken !== null ? compareHanziStrings(targetHanzi, spoken) : null;
  const sttSupported = isSpeechRecognitionSupported();

  return (
    <div className={compact ? 'space-y-2.5' : 'rounded-xl border border-[#ece5da] bg-[#faf8f4] p-4 space-y-3'}>
      <div className="flex flex-wrap items-center gap-2">
        {!compact && (
          <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-[#6f655a]">
            {label}
          </span>
        )}
        <button
          type="button"
          onClick={() => speakChinese(targetHanzi, 1.0)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfd7cb] bg-white px-3 py-1.5 text-xs font-semibold text-[#2d2823] transition hover:border-[#b83227]/50 hover:text-[#b83227]"
        >
          <Volume2 className="h-3.5 w-3.5" />
          Nghe chuẩn (1x)
        </button>
        <button
          type="button"
          onClick={() => speakChinese(targetHanzi, 0.6)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfd7cb] bg-white px-3 py-1.5 text-xs font-semibold text-[#2d2823] transition hover:border-[#b83227]/50 hover:text-[#b83227]"
        >
          <Snail className="h-3.5 w-3.5" />
          Nghe chậm (0.6x)
        </button>
        <button
          type="button"
          onClick={handleToggleRecord}
          title={sttSupported ? 'Bấm để đọc tiếng Trung' : 'Trình duyệt chưa hỗ trợ thu âm'}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
            isListening
              ? 'animate-pulse bg-[#b83227] text-white shadow-sm'
              : 'border border-[#b83227]/30 bg-[#b83227]/10 text-[#9c271d] hover:bg-[#b83227] hover:text-white'
          }`}
        >
          {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          {isListening ? 'Đang nghe... (bấm để dừng)' : 'Luyện đọc'}
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {comparison && spoken !== null && (
        <div className="rounded-lg border border-[#e6dfd5] bg-white p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[#6f655a]">Máy nghe được:</span>
              <span className="font-hanzi text-base font-semibold text-[#1f1d1a]">
                {spoken || '(không rõ)'}
              </span>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                comparison.accuracy === 100
                  ? 'bg-emerald-50 text-emerald-700'
                  : comparison.accuracy >= 50
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {comparison.accuracy === 100 && <CheckCircle2 className="h-3.5 w-3.5" />}
              {comparison.accuracy === 100
                ? 'Chuẩn xác 100%'
                : comparison.accuracy >= 50
                ? `Gần đúng (${comparison.accuracy}%) — chú ý thanh điệu`
                : `Chưa khớp (${comparison.accuracy}%) — thử đọc chậm lại`}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[#6f655a]">Đối chiếu:</span>
            {comparison.chars.map((item, idx) => (
              <span
                key={idx}
                className={`font-hanzi rounded px-2 py-0.5 text-sm font-bold ${
                  item.matched
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {item.char}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
