
import {
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal
} from '@angular/core';

import { ActivatedRoute, RouterLink } from '@angular/router';
import { TitleCasePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { LessonService } from '../../core/services/lesson.service';
import { Lesson } from '../../core/models/lesson.models';

@Component({
  selector: 'app-lesson-detail',
  imports: [RouterLink, TitleCasePipe],
  template: `
    <section class="page-container">

      <a routerLink="/lessons" class="back-link">
        &larr; Back to lessons
      </a>

      <div class="surface-card">

        @if (loading()) {

          <h1>Loading lesson...</h1>
          <p role="status">Please wait a moment.</p>

        } @else if (error(); as message) {

          <h1>Unable to open lesson</h1>
          <p role="alert">{{ message }}</p>

          @if (authenticationRequired()) {
            <a routerLink="/login">Log in</a>
          } @else {
            <button type="button" (click)="loadLesson()">
              Try again
            </button>
          }

        } @else if (lesson(); as currentLesson) {

          <p class="category">
            {{ currentLesson.category.replaceAll('-', ' ') | titlecase }}
          </p>

          <h1>{{ currentLesson.title }}</h1>

          <p class="difficulty">
            {{ currentLesson.difficulty | titlecase }}
          </p>

          <p>
            {{ currentLesson.description || 'No description available.' }}
          </p>

          <p class="notice">
            Step-by-step lesson content is not available yet.
          </p>

        } @else {

          <h1>Lesson not found</h1>

          <p>
            This lesson is currently unavailable.
          </p>

          <a routerLink="/lessons">Browse available lessons</a>

        }

      </div>

    </section>
  `,
  styles: [`
    .back-link {
      display: inline-flex;
      align-items: center;
      min-height: var(--control-height);
      margin-bottom: 24px;
      font-weight: 700;
      text-decoration: none;
    }

    .category,
    .difficulty {
      color: var(--color-primary);
      font-weight: 700;
    }

    .notice {
      margin: 24px 0 0;
      padding: 20px;
      background: var(--color-secondary);
      border-radius: var(--radius-small);
      color: var(--color-text);
    }

    button {
      min-height: var(--control-height);
      padding: 12px 24px;
      border: 0;
      border-radius: var(--radius-small);
      background: var(--color-primary);
      color: white;
      font-weight: 700;
    }
  `]
})
export class LessonDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly lessonService = inject(LessonService);
  private readonly destroyRef = inject(DestroyRef);

  readonly lesson = signal<Lesson | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly authenticationRequired = signal(false);

  ngOnInit(): void {
    this.loadLesson();
  }

  loadLesson(): void {
    const lessonId = Number(
      this.route.snapshot.paramMap.get('id')
    );

    this.loading.set(true);
    this.error.set(null);
    this.lesson.set(null);
    this.authenticationRequired.set(false);

    if (!Number.isInteger(lessonId) || lessonId <= 0) {
      this.loading.set(false);
      return;
    }

    this.lessonService.getLessons()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          const selectedLesson = response.lessons.find(
            item => item.id === lessonId
          );

          this.lesson.set(selectedLesson ?? null);
          this.loading.set(false);
        },

        error: (err: HttpErrorResponse) => {
          this.loading.set(false);

          if (err.status === 401 || err.status === 403) {
            this.authenticationRequired.set(true);
            this.error.set('Please log in to access this lesson.');
          } else {
            this.error.set('Unable to load lesson. Please try again.');
          }
        }
      });
  }
}
