import {
  Component,
  computed,
  inject,
  signal,
  OnInit,
  DestroyRef
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { AssessmentService } from '../../core/services/assessment.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly assessmentService = inject(AssessmentService);
  private readonly destroyRef = inject(DestroyRef);

  readonly user = this.authService.user;
  readonly result = this.assessmentService.result;

  readonly isLoading = signal(false);
  readonly loadError = signal('');

  ngOnInit(): void {
    this.loadLatestAssessment();
  }

  loadLatestAssessment(): void {
    if (!this.user() || this.result() || this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.loadError.set('');

    this.assessmentService.getLatestAssessment().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      error: () => {
        this.loadError.set(
          'Your assessment result could not be loaded. Please try again.'
        );
      }
    });
  }

  readonly skillLevel = computed(() => {
    switch (this.result()?.level) {
      case 'beginner':
        return 'Beginner';

      case 'intermediate':
        return 'Intermediate';

      case 'advanced':
        return 'Advanced';

      default:
        return 'Not assessed yet';
    }
  });

  readonly recommendations = computed(() =>
    this.result()?.recommendations ?? []
  );

  readonly recommendedLesson = computed(() =>
    this.recommendations()[0] ?? null
  );

  readonly additionalRecommendations = computed(() =>
    this.recommendations().slice(1)
  );
}