# Hán Tự Chiết Tự & Phát Âm (Google AI Studio Ready)

Ứng dụng web học chữ Hán bằng **React + TypeScript + Tailwind CSS + `@google/genai`**, thiết kế chuẩn để chạy ngay trên **Google AI Studio Build**, deploy lên **Cloud Run / Vercel**, hoặc chạy cục bộ.

## Tính năng chính
- **Tra cứu động qua Gemini + Google Search Grounding**: nhập chữ Hán đơn, cả cụm từ/thành ngữ, Pinyin hoặc nghĩa tiếng Việt.
- **Logic ghép nghĩa cụm từ (Chiết tự cụm từ)**: giải thích rõ từng chữ thành phần (kèm âm Hán-Việt) đóng góp nghĩa nào để tạo nên nghĩa cụm từ (ví dụ: `护照` = `护` bảo vệ + `照` giấy phép/chứng nhận).
- **Bấm vào từng chữ trong cụm từ**: xem ngay bộ thủ & thành phần cấu tạo **100% tiếng Việt** (Biểu nghĩa / Biểu âm / Hội ý), câu chuyện ghi nhớ tìm trên Internet, nút **"Tìm cách nhớ khác"** và khung tập viết ô điền (**田字格**).
- **Luyện phát âm tiếng Trung (`zh-CN`)**: nghe tốc độ chuẩn (1.0x) / chậm (0.6x) và thu âm chấm điểm từng chữ qua Web Speech API.
- **Sổ từ cá nhân & Ôn tập**: lưu từ vào `localStorage`, tự sinh Flashcard lật thẻ và Mini Quiz nghe chọn chữ.

## Chạy cục bộ (Local)
```bash
npm install
copy .env.example .env.local
# Mở .env.local và dán GEMINI_API_KEY của bạn (lấy tại https://aistudio.google.com/apikey)
npm run dev
```
Sau đó mở `http://localhost:3000` (hoặc bạn có thể bấm nút **API Key** ngay trên giao diện app để nhập key).

## Đưa lên Google AI Studio / Deploy
1. **Import vào Google AI Studio**: Đẩy thư mục project này lên GitHub (hoặc nén ZIP), sau đó mở [Google AI Studio Build](https://aistudio.google.com/apps) → chọn **Import from GitHub** (hoặc tải dự án lên). File `metadata.json` đã cấu hình sẵn quyền `microphone` và `vite.config.ts` tự nhận `GEMINI_API_KEY` của AI Studio.
2. **Deploy từ AI Studio**: Bấm nút **Deploy to Cloud Run** ở góc phải trên của Google AI Studio để xuất bản thành web app có link công khai.
