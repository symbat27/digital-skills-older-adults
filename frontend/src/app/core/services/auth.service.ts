import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

import {
  RegisterRequest,
  LoginRequest,
  AuthResponse
} from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly session = signal<AuthResponse | null>(null);

  readonly user = computed(() => this.session()?.user ?? null);

  register(payload: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${API_BASE_URL}/auth/register`,
      payload
    ).pipe(
      tap(response => this.session.set(response))
    );
  }

  login(payload: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${API_BASE_URL}/auth/login`,
      payload
    ).pipe(
      tap(response => this.session.set(response))
    );
  }

  getToken(): string | null {
    return this.session()?.token ?? null;
  }

  logout(): void {
    this.session.set(null);
  }
}