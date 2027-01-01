
import { Injectable, inject } from '@angular/core';

import {
  HttpClient,
  HttpErrorResponse,
  HttpParams
} from '@angular/common/http';

import { Observable, throwError } from 'rxjs';

import { API_BASE_URL } from '../config/api.config';
import { AuthService } from './auth.service';

import {
  LessonCatalogueResponse,
  LessonFilters,
  LessonDetailResponse
} from '../models/lesson.models';

@Injectable({
  providedIn: 'root'
})
export class LessonService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  getLessons(
    filters: LessonFilters = {}
  ): Observable<LessonCatalogueResponse> {

    const token = this.authService.getToken();

    if (!token) {
      return throwError(() =>
        new HttpErrorResponse({
          status: 401,
          statusText: 'Unauthorized'
        })
      );
    }

    let params = new HttpParams();

    if (filters.category) {
      params = params.set('category', filters.category);
    }

    if (filters.difficulty) {
      params = params.set('difficulty', filters.difficulty);
    }

    return this.http.get<LessonCatalogueResponse>(
      `${API_BASE_URL}/lessons`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        },
        params
      }
    );
  }

  getLessonById(
    id: number
  ): Observable<LessonDetailResponse> {

    const token = this.authService.getToken();

    if (!token) {
      return throwError(() =>
        new HttpErrorResponse({
          status: 401,
          statusText: 'Unauthorized'
        })
      );
    }

    if (!Number.isSafeInteger(id) || id <= 0) {
      return throwError(() =>
        new HttpErrorResponse({
          status: 400,
          statusText: 'Invalid lesson ID'
        })
      );
    }

    return this.http.get<LessonDetailResponse>(
      `${API_BASE_URL}/lessons/${id}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }
}
