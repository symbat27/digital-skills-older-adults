import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { AssessmentService } from '../../core/services/assessment.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard {
  private readonly authService = inject(AuthService);
  private readonly assessmentService = inject(AssessmentService);

  readonly user = this.authService.user;
  readonly result = this.assessmentService.result;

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