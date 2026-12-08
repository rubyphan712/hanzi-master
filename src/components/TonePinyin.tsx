import { getToneColorClass, splitPinyinTokens } from '../utils/toneColors';

interface TonePinyinProps {
  pinyin: string;
  className?: string;
}

export function TonePinyin({ pinyin, className = '' }: TonePinyinProps) {
  const tokens = splitPinyinTokens(pinyin);
  return (
    <span className={className}>
      {tokens.map((tok, i) => (
        <span key={i} className={tok.text.trim() ? getToneColorClass(tok.tone) : ''}>
          {tok.text}
        </span>
      ))}
    </span>
  );
}
