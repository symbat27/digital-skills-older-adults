
export type LessonDifficulty =
  'beginner' | 'intermediate' | 'advanced';

export interface Lesson {
  id: number;
  title: string;
  description: string | null;
  category: string;
  difficulty: LessonDifficulty;
}

export interface LessonCatalogueResponse {
  lessons: Lesson[];
}

export interface LessonFilters {
  category?: string;
  difficulty?: LessonDifficulty;
}

export interface LessonStep {
  id: number;
  stepNumber: number;
  title: string;
  instruction: string;
}

export interface LessonDetailData extends Lesson {
  content: string;
  steps: LessonStep[];
}

export interface LessonDetailResponse {
  lesson: LessonDetailData;
}
