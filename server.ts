import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

type ToneNumber = 1 | 2 | 3 | 4 | 5;
type RadicalRole = 'Biểu nghĩa' | 'Biểu âm' | 'Hội ý' | 'Thành phần';

interface GroundingSource {
  title: string;
  uri: string;
}

const TONE_1_CHARS = /[āēīōūǖĀĒĪŌŪǕ]/;
const TONE_2_CHARS = /[áéíóúǘÁÉÍÓÚǗ]/;
const TONE_3_CHARS = /[ǎěǐǒǔǚǍĚǏǑǓǙ]/;
const TONE_4_CHARS = /[àèìòùǜÀÈÌÒÙǛ]/;

function detectTone(syllable: string): ToneNumber {
  if (TONE_1_CHARS.test(syllable)) return 1;
  if (TONE_2_CHARS.test(syllable)) return 2;
  if (TONE_3_CHARS.test(syllable)) return 3;
  if (TONE_4_CHARS.test(syllable)) return 4;
  return 5;
}

let aiClient: GoogleGenAI | null = null;
let aiClientKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return null;
  }
  if (!aiClient || aiClientKey !== apiKey) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    aiClientKey = apiKey;
  }
  return aiClient;
}

function extractJsonBlock(rawText: string): string {
  const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = rawText.indexOf('{');
  const lastBrace = rawText.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return rawText.slice(firstBrace, lastBrace + 1).trim();
  }
  return rawText.trim();
}

function buildLookupPrompt(query: string, askNewStoryForChar?: string): string {
  const extraStoryInstruction = askNewStoryForChar
    ? `\n- ĐẶC BIỆT: Với chữ "${askNewStoryForChar}", hãy tìm trên Internet một câu chuyện ghi nhớ / mẹo chiết tự MỚI, sáng tạo và khác với cách giải thích thông thường nhất.`
    : '';

  return `Bạn là chuyên gia ngôn ngữ học Hán tự dành cho người Việt.
Người dùng vừa tìm kiếm: "${query}" (có thể là 1 chữ Hán, cụm từ/thành ngữ tiếng Trung, Pinyin có dấu hoặc không dấu, hoặc nghĩa tiếng Việt).

NHIỆM VỤ:
1. Dùng Google Search để tra cứu chính xác trên Internet về từ/cụm từ tiếng Trung tương ứng, nguồn gốc ghép từ (chiết tự cụm từ), bộ thủ chuẩn và các câu chuyện ghi nhớ (mnemonic) phổ biến, dễ nhớ cho từng chữ Hán.
2. Nếu là cụm từ (từ 2 chữ Hán trở lên), BẮT BUỘC phân tích rõ "logic ghép nghĩa của cụm từ": lấy nghĩa cụ thể nào của từng chữ thành phần (kèm âm Hán-Việt) để ghép thành nghĩa của cả cụm từ.
   - Ví dụ mẫu: Với "护照" (hùzhào - Hộ chiếu): lấy nghĩa "bảo vệ, che chở" của "护" (hộ) + nghĩa "giấy phép, văn bằng chứng nhận" của "照" (chiếu) → ghép thành "giấy chứng nhận bảo vệ công dân khi ra nước ngoài".
3. Với TỪNG CHỮ HÁN trong kết quả, tách rõ bộ thủ chính và các thành phần cấu tạo (ghi rõ vai trò: "Biểu nghĩa", "Biểu âm", "Hội ý", hoặc "Thành phần") cùng 1 câu chuyện ghi nhớ ngắn gọn, sinh động, dễ hình dung.${extraStoryInstruction}

QUY TẮC BẮT BUỘC:
- 100% nội dung giải thích (nghĩa cụm từ, logic ghép nghĩa, tên bộ thủ, nghĩa bộ thủ/thành phần, câu chuyện ghi nhớ, dịch ví dụ) PHẢI viết bằng TIẾNG VIỆT tự nhiên.
- TUYỆT ĐỐI KHÔNG để sót bất kỳ từ tiếng Anh nào ở phần tên bộ thủ hay nghĩa bộ thủ (ví dụ phải ghi "nước", "tay", "mặt trời", "lời nói", KHÔNG được ghi "water", "hand", "sun", "speech").
- Chỉ trả về DUY NHẤT một khối JSON hợp lệ bọc trong \`\`\`json ... \`\`\` theo đúng cấu trúc sau:

\`\`\`json
{
  "hanzi": "护照",
  "pinyin": "hù zhào",
  "hanViet": "Hộ chiếu",
  "meaningVi": "Hộ chiếu (giấy thông hành khi xuất nhập cảnh)",
  "compoundLogic": {
    "summaryVi": "Ghép từ nghĩa 'bảo vệ, che chở' của chữ 护 (hộ) và nghĩa 'giấy phép, chứng nhận' của chữ 照 (chiếu), tạo thành giấy chứng nhận bảo hộ công dân khi đi ra nước ngoài.",
    "contributions": [
      {
        "char": "护",
        "hanViet": "Hộ",
        "usedMeaningVi": "bảo vệ, che chở, bảo hộ"
      },
      {
        "char": "照",
        "hanViet": "Chiếu",
        "usedMeaningVi": "giấy phép, chứng nhận, văn bằng"
      }
    ]
  },
  "characters": [
    {
      "char": "护",
      "pinyin": "hù",
      "tone": 4,
      "hanViet": "Hộ",
      "meaningVi": "bảo vệ, che chở, chăm sóc",
      "mainRadical": {
        "symbol": "扌",
        "nameVi": "Bộ Thủ (tay gẩy)",
        "meaningVi": "bàn tay, hành động dùng tay"
      },
      "components": [
        {
          "symbol": "扌",
          "nameVi": "Bộ Thủ",
          "meaningVi": "bàn tay, hành động dùng tay",
          "role": "Biểu nghĩa"
        },
        {
          "symbol": "户",
          "nameVi": "Bộ Hộ",
          "meaningVi": "cánh cửa, hộ gia đình",
          "role": "Biểu âm"
        }
      ],
      "mnemonicStoryVi": "Dùng bàn tay (扌) giữ chặt cánh cửa nhà (户) để bảo vệ, che chở cho gia đình bên trong."
    }
  ],
  "examples": [
    {
      "hanzi": "请出示您的护照。",
      "pinyin": "Qǐng chūshì nín de hùzhào.",
      "meaningVi": "Xin vui lòng xuất trình hộ chiếu của quý khách."
    }
  ]
}
\`\`\`

Lưu ý:
- Nếu chỉ có 1 chữ Hán đơn lẻ, có thể đặt "compoundLogic": null.
- Mảng "characters" phải chứa ĐẦY ĐỦ từng chữ Hán xuất hiện trong "hanzi" (theo đúng thứ tự, bỏ qua dấu câu nếu có).
- Trường "pinyin" của cả cụm từ nên tách bằng dấu cách giữa các âm tiết để dễ tô màu thanh điệu.`;
}

function sanitizeHttpUrl(rawUri?: string): { uri: string; hostname: string } | null {
  if (!rawUri) return null;
  try {
    const parsed = new URL(rawUri);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return { uri: parsed.toString(), hostname: parsed.hostname };
  } catch {
    return null;
  }
}

function extractGroundingSources(response: unknown): GroundingSource[] {
  const sources: GroundingSource[] = [];
  const seen = new Set<string>();

  const candidates = (
    response as {
      candidates?: Array<{
        groundingMetadata?: {
          groundingChunks?: Array<{
            web?: { uri?: string; title?: string };
          }>;
        };
      }>;
    }
  )?.candidates;

  const chunks = candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  for (const chunk of chunks) {
    const web = chunk?.web;
    const safeUrl = sanitizeHttpUrl(web?.uri);
    if (!safeUrl || seen.has(safeUrl.uri)) continue;
    seen.add(safeUrl.uri);
    sources.push({
      uri: safeUrl.uri,
      title: (web?.title || '').trim() || safeUrl.hostname,
    });
    if (sources.length >= 4) break;
  }

  return sources;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorStatus(err: unknown): number | undefined {
  if (typeof err === 'object' && err !== null) {
    const record = err as Record<string, unknown>;
    if (typeof record.status === 'number') return record.status;
    if (typeof record.code === 'number') return record.code;
  }
  return undefined;
}

function isQuotaError(err: unknown): boolean {
  const status = getErrorStatus(err);
  const msg = err instanceof Error ? err.message : String(err);
  return status === 429 || /RESOURCE_EXHAUSTED|429|quota/i.test(msg);
}

async function generateWithRetry(
  ai: GoogleGenAI,
  model: string,
  prompt: string,
  enableSearch = true
) {
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await ai.models.generateContent({
        model,
        contents: prompt,
        ...(enableSearch ? { config: { tools: [{ googleSearch: {} }] } } : {}),
      });
    } catch (err) {
      lastError = err;
      const status = getErrorStatus(err);
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        (status !== undefined && status >= 500) ||
        /503|502|500|timeout|network|ECONNRESET|ETIMEDOUT|UNAVAILABLE/i.test(msg);

      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await sleep(600 * attempt);
    }
  }

  throw lastError;
}

async function generateWithSearchFallback(ai: GoogleGenAI, model: string, prompt: string) {
  try {
    return await generateWithRetry(ai, model, prompt, true);
  } catch (err) {
    if (isQuotaError(err)) {
      console.warn(
        `Gemini 429 quota error on ${model} with Google Search enabled; retrying without googleSearch tool.`
      );
      return await generateWithRetry(ai, model, prompt, false);
    }
    throw err;
  }
}

function normalizePhraseAnalysis(
  query: string,
  parsed: Record<string, unknown>,
  sources: GroundingSource[]
) {
  const rawChars = Array.isArray(parsed.characters) ? parsed.characters : [];
  const characters = rawChars.map((entry: unknown) => {
    const item = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    const pinyin = String(item.pinyin || '');
    const rawTone = Number(item.tone);
    const tone = (
      [1, 2, 3, 4, 5].includes(rawTone) ? rawTone : detectTone(pinyin)
    ) as ToneNumber;
    const mainRadicalObj = (
      item.mainRadical && typeof item.mainRadical === 'object' ? item.mainRadical : {}
    ) as Record<string, unknown>;
    const rawComponents = Array.isArray(item.components) ? item.components : [];

    return {
      char: String(item.char || ''),
      pinyin,
      tone,
      hanViet: String(item.hanViet || ''),
      meaningVi: String(item.meaningVi || ''),
      mainRadical: {
        symbol: String(mainRadicalObj.symbol || ''),
        nameVi: String(mainRadicalObj.nameVi || ''),
        meaningVi: String(mainRadicalObj.meaningVi || ''),
      },
      components: rawComponents.map((compEntry: unknown) => {
        const c = (compEntry && typeof compEntry === 'object' ? compEntry : {}) as Record<
          string,
          unknown
        >;
        const roleStr = String(c.role || '');
        const role: RadicalRole = (
          ['Biểu nghĩa', 'Biểu âm', 'Hội ý', 'Thành phần'].includes(roleStr)
            ? roleStr
            : 'Thành phần'
        ) as RadicalRole;

        return {
          symbol: String(c.symbol || ''),
          nameVi: String(c.nameVi || ''),
          meaningVi: String(c.meaningVi || ''),
          role,
        };
      }),
      mnemonicStoryVi: String(item.mnemonicStoryVi || ''),
    };
  });

  const rawCompound =
    parsed.compoundLogic && typeof parsed.compoundLogic === 'object'
      ? (parsed.compoundLogic as {
          summaryVi?: unknown;
          contributions?: unknown[];
        })
      : null;

  const compoundLogic =
    rawCompound && rawCompound.summaryVi && characters.length >= 2
      ? {
          summaryVi: String(rawCompound.summaryVi),
          contributions: Array.isArray(rawCompound.contributions)
            ? rawCompound.contributions.map((contribEntry: unknown) => {
                const c = (
                  contribEntry && typeof contribEntry === 'object' ? contribEntry : {}
                ) as Record<string, unknown>;
                return {
                  char: String(c.char || ''),
                  hanViet: String(c.hanViet || ''),
                  usedMeaningVi: String(c.usedMeaningVi || ''),
                };
              })
            : [],
        }
      : undefined;

  const rawExamples = Array.isArray(parsed.examples) ? parsed.examples : [];
  const examples = rawExamples.map((exEntry: unknown) => {
    const ex = (exEntry && typeof exEntry === 'object' ? exEntry : {}) as Record<string, unknown>;
    return {
      hanzi: String(ex.hanzi || ''),
      pinyin: String(ex.pinyin || ''),
      meaningVi: String(ex.meaningVi || ''),
    };
  });

  const hanzi = String(parsed.hanzi || query);

  return {
    id: `${hanzi}-${Date.now()}`,
    query,
    hanzi,
    pinyin: String(parsed.pinyin || ''),
    hanViet: String(parsed.hanViet || ''),
    meaningVi: String(parsed.meaningVi || ''),
    compoundLogic,
    characters,
    examples,
    sources,
    createdAt: Date.now(),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.post('/api/analyze', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Yêu cầu không hợp lệ.' });
      return;
    }

    const rawQuery = typeof body.query === 'string' ? body.query.trim() : '';
    if (!rawQuery || rawQuery.length > 200) {
      res.status(400).json({
        error: 'Vui lòng nhập chữ Hán, cụm từ, Pinyin hoặc nghĩa tiếng Việt hợp lệ (tối đa 200 ký tự).',
      });
      return;
    }

    const rawAskNewStory =
      typeof body.askNewStoryForChar === 'string' ? body.askNewStoryForChar.trim() : undefined;
    if (rawAskNewStory && rawAskNewStory.length > 10) {
      res.status(400).json({ error: 'Ký tự yêu cầu làm mới câu chuyện nhớ không hợp lệ.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Máy chủ chưa được cấu hình GEMINI_API_KEY. Hãy kiểm tra khóa API trong phần Settings > Secrets.',
      });
      return;
    }

    const prompt = buildLookupPrompt(rawQuery, rawAskNewStory);

    try {
      let response;
      try {
        response = await generateWithSearchFallback(ai, PRIMARY_MODEL, prompt);
      } catch (err) {
        const status = getErrorStatus(err);
        const msg = err instanceof Error ? err.message : String(err);
        if (status === 404 || /NOT_FOUND|not found|unsupported/i.test(msg)) {
          response = await generateWithSearchFallback(ai, FALLBACK_MODEL, prompt);
        } else {
          throw err;
        }
      }

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini không trả về dữ liệu. Vui lòng thử lại.' });
        return;
      }

      const jsonString = extractJsonBlock(rawText);
      let parsed: Record<string, unknown>;
      try {
        const decoded = JSON.parse(jsonString);
        if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
          throw new Error('Invalid JSON structure');
        }
        parsed = decoded as Record<string, unknown>;
      } catch {
        res.status(502).json({
          error: 'Không thể đọc định dạng phản hồi từ Gemini. Vui lòng bấm Thử lại.',
        });
        return;
      }

      const sources = extractGroundingSources(response);
      const analysis = normalizePhraseAnalysis(rawQuery, parsed, sources);
      res.json(analysis);
    } catch (err) {
      const status = getErrorStatus(err);
      const msg = err instanceof Error ? err.message : String(err);

      if (status === 429 || /RESOURCE_EXHAUSTED|429|quota/i.test(msg)) {
        res.status(429).json({
          error:
            'Đã vượt giới hạn lượt gọi API hiện tại. Vui lòng đợi một lát rồi thử lại hoặc kiểm tra gói API trong Settings > Secrets.',
        });
        return;
      }

      if (
        status === 403 ||
        status === 401 ||
        /PERMISSION_DENIED|API_KEY_INVALID|API key not valid/i.test(msg)
      ) {
        res.status(502).json({
          error:
            'Khóa Gemini API trên máy chủ không hợp lệ hoặc không có quyền truy cập. Hãy kiểm tra lại trong Settings > Secrets.',
        });
        return;
      }

      console.error('Gemini analyze error:', msg);
      res.status(500).json({
        error: 'Có lỗi xảy ra khi tra cứu với Gemini. Vui lòng thử lại.',
      });
    }
  });

  // Return JSON 404 for unknown API routes
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint không tồn tại.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
