import { useState, type FormEvent } from 'react';
import { Search, Sparkles, Clock, Loader2 } from 'lucide-react';
import type { PhraseAnalysis } from '../types';

interface SearchBarProps {
  onSearch: (query: string) => void;
  isLoading: boolean;
  history: PhraseAnalysis[];
  onSelectHistory: (item: PhraseAnalysis) => void;
}

const SUGGESTIONS = ['hộ chiếu', '电脑', '没关系', 'xuéxí', '矛盾', '休息'];

export function SearchBar({
  onSearch,
  isLoading,
  history,
  onSelectHistory,
}: SearchBarProps) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSearch(trimmed);
  };

  return (
    <section className="rounded-2xl border border-[#e6dfd5] bg-white p-5 shadow-sm">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#8c8175]" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập chữ Hán, cụm từ (护照, 没关系), Pinyin (huzhao) hoặc nghĩa tiếng Việt (hộ chiếu)..."
            className="w-full rounded-xl border border-[#ddd4c7] bg-[#faf8f4] py-3.5 pr-4 pl-12 text-base text-[#1f1d1a] placeholder-[#9c9184] transition focus:border-[#b83227] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#b83227]/15"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#b83227] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#9c271d] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang tìm...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Phân tích
            </>
          )}
        </button>
      </form>

      <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-[#6f655a]">
        <span className="font-medium">Thử nhanh:</span>
        {SUGGESTIONS.map((item) => (
          <button
            key={item}
            type="button"
            disabled={isLoading}
            onClick={() => {
              setInput(item);
              onSearch(item);
            }}
            className="rounded-full border border-[#e6dfd5] bg-[#faf8f4] px-3 py-1 font-medium text-[#4a423a] transition hover:border-[#b83227]/50 hover:bg-[#b83227]/5 hover:text-[#b83227] disabled:opacity-50"
          >
            {item}
          </button>
        ))}
      </div>

      {history.some((item) => Boolean(item && item.hanzi)) && (
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#f0eae1] pt-3 text-xs text-[#6f655a]">
          <span className="inline-flex items-center gap-1 font-medium">
            <Clock className="h-3.5 w-3.5" />
            Gần đây:
          </span>
          {history
            .filter((item): item is PhraseAnalysis => Boolean(item && item.hanzi))
            .slice(0, 8)
            .map((item, idx) => (
              <button
                key={`${item.hanzi}-${idx}`}
                type="button"
                onClick={() => onSelectHistory(item)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-transparent bg-[#f4efe7] px-2.5 py-1 text-[#3a332c] transition hover:border-[#d9cfc1] hover:bg-[#ece4d8]"
              >
                <span className="font-hanzi text-sm font-medium">{item.hanzi}</span>
                <span className="max-w-[110px] truncate text-[#7c7166]">
                  {item.hanViet || item.meaningVi}
                </span>
              </button>
            ))}
        </div>
      )}
    </section>
  );
}
