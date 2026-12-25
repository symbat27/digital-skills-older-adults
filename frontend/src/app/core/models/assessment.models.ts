export interface AssessmentOption {
  id: number;
  text: string;
}

export interface AssessmentQuestion {
  id: number;
  question: string;
  options: AssessmentOption[];
}

export interface AssessmentQuestionsResponse {
  questions: AssessmentQuestion[];
}

export interface AssessmentAnswer {
  questionId: number;
  optionId: number;
}

export interface AssessmentRequest {
  answers: AssessmentAnswer[];
}

export type SkillLevel =
  'beginner' | 'intermediate' | 'advanced';

export interface Recommendation {
  lessonId: number;
  title: string;
  description: string;
}

export interface AssessmentResult {
  assessmentId: number;
  score: number;
  level: SkillLevel;
  recommendations: Recommendation[];
}