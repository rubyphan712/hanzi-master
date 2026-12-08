import { Bookmark, BookmarkCheck, ExternalLink, Layers, Volume2 } from 'lucide-react';
import type { PhraseAnalysis } from '../types';
import { TonePinyin } from './TonePinyin';
import { PronunciationBox } from './PronunciationBox';
import { speakChinese } from '../services/speechService';

interface PhraseOverviewProps {
  data: PhraseAnalysis;
  selectedCharIndex: number;
  onSelectChar: (index: number) => void;
  isSaved: boolean;
  onToggleSave: () => void;
}

export function PhraseOverview({
  data,
  selectedCharIndex,
  onSelectChar,
  isSaved,
  onToggleSave,
}: PhraseOverviewProps) {
  return (
    <section className="space-y-5 rounded-2xl border border-[#e6dfd5] bg-white p-6 shadow-sm">
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="font-hanzi text-4xl font-bold tracking-wide text-[#1f1d1a] sm:text-5xl">
              {data.hanzi}
            </h2>
            {data.hanViet && (
              <span className="rounded-full border border-[#e6dfd5] bg-[#faf8f4] px-3 py-1 text-sm font-semibold uppercase tracking-wide text-[#7a2e25]">
                Hán-Việt: {data.hanViet}
              </span>
            )}
          </div>
          <div className="mt-2 text-xl font-semibold">
            <TonePinyin pinyin={data.pinyin} />
          </div>
          <p className="mt-1.5 text-base font-medium text-[#3d362f]">{data.meaningVi}</p>
        </div>

        <button
          type="button"
          onClick={onToggleSave}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition ${
            isSaved
              ? 'border-[#b83227] bg-[#b83227]/10 text-[#b83227]'
              : 'border-[#ddd4c7] bg-[#faf8f4] text-[#4a423a] hover:border-[#b83227]/50 hover:text-[#b83227]'
          }`}
        >
          {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          {isSaved ? 'Đã lưu vào Sổ từ' : 'Lưu vào Sổ từ'}
        </button>
      </div>

      {/* Pronunciation controls for full phrase */}
      <PronunciationBox targetHanzi={data.hanzi} label="Phát âm cả cụm từ" />

      {/* Compound Word Etymology / Chiết tự cụm từ */}
      {data.compoundLogic && (
        <div className="rounded-xl border border-[#ead9c8] bg-gradient-to-br from-[#fdf8f1] to-[#faf3e8] p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#9c271d]">
            <Layers className="h-4 w-4" />
            Logic ghép nghĩa (Chiết tự cụm từ)
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#2f2923]">
            {data.compoundLogic.summaryVi}
          </p>

          {data.compoundLogic.contributions.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {data.compoundLogic.contributions.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="rounded-lg border border-[#e6d5c3] bg-white px-3 py-1.5 text-xs shadow-xs">
                    <span className="font-hanzi text-base font-bold text-[#1f1d1a]">
                      {item.char}
                    </span>{' '}
                    <span className="font-semibold text-[#9c271d]">({item.hanViet})</span>
                    <span className="text-[#6f655a]">: {item.usedMeaningVi}</span>
                  </div>
                  {idx < data.compoundLogic!.contributions.length - 1 && (
                    <span className="font-bold text-[#b83227]">+</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Interactive clickable characters */}
      {data.characters.length > 0 && (
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6f655a]">
              Bấm vào từng chữ để xem bộ thủ &amp; mẹo nhớ
            </span>
            <span className="text-xs text-[#8c8175]">
              {data.characters.length} ký tự
            </span>
          </div>
          <div className="flex flex-wrap gap-3">
            {data.characters.map((ch, idx) => {
              const isSelected = idx === selectedCharIndex;
              return (
                <button
                  key={`${ch.char}-${idx}`}
                  type="button"
                  onClick={() => onSelectChar(idx)}
                  className={`group flex min-w-[92px] flex-col items-center rounded-xl border-2 px-4 py-3 transition ${
                    isSelected
                      ? 'border-[#b83227] bg-[#fff7f5] shadow-sm'
                      : 'border-[#e6dfd5] bg-[#faf8f4] hover:border-[#c9b9a6] hover:bg-white'
                  }`}
                >
                  <span className="font-hanzi text-3xl font-bold text-[#1f1d1a]">{ch.char}</span>
                  <span className="mt-1 text-sm font-semibold">
                    <TonePinyin pinyin={ch.pinyin} />
                  </span>
                  <span className="mt-0.5 text-[11px] font-medium text-[#6f655a]">
                    {ch.hanViet}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Example sentences */}
      {data.examples.length > 0 && (
        <div className="space-y-2.5 border-t border-[#f0eae1] pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#6f655a]">
            Ví dụ giao tiếp thực tế
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {data.examples.map((ex, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#ece5da] bg-[#faf8f4] p-3.5"
              >
                <div className="space-y-1">
                  <p className="font-hanzi text-base font-semibold text-[#1f1d1a]">{ex.hanzi}</p>
                  <p className="text-xs font-medium">
                    <TonePinyin pinyin={ex.pinyin} />
                  </p>
                  <p className="text-xs text-[#574f46]">{ex.meaningVi}</p>
                </div>
                <button
                  type="button"
                  onClick={() => speakChinese(ex.hanzi, 1.0)}
                  className="shrink-0 rounded-lg border border-[#dfd7cb] bg-white p-2 text-[#4a423a] transition hover:border-[#b83227] hover:text-[#b83227]"
                  title="Nghe câu ví dụ"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grounding sources */}
      {data.sources.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-[#f0eae1] pt-3 text-[11px] text-[#8c8175]">
          <span className="font-semibold">Nguồn Internet (Google Search):</span>
          {data.sources
            .filter((src) => /^https?:\/\//i.test(src.uri))
            .map((src, idx) => (
              <a
                key={idx}
                href={src.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-[#f4efe7] px-2 py-0.5 text-[#5c5349] transition hover:bg-[#e8dfd3] hover:text-[#1f1d1a]"
              >
                <span className="max-w-[180px] truncate">{src.title}</span>
                <ExternalLink className="h-2.5 w-2.5 shrink-0" />
              </a>
            ))}
        </div>
      )}
    </section>
  );
}
