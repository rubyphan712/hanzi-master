import { useState, type FormEvent } from 'react';
import { KeyRound, X } from 'lucide-react';
import { getStoredUserApiKey, setStoredUserApiKey } from '../utils/storage';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function ApiKeyModal({ isOpen, onClose, onSaved }: ApiKeyModalProps) {
  const [key, setKey] = useState(getStoredUserApiKey());

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setStoredUserApiKey(key);
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-[#e6dfd5] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#b83227]" />
            <h3 className="text-base font-bold text-[#1f1d1a]">Cấu hình Gemini API Key</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#8c8175] hover:bg-[#f4efe7] hover:text-[#1f1d1a]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-[#5c5349]">
          Khi chạy trên <strong>Google AI Studio</strong>, API key được tự động cung cấp. Nếu bạn
          đang chạy cục bộ mà chưa có file <code>.env.local</code>, hãy dán Gemini API Key (lấy miễn
          phí tại{' '}
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[#b83227] underline"
          >
            aistudio.google.com/apikey
          </a>
          ). Key chỉ lưu trên trình duyệt của bạn.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="AIza..."
            className="w-full rounded-xl border border-[#ddd4c7] bg-[#faf8f4] px-3.5 py-2.5 text-sm focus:border-[#b83227] focus:bg-white focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#e6dfd5] px-4 py-2 text-xs font-semibold text-[#5c5349] hover:bg-[#faf8f4]"
            >
              Đóng
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#b83227] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9c271d]"
            >
              Lưu API Key
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
