export type ToneNumber = 1 | 2 | 3 | 4 | 5;

const TONE_1_CHARS = /[āēīōūǖĀĒĪŌŪǕ]/;
const TONE_2_CHARS = /[áéíóúǘÁÉÍÓÚǗ]/;
const TONE_3_CHARS = /[ǎěǐǒǔǚǍĚǏǑǓǙ]/;
const TONE_4_CHARS = /[àèìòùǜÀÈÌÒÙǛ]/;

export function detectTone(syllable: string): ToneNumber {
  if (TONE_1_CHARS.test(syllable)) return 1;
  if (TONE_2_CHARS.test(syllable)) return 2;
  if (TONE_3_CHARS.test(syllable)) return 3;
  if (TONE_4_CHARS.test(syllable)) return 4;
  return 5;
}

export function getToneColorClass(tone: ToneNumber): string {
  switch (tone) {
    case 1:
      return 'text-[#c92a2a]'; // Thanh 1: Đỏ
    case 2:
      return 'text-[#d97706]'; // Thanh 2: Cam
    case 3:
      return 'text-[#15803d]'; // Thanh 3: Xanh lá
    case 4:
      return 'text-[#1d4ed8]'; // Thanh 4: Xanh dương
    case 5:
    default:
      return 'text-[#6b7280]'; // Thanh nhẹ: Xám
  }
}

export function getToneBadgeStyle(tone: ToneNumber): string {
  switch (tone) {
    case 1:
      return 'bg-red-50 text-[#c92a2a] border-red-200';
    case 2:
      return 'bg-amber-50 text-[#d97706] border-amber-200';
    case 3:
      return 'bg-emerald-50 text-[#15803d] border-emerald-200';
    case 4:
      return 'bg-blue-50 text-[#1d4ed8] border-blue-200';
    case 5:
    default:
      return 'bg-stone-100 text-[#6b7280] border-stone-200';
  }
}

export function getToneLabel(tone: ToneNumber): string {
  switch (tone) {
    case 1:
      return 'Thanh 1 (ngang cao)';
    case 2:
      return 'Thanh 2 (lên giọng)';
    case 3:
      return 'Thanh 3 (xuống rồi lên)';
    case 4:
      return 'Thanh 4 (xuống dứt khoát)';
    case 5:
    default:
      return 'Thanh nhẹ';
  }
}

export function splitPinyinTokens(pinyin: string): Array<{ text: string; tone: ToneNumber }> {
  return pinyin
    .trim()
    .split(/(\s+|[,，.。!?！？；;：:]+)/)
    .filter(Boolean)
    .map((part) => ({
      text: part,
      tone: detectTone(part),
    }));
}
