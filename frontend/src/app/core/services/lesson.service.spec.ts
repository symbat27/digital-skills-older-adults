
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { LessonService } from './lesson.service';
import { AuthService } from './auth.service';
import { API_BASE_URL } from '../config/api.config';
import { LessonCatalogueResponse } from '../models/lesson.models';

describe('LessonService', () => {
  let service: LessonService;
  let httpMock: HttpTestingController;
  let token: string | null;

  const apiUrl = `${API_BASE_URL}/lessons`;

  const sampleResponse: LessonCatalogueResponse = {
    lessons: [
      {
        id: 1,
        title: 'Internet Essentials',
        description: 'Learn how to browse the internet safely.',
        category: 'internet-essentials',
        difficulty: 'beginner'
      },
      {
        id: 2,
        title: 'Online Services',
        description: 'Learn how to use online services.',
        category: 'online-services',
        difficulty: 'intermediate'
      }
    ]
  };

  beforeEach(() => {
    token = 'test-token';

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            getToken: () => token
          }
        }
      ]
    });

    service = TestBed.inject(LessonService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create the service', () => {
    expect(service).toBeTruthy();
  });

  it('should retrieve all published lessons', () => {
    service.getLessons().subscribe(response => {
      expect(response).toEqual(sampleResponse);
      expect(response.lessons.length).toBe(2);
    });

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys()).toEqual([]);

    request.flush(sampleResponse);
  });

  it('should include JWT authorization header', () => {
    service.getLessons().subscribe();

    const request = httpMock.expectOne(apiUrl);

    expect(
      request.request.headers.get('Authorization')
    ).toBe('Bearer test-token');

    request.flush(sampleResponse);
  });

  it('should send the difficulty filter', () => {
    service.getLessons({
      difficulty: 'beginner'
    }).subscribe();

    const request = httpMock.expectOne(
      req => req.url === apiUrl
    );

    expect(request.request.params.get('difficulty'))
      .toBe('beginner');

    expect(request.request.params.has('category'))
      .toBe(false);

    request.flush({
      lessons: [sampleResponse.lessons[0]]
    });
  });

  it('should send the category filter', () => {
    service.getLessons({
      category: 'internet-essentials'
    }).subscribe();

    const request = httpMock.expectOne(
      req => req.url === apiUrl
    );

    expect(request.request.params.get('category'))
      .toBe('internet-essentials');

    expect(request.request.params.has('difficulty'))
      .toBe(false);

    request.flush({
      lessons: [sampleResponse.lessons[0]]
    });
  });

  it('should send combined category and difficulty filters', () => {
    service.getLessons({
      category: 'internet-essentials',
      difficulty: 'beginner'
    }).subscribe();

    const request = httpMock.expectOne(
      req => req.url === apiUrl
    );

    expect(request.request.params.get('category'))
      .toBe('internet-essentials');

    expect(request.request.params.get('difficulty'))
      .toBe('beginner');

    request.flush({
      lessons: [sampleResponse.lessons[0]]
    });
  });

  it('should return empty lesson results', () => {
    service.getLessons().subscribe(response => {
      expect(response.lessons).toEqual([]);
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush({ lessons: [] });
  });

  it('should reject requests without an authentication token', () => {
    token = null;

    let errorStatus: number | undefined;

    service.getLessons().subscribe({
      next: () => {
        throw new Error('Expected authentication error');
      },
      error: error => {
        errorStatus = error.status;
      }
    });

    expect(errorStatus).toBe(401);

    httpMock.expectNone(req => req.url === apiUrl);
  });

  it('should propagate invalid filter errors', () => {
    let errorStatus: number | undefined;

    service.getLessons().subscribe({
      error: error => {
        errorStatus = error.status;
      }
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(
      { message: 'Invalid filter' },
      {
        status: 400,
        statusText: 'Bad Request'
      }
    );

    expect(errorStatus).toBe(400);
  });

  it('should propagate backend server errors', () => {
    let errorStatus: number | undefined;

    service.getLessons().subscribe({
      error: error => {
        errorStatus = error.status;
      }
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(
      { message: 'Internal server error' },
      {
        status: 500,
        statusText: 'Internal Server Error'
      }
    );

    expect(errorStatus).toBe(500);
  });
});
