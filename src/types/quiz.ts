export type QuizQuestionType = 'clinical_diff' | 'muscle_id_2d' | 'muscle_id_3d';

export type QuizMode = 'chapter' | 'random' | 'muscle_3d' | 'muscle_2d' | 'mistakes';

export type QuizRegionName =
  | '头颈与五官'
  | '胸背与肩部'
  | '腰腹与骨盆'
  | '上肢与肘腕'
  | '下肢与足部';

export interface QuizChapter {
  id: number;
  chapter_no: number;
  region: QuizRegionName;
  title: string;
  subtitle: string;
  is_free: boolean;
  sort_order: number;
}

export interface QuizOption {
  key: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export type ReferralDiagramPreset =
  | 'upper-trapezius'
  | 'pectoralis-major'
  | 'infraspinatus'
  | 'quadratus-lumborum'
  | 'gluteus-medius'
  | 'soleus-calf';

export interface QuizQuestion {
  id: string;
  chapter_id: number;
  question_type: QuizQuestionType;
  stem: string;
  diagram_preset?: ReferralDiagramPreset;
  structure_key: string;
  point_id?: string;
  options: QuizOption[];
  correct_key: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  difficulty: 1 | 2 | 3;
}

export interface QuizSessionState {
  mode: QuizMode;
  title: string;
  questions: QuizQuestion[];
  currentIndex: number;
  answers: Record<string, 'A' | 'B' | 'C' | 'D'>;
  finished: boolean;
}

export interface QuizProgressStats {
  totalAnswered: number;
  totalCorrect: number;
  wrongQuestionIds: string[];
  completedChapterIds: number[];
}
