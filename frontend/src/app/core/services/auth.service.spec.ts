import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { AuthService } from './auth.service';
import { API_BASE_URL } from '../config/api.config';
import { AuthResponse } from '../models/auth.models';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const mockResponse: AuthResponse = {
    message: 'Success',
    token: 'mock-jwt-token',
    user: {
      id: 1,
      fullName: 'Test User',
      email: 'test@example.com'
    }
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should register a user successfully', () => {
    const payload = {
      fullName: 'Test User',
      email: 'test@example.com',
      password: 'TestPass123'
    };

    service.register(payload).subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    const request = httpMock.expectOne(
      `${API_BASE_URL}/auth/register`
    );

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);

    request.flush(mockResponse, {
      status: 201,
      statusText: 'Created'
    });

    expect(service.getToken()).toBe('mock-jwt-token');
    expect(service.user()).toEqual(mockResponse.user);
  });

  it('should log in a user successfully', () => {
    const payload = {
      email: 'test@example.com',
      password: 'TestPass123'
    };

    service.login(payload).subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    const request = httpMock.expectOne(
      `${API_BASE_URL}/auth/login`
    );

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);

    request.flush(mockResponse);

    expect(service.getToken()).toBe('mock-jwt-token');
  });

  it('should handle invalid login credentials', () => {
    service.login({
      email: 'test@example.com',
      password: 'WrongPassword'
    }).subscribe({
      next: () => {
        throw new Error('Expected login to fail');
      },
      error: error => {
        expect(error.status).toBe(401);
      }
    });

    const request = httpMock.expectOne(
      `${API_BASE_URL}/auth/login`
    );

    request.flush(
      { message: 'Invalid credentials' },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(service.getToken()).toBeNull();
  });

  it('should clear the session on logout', () => {
    service.login({
      email: 'test@example.com',
      password: 'TestPass123'
    }).subscribe();

    httpMock.expectOne(
      `${API_BASE_URL}/auth/login`
    ).flush(mockResponse);

    service.logout();

    expect(service.getToken()).toBeNull();
    expect(service.user()).toBeNull();
  });
});