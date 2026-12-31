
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
