import {
  Component,
  OnInit,
  inject,
  signal,
  computed,
  DestroyRef
} from '@angular/core';

import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { Button } from '../../shared/components/button/button';
import { AssessmentService } from '../../core/services/assessment.service';

import {
  AssessmentQuestion,
  AssessmentAnswer
} from '../../core/models/assessment.models';

@Component({
  selector: 'app-assessment',
  imports: [Button, RouterLink],
  templateUrl: './assessment.html',
  styleUrl: './assessment.css'
})
export class Assessment implements OnInit {
  private readonly assessmentService = inject(AssessmentService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  questions = signal<AssessmentQuestion[]>([]);
  currentIndex = signal(0);
  answers = signal<Record<number, number>>({});

  isLoading = signal(false);
  isSubmitting = signal(false);

  loadError = signal('');
  answerError = signal('');
  submitError = signal('');

  readonly currentQuestion = computed(() =>
    this.questions()[this.currentIndex()] ?? null
  );

  readonly selectedOptionId = computed(() => {
    const question = this.currentQuestion();

    return question
      ? this.answers()[question.id] ?? null
      : null;
  });

  readonly progress = computed(() => {
    const total = this.questions().length;

    return total > 0
      ? Math.round((this.currentIndex() + 1) / total * 100)
      : 0;
  });

  readonly isLastQuestion = computed(() =>
    this.currentIndex() === this.questions().length - 1
  );

  ngOnInit(): void {
    this.loadQuestions();
  }

  loadQuestions(): void {
    this.isLoading.set(true);
    this.loadError.set('');
    this.answerError.set('');
    this.submitError.set('');

    this.assessmentService.getQuestions().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: response => {
        this.questions.set(response.questions);
        this.currentIndex.set(0);
        this.answers.set({});
      },

      error: (error: HttpErrorResponse) => {
        this.loadError.set(
          error.status === 401
            ? 'Please sign in to start your assessment.'
            : 'Unable to load questions. Please try again.'
        );
      }
    });
  }

  selectOption(optionId: number): void {
    const question = this.currentQuestion();

    if (
      !question ||
      this.isSubmitting() ||
      !question.options.some(option => option.id === optionId)
    ) {
      return;
    }

    this.answers.update(previous => ({
      ...previous,
      [question.id]: optionId
    }));

    this.answerError.set('');
    this.submitError.set('');
  }

  previousQuestion(): void {
    if (this.currentIndex() > 0 && !this.isSubmitting()) {
      this.currentIndex.update(index => index - 1);
      this.answerError.set('');
      this.submitError.set('');
    }
  }

  nextQuestion(): void {
    if (this.isSubmitting() || !this.currentQuestion()) {
      return;
    }

    if (this.selectedOptionId() === null) {
      this.answerError.set(
        'Please select an answer before continuing.'
      );
      return;
    }

    this.answerError.set('');

    if (this.isLastQuestion()) {
      this.submitAssessment();
    } else {
      this.currentIndex.update(index => index + 1);
    }
  }

  submitAssessment(): void {
    if (this.isSubmitting() || this.questions().length === 0) {
      return;
    }

    const selectedAnswers: AssessmentAnswer[] = [];

    for (const question of this.questions()) {
      const optionId = this.answers()[question.id];

      if (
        optionId === undefined ||
        !question.options.some(option => option.id === optionId)
      ) {
        this.answerError.set('Please answer all questions.');
        return;
      }

      selectedAnswers.push({
        questionId: question.id,
        optionId
      });
    }

    this.isSubmitting.set(true);
    this.submitError.set('');

    this.assessmentService.submitAssessment({
      answers: selectedAnswers
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isSubmitting.set(false))
    ).subscribe({
      next: () => {
        void this.router.navigate(['/dashboard']);
      },

      error: (error: HttpErrorResponse) => {
        if (error.status === 400) {
          this.submitError.set(
            'Please check that all questions are answered.'
          );
        } else if (error.status === 401) {
          this.submitError.set(
            'Please sign in again before submitting.'
          );
        } else {
          this.submitError.set(
            'Unable to save your assessment. Please try again.'
          );
        }
      }
    });
  }
}