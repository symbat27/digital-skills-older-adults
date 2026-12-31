import {
  Component,
  inject,
  signal,
  OnInit,
  DestroyRef
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';

import { LessonService } from '../../core/services/lesson.service';

import {
  Lesson,
  LessonDifficulty,
  LessonFilters
} from '../../core/models/lesson.models';

@Component({
  selector: 'app-lessons',
  imports: [RouterLink],
  templateUrl: './lessons.html',
  styleUrl: './lessons.css'
})
export class Lessons implements OnInit {
  private readonly lessonService = inject(LessonService);
  private readonly destroyRef = inject(DestroyRef);

  private activeRequest?: Subscription;

  readonly lessons = signal<Lesson[]>([]);
  readonly categories = signal<string[]>([]);

  readonly difficulties: LessonDifficulty[] = [
    'beginner',
    'intermediate',
    'advanced'
  ];

  readonly selectedCategory = signal('');
  readonly selectedDifficulty =
    signal<LessonDifficulty | ''>('');

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly authenticationRequired = signal(false);

  ngOnInit(): void {
    this.loadLessons();
  }

  loadLessons(): void {
    this.activeRequest?.unsubscribe();

    this.loading.set(true);
    this.error.set(null);
    this.authenticationRequired.set(false);
    this.lessons.set([]);

    const filters: LessonFilters = {};

    const category = this.selectedCategory();
    const difficulty = this.selectedDifficulty();

    if (category) {
      filters.category = category;
    }

    if (difficulty) {
      filters.difficulty = difficulty;
    }

    this.activeRequest = this.lessonService
      .getLessons(filters)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.lessons.set(response.lessons);

          if (!category && !difficulty) {
            const uniqueCategories = [
              ...new Set(
                response.lessons.map(lesson => lesson.category)
              )
            ];

            this.categories.set(uniqueCategories.sort());
          }

          this.loading.set(false);
        },

        error: (err: HttpErrorResponse) => {
          this.loading.set(false);

          if (err.status === 401 || err.status === 403) {
            this.authenticationRequired.set(true);

            this.error.set(
              'Please log in to access the learning catalogue.'
            );

          } else if (err.status === 400) {
            this.error.set(
              'The selected filters are invalid. Please reset them.'
            );

          } else {
            this.error.set(
              'Unable to load lessons. Please try again.'
            );
          }
        }
      });
  }

  selectCategory(category: string): void {
    this.selectedCategory.set(category);
    this.loadLessons();
  }

  selectDifficulty(difficulty: string): void {
    if (
      difficulty !== '' &&
      !this.difficulties.includes(
        difficulty as LessonDifficulty
      )
    ) {
      return;
    }

    this.selectedDifficulty.set(
      difficulty as LessonDifficulty | ''
    );

    this.loadLessons();
  }

  resetFilters(): void {
    this.selectedCategory.set('');
    this.selectedDifficulty.set('');
    this.loadLessons();
  }

  formatCategory(category: string): string {
    return category
      .split('-')
      .map(word =>
        word.charAt(0).toUpperCase() + word.slice(1)
      )
      .join(' ');
  }

  formatDifficulty(difficulty: LessonDifficulty): string {
    return difficulty.charAt(0).toUpperCase() +
      difficulty.slice(1);
  }
  categoryImage(category: string): string | null {
  switch (category) {
    case 'smartphone-basics':
      return 'images/smartphone.png';

    case 'internet-essentials':
      return 'images/internet.png';

    case 'online-services':
      return 'images/online-services.png';

    case 'digital-communication':
      return 'images/communication.png';

    case 'digital-safety':
      return 'images/digital-safety.png';

    case 'advanced-digital-skills':
      return 'images/advanced-skills.png';

    default:
      return null;
  }
}
}
