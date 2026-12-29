
import {
  Component,
  DestroyRef,
  computed,
  inject,
  OnInit,
  signal
} from '@angular/core';

import { ActivatedRoute, RouterLink } from '@angular/router';
import { TitleCasePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';

import { LessonService } from '../../core/services/lesson.service';
import { LessonDetailData } from '../../core/models/lesson.models';

@Component({
  selector: 'app-lesson-detail',
  imports: [RouterLink, TitleCasePipe],
  templateUrl: './lesson-detail.html',
  styleUrl: './lesson-detail.css'
})
export class LessonDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly lessonService = inject(LessonService);
  private readonly destroyRef = inject(DestroyRef);

  private activeRequest?: Subscription;

  readonly lesson = signal<LessonDetailData | null>(null);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly authenticationRequired = signal(false);

  readonly currentStepIndex = signal(0);
  readonly completedSteps = signal(0);

  readonly steps = computed(() =>
    this.lesson()?.steps ?? []
  );

  readonly totalSteps = computed(() =>
    this.steps().length
  );

  readonly currentStep = computed(() =>
    this.steps()[this.currentStepIndex()] ?? null
  );

  readonly currentStepNumber = computed(() =>
    this.totalSteps() > 0
      ? this.currentStepIndex() + 1
      : 0
  );

  readonly progressPercent = computed(() => {
    const total = this.totalSteps();

    if (total === 0) {
      return 0;
    }

    return Math.round(
      this.completedSteps() / total * 100
    );
  });

  readonly isFirstStep = computed(() =>
    this.currentStepIndex() === 0
  );

  readonly isLastStep = computed(() =>
    this.totalSteps() > 0 &&
    this.currentStepIndex() === this.totalSteps() - 1
  );

  readonly lessonCompleted = computed(() =>
    this.totalSteps() > 0 &&
    this.completedSteps() === this.totalSteps()
  );

  ngOnInit(): void {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.loadLesson();
      });
  }

  loadLesson(): void {
    this.activeRequest?.unsubscribe();

    const rawId = this.route.snapshot.paramMap.get('id');
    const lessonId = Number(rawId);

    this.loading.set(true);
    this.error.set(null);
    this.lesson.set(null);
    this.authenticationRequired.set(false);

    this.repeatLesson();

    if (
      !rawId ||
      !/^\d+$/.test(rawId) ||
      !Number.isSafeInteger(lessonId) ||
      lessonId <= 0
    ) {
      this.loading.set(false);
      return;
    }

    this.activeRequest = this.lessonService
      .getLessonById(lessonId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.lesson.set(response.lesson);
          this.loading.set(false);
        },

        error: (err: HttpErrorResponse) => {
          this.loading.set(false);

          if (err.status === 401 || err.status === 403) {

            this.authenticationRequired.set(true);

            this.error.set(
              'Please log in to access this lesson.'
            );

          } else if (err.status === 404) {

            this.lesson.set(null);

          } else if (err.status === 400) {

            this.error.set('Invalid lesson ID.');

          } else {

            this.error.set(
              'Unable to load lesson. Please try again.'
            );

          }
        }
      });
  }

  nextStep(): void {
    if (!this.currentStep() || this.lessonCompleted()) {
      return;
    }

    const completed = this.currentStepIndex() + 1;

    this.completedSteps.set(
      Math.max(this.completedSteps(), completed)
    );

    if (!this.isLastStep()) {
      this.currentStepIndex.update(index => index + 1);
    }
  }

  previousStep(): void {
    if (this.isFirstStep() || this.lessonCompleted()) {
      return;
    }

    this.currentStepIndex.update(index => index - 1);
  }

  repeatLesson(): void {
    this.currentStepIndex.set(0);
    this.completedSteps.set(0);
  }
}
