import { GoogleGenAI } from '@google/genai';
import type { GroundingSource, PhraseAnalysis } from '../types';
import { detectTone } from '../utils/toneColors';
import { getStoredUserApiKey } from '../utils/storage';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

export function resolveApiKey(): string {
  // Always prioritize a user-provided key so users can bypass AI Studio's restricted preview proxy.
  const userKey = getStoredUserApiKey();
  if (userKey) {
    return userKey;
  }
  const envKey = process.env.API_KEY || process.env.GEMINI_API_KEY || '';
  if (envKey && envKey !== 'your_gemini_api_key_here') {
    return envKey;
  }
  return '';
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

async function runGeminiRequest(apiKey: string, model: string, prompt: string) {
  const payload = {
    model,
    input: prompt,
    tools: [{ type: 'google_search' as const }],
    generation_config: {
      temperature: 0.4,
    },
    store: false,
  };

  // Try default v1 Interactions API first, then v1beta as fallback.
  const aiV1 = new GoogleGenAI({ apiKey });
  try {
    return await aiV1.interactions.create(payload);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/404|unsupported.*path/i.test(msg)) {
      const aiBeta = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
      try {
        return await aiBeta.interactions.create(payload);
      } catch (betaErr) {
        const betaMsg = betaErr instanceof Error ? betaErr.message : String(betaErr);
        if (/404|unsupported.*path|PROXY_GENERATION_DISABLED/i.test(betaMsg)) {
          throw new Error('PROXY_BLOCKED');
        }
        throw betaErr;
      }
    }
    if (/PROXY_GENERATION_DISABLED/i.test(msg)) {
      throw new Error('PROXY_BLOCKED');
    }
    throw err;
  }
}

function extractGroundingSources(interaction: unknown): GroundingSource[] {
  const sources: GroundingSource[] = [];
  const seen = new Set<string>();

  const addSource = (uri?: string, title?: string) => {
    if (!uri || seen.has(uri)) return;
    seen.add(uri);
    let fallbackTitle = uri;
    try {
      fallbackTitle = new URL(uri).hostname;
    } catch {
      // Keep raw URI if not parseable
    }
    sources.push({ uri, title: title || fallbackTitle });
  };

  const steps = (interaction as { steps?: Array<Record<string, unknown>> })?.steps || [];
  for (const step of steps) {
    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content as Array<Record<string, unknown>>) {
        if (Array.isArray(block.annotations)) {
          for (const ann of block.annotations as Array<Record<string, unknown>>) {
            const url = (ann.url || ann.uri) as string | undefined;
            const title = ann.title as string | undefined;
            if (url) addSource(url, title);
          }
        }
      }
    } else if (step.type === 'google_search_result' && Array.isArray(step.result)) {
      for (const item of step.result as Array<Record<string, unknown>>) {
        const url = (item.url || item.uri) as string | undefined;
        const title = item.title as string | undefined;
        if (url) addSource(url, title);
      }
    }
  }

  return sources.slice(0, 4);
}

export async function analyzeChineseQuery(
  query: string,
  options?: { askNewStoryForChar?: string }
): Promise<PhraseAnalysis> {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }

  const prompt = buildLookupPrompt(query, options?.askNewStoryForChar);

  let interaction;
  try {
    interaction = await runGeminiRequest(apiKey, PRIMARY_MODEL, prompt);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // Fallback to fast model if primary model is unavailable on the user's tier
    if (/not found|404|unsupported|permission/i.test(msg)) {
      interaction = await runGeminiRequest(apiKey, FALLBACK_MODEL, prompt);
    } else {
      throw err;
    }
  }

  const rawText = interaction.output_text || '';
  if (!rawText.trim()) {
    throw new Error('Gemini không trả về dữ liệu. Vui lòng thử lại.');
  }

  const jsonString = extractJsonBlock(rawText);
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonString) as Record<string, unknown>;
  } catch {
    throw new Error('Không thể đọc định dạng phản hồi từ Gemini. Vui lòng bấm Thử lại.');
  }

  const sources = extractGroundingSources(interaction);

  const rawChars = Array.isArray(parsed.characters) ? parsed.characters : [];
  const characters = rawChars.map((item: Record<string, unknown>) => {
    const pinyin = String(item.pinyin || '');
    const rawTone = Number(item.tone);
    const tone = (
      [1, 2, 3, 4, 5].includes(rawTone) ? rawTone : detectTone(pinyin)
    ) as 1 | 2 | 3 | 4 | 5;
    const mainRadicalObj = (item.mainRadical || {}) as Record<string, unknown>;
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
      components: rawComponents.map((c: Record<string, unknown>) => ({
        symbol: String(c.symbol || ''),
        nameVi: String(c.nameVi || ''),
        meaningVi: String(c.meaningVi || ''),
        role: (['Biểu nghĩa', 'Biểu âm', 'Hội ý', 'Thành phần'].includes(String(c.role))
          ? String(c.role)
          : 'Thành phần') as 'Biểu nghĩa' | 'Biểu âm' | 'Hội ý' | 'Thành phần',
      })),
      mnemonicStoryVi: String(item.mnemonicStoryVi || ''),
    };
  });

  const rawCompound = parsed.compoundLogic as
    | { summaryVi?: string; contributions?: Array<Record<string, unknown>> }
    | null
    | undefined;

  const compoundLogic =
    rawCompound && rawCompound.summaryVi && characters.length >= 2
      ? {
          summaryVi: String(rawCompound.summaryVi),
          contributions: Array.isArray(rawCompound.contributions)
            ? rawCompound.contributions.map((c) => ({
                char: String(c.char || ''),
                hanViet: String(c.hanViet || ''),
                usedMeaningVi: String(c.usedMeaningVi || ''),
              }))
            : [],
        }
      : undefined;

  const rawExamples = Array.isArray(parsed.examples) ? parsed.examples : [];
  const examples = rawExamples.map((ex: Record<string, unknown>) => ({
    hanzi: String(ex.hanzi || ''),
    pinyin: String(ex.pinyin || ''),
    meaningVi: String(ex.meaningVi || ''),
  }));

  const hanzi = String(parsed.hanzi || query.trim());

  return {
    id: `${hanzi}-${Date.now()}`,
    query: query.trim(),
    hanzi,
    pinyin: String(parsed.pinyin || ''),
    hanViet: String(parsed.hanViet || ''),
    meaningVi: String(parsed.meaningVi || ''),
    compoundLogic,
    characters,
    examples,
    sources: sources.slice(0, 4),
    createdAt: Date.now(),
  };
}
