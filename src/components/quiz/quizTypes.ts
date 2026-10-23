export type QuizCategoryId =
  | 'conhecimentos-gerais'
  | 'esportes'
  | 'entretenimento'
  | 'ciencia'
  | 'misto';

export interface QuizCategoryInfo {
  id: QuizCategoryId;
  name: string;
  shortName: string;
  description: string;
  iconName: string;
  color: string;
  bgGradient: string;
}

export interface QuizQuestion {
  id: string;
  categoryId: QuizCategoryId;
  question: string;
  options: [string, string, string, string];
  correctIndex: number; // 0, 1, 2, or 3
  explanation: string;
  difficulty: 'facil' | 'medio' | 'dificil';
}

export interface QuizAnswerRecord {
  questionId: string;
  questionText: string;
  options: [string, string, string, string];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
  timeSpentSeconds: number;
  pointsAwarded: number;
}

export interface QuizLeaderboardEntry {
  id: string;
  playerName: string;
  playerAvatar: string;
  categoryId: QuizCategoryId;
  categoryName: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  accuracyPercentage: number;
  timeTakenSeconds: number;
  timedMode: boolean;
  createdAt: string;
}

export interface QuizGameConfig {
  categoryId: QuizCategoryId;
  questionsCount: number; // e.g. 5, 10
  timedMode: boolean; // whether 15s timer is active
  timePerQuestionSeconds: number;
}
