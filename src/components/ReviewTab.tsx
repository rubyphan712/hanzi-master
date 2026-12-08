import { useMemo, useState } from 'react';
import {
  BookMarked,
  RotateCw,
  Volume2,
  Trophy,
  ChevronLeft,
  ChevronRight,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import type { PhraseAnalysis } from '../types';
import { TonePinyin } from './TonePinyin';
import { speakChinese } from '../services/speechService';

interface ReviewTabProps {
  savedList: PhraseAnalysis[];
  onOpenPhrase: (item: PhraseAnalysis) => void;
  onRemoveSaved: (item: PhraseAnalysis) => void;
}

type ReviewMode = 'list' | 'flashcard' | 'quiz';

export function ReviewTab({
  savedList,
  onOpenPhrase,
  onRemoveSaved,
}: ReviewTabProps) {
  const [mode, setMode] = useState<ReviewMode>('list');
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  const validSaved = useMemo(
    () => savedList.filter((item): item is PhraseAnalysis => Boolean(item && item.hanzi)),
    [savedList]
  );

  const safeCardIndex = validSaved.length > 0 ? cardIndex % validSaved.length : 0;
  const currentCard = validSaved[safeCardIndex];

  const quizTarget = validSaved.length > 0 ? validSaved[quizIndex % validSaved.length] : null;

  const quizOptions = useMemo(() => {
    if (!quizTarget || validSaved.length < 2) return [];
    const others = validSaved.filter((item) => item.hanzi !== quizTarget.hanzi);
    const shuffledOthers = [...others].sort(() => Math.random() - 0.5).slice(0, 3);
    return [quizTarget, ...shuffledOthers].sort(() => Math.random() - 0.5);
  }, [quizTarget, validSaved, quizIndex]);

  if (validSaved.length === 0) {
    return (
      <section className="rounded-2xl border border-[#e6dfd5] bg-white p-10 text-center shadow-sm">
        <BookMarked className="mx-auto h-10 w-10 text-[#c9b9a6]" />
        <h3 className="mt-3 text-lg font-bold text-[#1f1d1a]">Sổ từ của bạn đang trống</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6f655a]">
          Hãy tra cứu một chữ hoặc cụm từ bất kỳ ở tab <strong>Tra cứu</strong> rồi bấm{' '}
          <strong>“Lưu vào Sổ từ”</strong> để mở khóa chế độ Flashcard và Trắc nghiệm nghe.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      {/* Sub-mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e6dfd5] bg-white p-3 shadow-sm">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode('list')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              mode === 'list'
                ? 'bg-[#b83227] text-white'
                : 'bg-[#faf8f4] text-[#4a423a] hover:bg-[#f0eae1]'
            }`}
          >
            Danh sách ({validSaved.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('flashcard');
              setIsFlipped(false);
            }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              mode === 'flashcard'
                ? 'bg-[#b83227] text-white'
                : 'bg-[#faf8f4] text-[#4a423a] hover:bg-[#f0eae1]'
            }`}
          >
            Flashcard lật thẻ
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('quiz');
              setSelectedOption(null);
            }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              mode === 'quiz'
                ? 'bg-[#b83227] text-white'
                : 'bg-[#faf8f4] text-[#4a423a] hover:bg-[#f0eae1]'
            }`}
          >
            Nghe &amp; Chọn chữ
          </button>
        </div>

        {mode === 'quiz' && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            <Trophy className="h-3.5 w-3.5" />
            Điểm: {score}
          </div>
        )}
      </div>

      {/* Mode 1: List */}
      {mode === 'list' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {validSaved.map((item) => (
            <div
              key={item.hanzi}
              className="flex items-start justify-between gap-3 rounded-2xl border border-[#e6dfd5] bg-white p-4 shadow-xs transition hover:border-[#c9b9a6]"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-hanzi text-2xl font-bold text-[#1f1d1a]">{item.hanzi}</span>
                  <span className="text-sm font-semibold">
                    <TonePinyin pinyin={item.pinyin} />
                  </span>
                </div>
                {item.hanViet && (
                  <p className="mt-0.5 text-xs font-semibold text-[#9c271d]">{item.hanViet}</p>
                )}
                <p className="mt-1 text-sm text-[#4a423a]">{item.meaningVi}</p>
                {item.compoundLogic?.summaryVi && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-[#7c7166]">
                    {item.compoundLogic.summaryVi}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => speakChinese(item.hanzi, 1.0)}
                  className="rounded-lg border border-[#e6dfd5] p-2 text-[#4a423a] hover:border-[#b83227] hover:text-[#b83227]"
                  title="Nghe phát âm"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPhrase(item)}
                  className="rounded-lg border border-[#e6dfd5] p-2 text-[#4a423a] hover:border-[#b83227] hover:text-[#b83227]"
                  title="Xem phân tích chi tiết"
                >
                  <ExternalLink className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveSaved(item)}
                  className="rounded-lg border border-[#e6dfd5] p-2 text-[#8c8175] hover:border-red-300 hover:text-red-600"
                  title="Xóa khỏi sổ từ"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Mode 2: Flashcard */}
      {mode === 'flashcard' && currentCard && (
        <div className="mx-auto max-w-xl space-y-4">
          <div
            onClick={() => setIsFlipped((v) => !v)}
            className="flex min-h-[290px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-[#e6dfd5] bg-white p-8 text-center shadow-sm transition hover:border-[#b83227]/50"
          >
            {!isFlipped ? (
              <>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#8c8175]">
                  Mặt trước — Bấm để lật thẻ
                </span>
                <p className="font-hanzi mt-5 text-6xl font-bold text-[#1f1d1a]">
                  {currentCard.hanzi}
                </p>
                {currentCard.characters.length > 0 && (
                  <div className="mt-5 flex flex-wrap justify-center gap-2 text-xs text-[#6f655a]">
                    {currentCard.characters.map((c, idx) => (
                      <span key={idx} className="rounded-full bg-[#faf8f4] px-3 py-1">
                        Bộ {c.mainRadical.symbol} ({c.mainRadical.nameVi})
                      </span>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakChinese(currentCard.hanzi, 1.0);
                  }}
                  className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-[#dfd7cb] bg-[#faf8f4] px-3.5 py-1.5 text-xs font-semibold text-[#3d362f] hover:border-[#b83227] hover:text-[#b83227]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Nghe gợi ý
                </button>
              </>
            ) : (
              <div className="space-y-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#b83227]">
                  Mặt sau — Đáp án &amp; Chiết tự
                </span>
                <div className="text-2xl font-bold">
                  <TonePinyin pinyin={currentCard.pinyin} />
                </div>
                {currentCard.hanViet && (
                  <p className="text-sm font-bold text-[#9c271d]">
                    Hán-Việt: {currentCard.hanViet}
                  </p>
                )}
                <p className="text-base font-semibold text-[#1f1d1a]">{currentCard.meaningVi}</p>
                {currentCard.compoundLogic?.summaryVi ? (
                  <p className="rounded-xl bg-[#fdf8f1] p-3 text-xs leading-relaxed text-[#4a423a]">
                    {currentCard.compoundLogic.summaryVi}
                  </p>
                ) : (
                  currentCard.characters[0]?.mnemonicStoryVi && (
                    <p className="rounded-xl bg-[#fdf8f1] p-3 text-xs leading-relaxed text-[#4a423a]">
                      {currentCard.characters[0].mnemonicStoryVi}
                    </p>
                  )
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setCardIndex((i) => (i - 1 + validSaved.length) % validSaved.length);
                setIsFlipped(false);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#e6dfd5] bg-white px-4 py-2 text-sm font-semibold text-[#3d362f] hover:bg-[#faf8f4]"
            >
              <ChevronLeft className="h-4 w-4" />
              Trước
            </button>
            <button
              type="button"
              onClick={() => setIsFlipped((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6f655a] hover:text-[#b83227]"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Thẻ {safeCardIndex + 1} / {validSaved.length}
            </button>
            <button
              type="button"
              onClick={() => {
                setCardIndex((i) => (i + 1) % validSaved.length);
                setIsFlipped(false);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#e6dfd5] bg-white px-4 py-2 text-sm font-semibold text-[#3d362f] hover:bg-[#faf8f4]"
            >
              Tiếp
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Mode 3: Listen & Choose Quiz */}
      {mode === 'quiz' && (
        <div className="mx-auto max-w-xl rounded-2xl border border-[#e6dfd5] bg-white p-6 shadow-sm">
          {validSaved.length < 2 ? (
            <p className="py-6 text-center text-sm text-[#6f655a]">
              Hãy lưu ít nhất <strong>2 từ</strong> vào Sổ từ để bắt đầu trò chơi Nghe &amp; Chọn chữ.
            </p>
          ) : (
            quizTarget && (
              <div className="space-y-5 text-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#8c8175]">
                    Nghe phát âm và chọn chữ Hán đúng
                  </p>
                  <button
                    type="button"
                    onClick={() => speakChinese(quizTarget.hanzi, 1.0)}
                    className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-[#b83227] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#9c271d]"
                  >
                    <Volume2 className="h-5 w-5" />
                    Phát âm thanh tiếng Trung
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {quizOptions.map((opt) => {
                    const isPicked = selectedOption === opt.hanzi;
                    const isCorrect = opt.hanzi === quizTarget.hanzi;
                    let style = 'border-[#e6dfd5] bg-[#faf8f4] hover:border-[#b83227]/60';
                    if (selectedOption) {
                      if (isCorrect) style = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                      else if (isPicked) style = 'border-red-400 bg-red-50 text-red-900';
                    }

                    return (
                      <button
                        key={opt.hanzi}
                        type="button"
                        disabled={selectedOption !== null}
                        onClick={() => {
                          setSelectedOption(opt.hanzi);
                          if (opt.hanzi === quizTarget.hanzi) {
                            setScore((s) => s + 1);
                          }
                        }}
                        className={`rounded-xl border-2 p-4 transition ${style}`}
                      >
                        <span className="font-hanzi block text-3xl font-bold">{opt.hanzi}</span>
                        {selectedOption && (
                          <span className="mt-1 block text-xs text-[#5c5349]">
                            {opt.pinyin} — {opt.meaningVi}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedOption && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOption(null);
                      setQuizIndex((i) => i + 1);
                    }}
                    className="rounded-xl bg-[#1f1d1a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3a352f]"
                  >
                    Câu tiếp theo →
                  </button>
                )}
              </div>
            )
          )}
        </div>
      )}
    </section>
  );
}
