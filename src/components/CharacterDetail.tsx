import { BookOpen, RefreshCw, Sparkles, Puzzle } from 'lucide-react';
import type { CharacterAnalysis, RadicalRole } from '../types';
import { getToneBadgeStyle, getToneLabel } from '../utils/toneColors';
import { TonePinyin } from './TonePinyin';
import { WritingCanvas } from './WritingCanvas';
import { PronunciationBox } from './PronunciationBox';

interface CharacterDetailProps {
  character: CharacterAnalysis;
  onRefreshMnemonic: (char: string) => void;
  isRefreshing: boolean;
}

function getRoleStyle(role: RadicalRole): string {
  switch (role) {
    case 'Biểu nghĩa':
      return 'border-emerald-200 bg-emerald-50/70 text-emerald-900';
    case 'Biểu âm':
      return 'border-blue-200 bg-blue-50/70 text-blue-900';
    case 'Hội ý':
      return 'border-amber-200 bg-amber-50/70 text-amber-900';
    default:
      return 'border-stone-200 bg-stone-50 text-stone-800';
  }
}

function getRoleBadgeStyle(role: RadicalRole): string {
  switch (role) {
    case 'Biểu nghĩa':
      return 'bg-emerald-600 text-white';
    case 'Biểu âm':
      return 'bg-blue-600 text-white';
    case 'Hội ý':
      return 'bg-amber-600 text-white';
    default:
      return 'bg-stone-500 text-white';
  }
}

export function CharacterDetail({
  character,
  onRefreshMnemonic,
  isRefreshing,
}: CharacterDetailProps) {
  return (
    <section className="rounded-2xl border border-[#e6dfd5] bg-white p-6 shadow-sm">
      <div className="grid gap-6 lg:grid-cols-[1fr_220px]">
        {/* Left column: character info, radicals, mnemonic */}
        <div className="space-y-5">
          {/* Character header */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="tianzige flex h-24 w-24 shrink-0 items-center justify-center rounded-xl shadow-xs">
              <span className="font-hanzi text-6xl font-bold text-[#1f1d1a]">
                {character.char}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-2xl font-bold">
                  <TonePinyin pinyin={character.pinyin} />
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getToneBadgeStyle(
                    character.tone
                  )}`}
                >
                  {getToneLabel(character.tone)}
                </span>
                {character.hanViet && (
                  <span className="rounded-full bg-[#f4efe7] px-2.5 py-0.5 text-xs font-semibold text-[#5c5349]">
                    Hán-Việt: {character.hanViet}
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-[#3d362f]">
                <span className="text-[#8c8175]">Nghĩa riêng: </span>
                {character.meaningVi}
              </p>
              {character.mainRadical.symbol && (
                <p className="text-xs text-[#6f655a]">
                  <span className="font-semibold text-[#4a423a]">Bộ thủ chính:</span>{' '}
                  <span className="font-hanzi rounded bg-[#f4efe7] px-1.5 py-0.5 text-sm font-bold text-[#9c271d]">
                    {character.mainRadical.symbol}
                  </span>{' '}
                  — {character.mainRadical.nameVi} ({character.mainRadical.meaningVi})
                </p>
              )}
            </div>
          </div>

          {/* Single-character pronunciation */}
          <PronunciationBox targetHanzi={character.char} compact />

          {/* Radical & component breakdown */}
          <div>
            <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6f655a]">
              <Puzzle className="h-4 w-4 text-[#b83227]" />
              Phân tích Bộ thủ &amp; Thành phần cấu tạo
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {character.components.map((comp, idx) => (
                <div
                  key={`${comp.symbol}-${idx}`}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 ${getRoleStyle(
                    comp.role
                  )}`}
                >
                  <div className="font-hanzi flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white/90 text-2xl font-bold text-[#1f1d1a] shadow-xs">
                    {comp.symbol}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold">{comp.nameVi}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${getRoleBadgeStyle(
                          comp.role
                        )}`}
                      >
                        {comp.role}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed opacity-90">{comp.meaningVi}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mnemonic story from Internet */}
          <div className="rounded-xl border border-[#e6d5c3] bg-[#fdfaf5] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#9c271d]">
                <Sparkles className="h-4 w-4" />
                Câu chuyện / Mẹo ghi nhớ theo bộ thủ
              </div>
              <button
                type="button"
                disabled={isRefreshing}
                onClick={() => onRefreshMnemonic(character.char)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfd2c2] bg-white px-2.5 py-1 text-xs font-semibold text-[#5c5349] transition hover:border-[#b83227] hover:text-[#b83227] disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'Đang tìm...' : 'Tìm cách nhớ khác'}
              </button>
            </div>
            <p className="mt-2.5 flex items-start gap-2 text-sm leading-relaxed text-[#2d2823]">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#b83227]/70" />
              <span>{character.mnemonicStoryVi}</span>
            </p>
          </div>
        </div>

        {/* Right column: Writing Canvas */}
        <div className="flex flex-col items-center justify-start border-t border-[#f0eae1] pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <WritingCanvas character={character.char} />
        </div>
      </div>
    </section>
  );
}
