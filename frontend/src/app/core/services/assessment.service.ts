import {
  Injectable,
  inject,
  signal,
  computed
} from '@angular/core';

import {
  HttpClient,
  HttpErrorResponse
} from '@angular/common/http';

import { Observable, throwError, tap } from 'rxjs';

import { API_BASE_URL } from '../config/api.config';
import { AuthService } from './auth.service';

import {
  AssessmentQuestionsResponse,
  AssessmentRequest,
  AssessmentResult
} from '../models/assessment.models';

@Injectable({
  providedIn: 'root'
})
export class AssessmentService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly resultState = signal<{
    token: string;
    result: AssessmentResult;
  } | null>(null);

  readonly result = computed(() => {
    const state = this.resultState();

    return state &&
      state.token === this.authService.getToken()
      ? state.result
      : null;
  });

  getQuestions(): Observable<AssessmentQuestionsResponse> {
    const token = this.authService.getToken();

    if (!token) {
      return throwError(() =>
        new HttpErrorResponse({
          status: 401,
          statusText: 'Unauthorized'
        })
      );
    }

    return this.http.get<AssessmentQuestionsResponse>(
      `${API_BASE_URL}/assessments/questions`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }

  getLatestAssessment(): Observable<AssessmentResult | null> {
  const token = this.authService.getToken();

  if (!token) {
    return throwError(() =>
      new HttpErrorResponse({
        status: 401,
        statusText: 'Unauthorized'
      })
    );
  }

  return this.http.get<AssessmentResult | null>(
    `${API_BASE_URL}/assessments/latest`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  ).pipe(
    tap(result => {
      if (this.authService.getToken() === token) {
        this.resultState.set(
          result ? { token, result } : null
        );
      }
    })
  );
}

  submitAssessment(
    payload: AssessmentRequest
  ): Observable<AssessmentResult> {
    const token = this.authService.getToken();

    if (!token) {
      return throwError(() =>
        new HttpErrorResponse({
          status: 401,
          statusText: 'Unauthorized'
        })
      );
    }

    return this.http.post<AssessmentResult>(
      `${API_BASE_URL}/assessments`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    ).pipe(
      tap(result => {
        this.resultState.set({ token, result });
      })
    );
  }
}