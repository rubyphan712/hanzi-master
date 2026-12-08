export type RadicalRole = 'Biểu nghĩa' | 'Biểu âm' | 'Hội ý' | 'Thành phần';

export interface RadicalComponent {
  symbol: string;
  nameVi: string;
  meaningVi: string;
  role: RadicalRole;
}

export interface CharacterAnalysis {
  char: string;
  pinyin: string;
  tone: 1 | 2 | 3 | 4 | 5;
  hanViet: string;
  meaningVi: string;
  mainRadical: {
    symbol: string;
    nameVi: string;
    meaningVi: string;
  };
  components: RadicalComponent[];
  mnemonicStoryVi: string;
}

export interface CompoundContribution {
  char: string;
  hanViet: string;
  usedMeaningVi: string;
}

export interface ExampleSentence {
  hanzi: string;
  pinyin: string;
  meaningVi: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface PhraseAnalysis {
  id: string;
  query: string;
  hanzi: string;
  pinyin: string;
  hanViet: string;
  meaningVi: string;
  compoundLogic?: {
    summaryVi: string;
    contributions: CompoundContribution[];
  };
  characters: CharacterAnalysis[];
  examples: ExampleSentence[];
  sources: GroundingSource[];
  createdAt: number;
}
