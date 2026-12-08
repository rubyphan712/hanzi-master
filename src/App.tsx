import { useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  KeyRound,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import type { PhraseAnalysis } from './types';
import { analyzeChineseQuery, resolveApiKey } from './services/geminiService';
import {
  findInCache,
  loadHistory,
  loadSaved,
  saveToHistory,
  toggleSavedPhrase,
  updateSavedEntry,
} from './utils/storage';
import { SearchBar } from './components/SearchBar';
import { PhraseOverview } from './components/PhraseOverview';
import { CharacterDetail } from './components/CharacterDetail';
import { ReviewTab } from './components/ReviewTab';
import { ApiKeyModal } from './components/ApiKeyModal';

type ActiveTab = 'lookup' | 'review';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('lookup');
  const [currentPhrase, setCurrentPhrase] = useState<PhraseAnalysis | null>(null);
  const [selectedCharIndex, setSelectedCharIndex] = useState(0);
  const [history, setHistory] = useState<PhraseAnalysis[]>(() => loadHistory());
  const [savedList, setSavedList] = useState<PhraseAnalysis[]>(() => loadSaved());
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshingMnemonic, setIsRefreshingMnemonic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastQuery, setLastQuery] = useState('');
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [proxyBlocked, setProxyBlocked] = useState(false);

  const runLookup = async (query: string, forceFresh = false) => {
    setError(null);
    setProxyBlocked(false);
    setLastQuery(query);
    setActiveTab('lookup');

    if (!forceFresh) {
      const cached = findInCache(query);
      if (cached) {
        setCurrentPhrase(cached);
        setSelectedCharIndex(0);
        return;
      }
    }

    if (!resolveApiKey()) {
      setIsKeyModalOpen(true);
      return;
    }

    setIsLoading(true);
    try {
      const result = await analyzeChineseQuery(query);
      setCurrentPhrase(result);
      setSelectedCharIndex(0);
      setHistory(saveToHistory(result));
      setSavedList(updateSavedEntry(result));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Có lỗi xảy ra khi tra cứu.';
      if (msg === 'MISSING_API_KEY') {
        setIsKeyModalOpen(true);
      } else if (msg === 'PROXY_BLOCKED') {
        setProxyBlocked(true);
        setError(
          'Proxy xem trước của Google AI Studio đang chặn gọi API trực tiếp. Hãy bấm "Nhập API Key" để dán Gemini API Key miễn phí của bạn, hoặc Deploy lên Cloud Run / Vercel.'
        );
      } else {
        setError(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefreshMnemonic = async (char: string) => {
    if (!currentPhrase || isRefreshingMnemonic) return;
    if (!resolveApiKey()) {
      setIsKeyModalOpen(true);
      return;
    }

    setIsRefreshingMnemonic(true);
    setError(null);
    try {
      const refreshed = await analyzeChineseQuery(currentPhrase.hanzi, {
        askNewStoryForChar: char,
      });
      setCurrentPhrase(refreshed);
      setHistory(saveToHistory(refreshed));
      setSavedList(updateSavedEntry(refreshed));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tìm câu chuyện nhớ mới.');
    } finally {
      setIsRefreshingMnemonic(false);
    }
  };

  const isCurrentSaved = currentPhrase
    ? savedList.some((item) => item.hanzi === currentPhrase.hanzi)
    : false;

  const selectedCharacter =
    currentPhrase && currentPhrase.characters[selectedCharIndex]
      ? currentPhrase.characters[selectedCharIndex]
      : null;

  return (
    <div className="min-h-screen bg-[#faf8f4] text-[#1f1d1a]">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#e6dfd5] bg-[#faf8f4]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="font-hanzi flex h-10 w-10 items-center justify-center rounded-xl bg-[#b83227] text-xl font-bold text-white shadow-xs">
              字
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight text-[#1f1d1a] sm:text-lg">
                Hán Tự Chiết Tự &amp; Phát Âm
              </h1>
              <p className="text-[11px] text-[#7c7166]">
                Gemini + Google Search • Chiết tự cụm từ &amp; Bộ thủ 100% Tiếng Việt
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <nav className="flex rounded-xl border border-[#e6dfd5] bg-white p-1">
              <button
                type="button"
                onClick={() => setActiveTab('lookup')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'lookup'
                    ? 'bg-[#b83227] text-white'
                    : 'text-[#5c5349] hover:text-[#1f1d1a]'
                }`}
              >
                <Search className="h-3.5 w-3.5" />
                Tra cứu
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('review')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'review'
                    ? 'bg-[#b83227] text-white'
                    : 'text-[#5c5349] hover:text-[#1f1d1a]'
                }`}
              >
                <BookMarked className="h-3.5 w-3.5" />
                Sổ từ &amp; Ôn tập
                {savedList.length > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                      activeTab === 'review'
                        ? 'bg-white/20 text-white'
                        : 'bg-[#f4efe7] text-[#9c271d]'
                    }`}
                  >
                    {savedList.length}
                  </span>
                )}
              </button>
            </nav>

            <button
              type="button"
              onClick={() => setIsKeyModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e6dfd5] bg-white px-3 py-2 text-xs font-semibold text-[#5c5349] transition hover:border-[#b83227] hover:text-[#b83227]"
              title="Cấu hình Gemini API Key"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">API Key</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
        {/* Tone color legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6f655a]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold">Màu thanh điệu:</span>
            <span className="font-semibold text-[#c92a2a]">● Thanh 1 (ā)</span>
            <span className="font-semibold text-[#d97706]">● Thanh 2 (á)</span>
            <span className="font-semibold text-[#15803d]">● Thanh 3 (ǎ)</span>
            <span className="font-semibold text-[#1d4ed8]">● Thanh 4 (à)</span>
            <span className="font-semibold text-[#6b7280]">● Thanh nhẹ</span>
          </div>
        </div>

        {activeTab === 'lookup' ? (
          <>
            <SearchBar
              onSearch={(q) => runLookup(q, false)}
              isLoading={isLoading}
              history={history}
              onSelectHistory={(item) => {
                setCurrentPhrase(item);
                setSelectedCharIndex(0);
                setError(null);
              }}
            />

            {/* Loading state */}
            {isLoading && (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e6dfd5] bg-white py-16 text-center shadow-sm">
                <Loader2 className="h-9 w-9 animate-spin text-[#b83227]" />
                <p className="mt-4 text-sm font-semibold text-[#1f1d1a]">
                  Đang tìm trên Internet &amp; phân tích chiết tự cho “{lastQuery}”...
                </p>
                <p className="mt-1 text-xs text-[#7c7166]">
                  Gemini đang tổng hợp logic ghép nghĩa, bộ thủ tiếng Việt và mẹo nhớ dễ hình dung
                </p>
              </div>
            )}

            {/* Error state */}
            {error && !isLoading && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  <div>
                    <p className="font-semibold">Không thể hoàn tất tra cứu</p>
                    <p className="mt-0.5 text-xs text-red-800">{error}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {proxyBlocked && (
                    <button
                      type="button"
                      onClick={() => setIsKeyModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#b83227] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#9c271d]"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Nhập API Key
                    </button>
                  )}
                  {lastQuery && (
                    <button
                      type="button"
                      onClick={() => runLookup(lastQuery, true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Thử lại
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Empty welcome state */}
            {!currentPhrase && !isLoading && !error && (
              <div className="rounded-2xl border border-dashed border-[#d9cfc1] bg-white/70 px-6 py-14 text-center">
                <Sparkles className="mx-auto h-9 w-9 text-[#b83227]/75" />
                <h2 className="mt-3 text-lg font-bold text-[#1f1d1a]">
                  Tra bất kỳ chữ Hán, cụm từ, Pinyin hay nghĩa tiếng Việt nào
                </h2>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#6f655a]">
                  Thử gõ <strong>“hộ chiếu”</strong> hoặc <strong>“电脑”</strong> để xem cụm từ
                  được ghép từ nghĩa nào của từng chữ, bấm vào từng chữ để tách bộ thủ 100% tiếng
                  Việt, tập viết và luyện phát âm ngay.
                </p>
              </div>
            )}

            {/* Result views */}
            {currentPhrase && !isLoading && (
              <div className="space-y-5">
                <PhraseOverview
                  data={currentPhrase}
                  selectedCharIndex={selectedCharIndex}
                  onSelectChar={setSelectedCharIndex}
                  isSaved={isCurrentSaved}
                  onToggleSave={() => {
                    const { savedList: updated } = toggleSavedPhrase(currentPhrase);
                    setSavedList(updated);
                  }}
                />

                {selectedCharacter && (
                  <CharacterDetail
                    character={selectedCharacter}
                    onRefreshMnemonic={handleRefreshMnemonic}
                    isRefreshing={isRefreshingMnemonic}
                  />
                )}
              </div>
            )}
          </>
        ) : (
          <ReviewTab
            savedList={savedList}
            onOpenPhrase={(item) => {
              setCurrentPhrase(item);
              setSelectedCharIndex(0);
              setActiveTab('lookup');
            }}
            onRemoveSaved={(item) => {
              const { savedList: updated } = toggleSavedPhrase(item);
              setSavedList(updated);
            }}
          />
        )}
      </main>

      <ApiKeyModal
        isOpen={isKeyModalOpen}
        onClose={() => setIsKeyModalOpen(false)}
        onSaved={() => {
          if (lastQuery) {
            runLookup(lastQuery, false);
          }
        }}
      />
    </div>
  );
}
