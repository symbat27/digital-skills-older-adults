
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { LessonService } from './lesson.service';
import { AuthService } from './auth.service';
import { API_BASE_URL } from '../config/api.config';
import {
  LessonCatalogueResponse,
  LessonDetailResponse
} from '../models/lesson.models';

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


  const detailResponse: LessonDetailResponse = {
    lesson: {
      id: 4,
      title: 'Smartphone Basics',
      description: 'Learn basic smartphone features.',
      category: 'smartphone-basics',
      difficulty: 'beginner',
      content: 'Learn how to connect your smartphone to Wi-Fi.',
      steps: [
        {
          id: 1,
          stepNumber: 1,
          title: 'Open Settings',
          instruction: 'Find and tap the Settings icon.'
        },
        {
          id: 2,
          stepNumber: 2,
          title: 'Find Wi-Fi',
          instruction: 'Open the Wi-Fi settings.'
        }
      ]
    }
  };

  it('should retrieve an individual lesson with learning steps', () => {
    service.getLessonById(4).subscribe(response => {
      expect(response).toEqual(detailResponse);
      expect(response.lesson.steps.length).toBe(2);
      expect(response.lesson.steps[0].stepNumber).toBe(1);
    });

    const request = httpMock.expectOne(`${apiUrl}/4`);

    expect(request.request.method).toBe('GET');

    request.flush(detailResponse);
  });

  it('should include JWT authorization for lesson details', () => {
    service.getLessonById(4).subscribe();

    const request = httpMock.expectOne(`${apiUrl}/4`);

    expect(
      request.request.headers.get('Authorization')
    ).toBe('Bearer test-token');

    request.flush(detailResponse);
  });

  it('should reject lesson detail requests without a token', () => {
    token = null;

    let errorStatus: number | undefined;

    service.getLessonById(4).subscribe({
      error: error => {
        errorStatus = error.status;
      }
    });

    expect(errorStatus).toBe(401);

    httpMock.expectNone(`${apiUrl}/4`);
  });

  it('should reject invalid lesson IDs without sending requests', () => {
    const invalidIds = [0, -1, 1.5, NaN, Infinity];

    for (const id of invalidIds) {
      let errorStatus: number | undefined;

      service.getLessonById(id).subscribe({
        error: error => {
          errorStatus = error.status;
        }
      });

      expect(errorStatus).toBe(400);
    }

    httpMock.expectNone(req =>
      req.url.startsWith(`${apiUrl}/`)
    );
  });

  it('should propagate lesson not found errors', () => {
    let errorStatus: number | undefined;

    service.getLessonById(999).subscribe({
      error: error => {
        errorStatus = error.status;
      }
    });

    const request = httpMock.expectOne(`${apiUrl}/999`);

    request.flush(
      { message: 'Lesson not found' },
      {
        status: 404,
        statusText: 'Not Found'
      }
    );

    expect(errorStatus).toBe(404);
  });

  it('should propagate lesson authentication errors', () => {
    let errorStatus: number | undefined;

    service.getLessonById(4).subscribe({
      error: error => {
        errorStatus = error.status;
      }
    });

    const request = httpMock.expectOne(`${apiUrl}/4`);

    request.flush(
      { message: 'Forbidden' },
      {
        status: 403,
        statusText: 'Forbidden'
      }
    );

    expect(errorStatus).toBe(403);
  });

  it('should propagate lesson detail server errors', () => {
    let errorStatus: number | undefined;

    service.getLessonById(4).subscribe({
      error: error => {
        errorStatus = error.status;
      }
    });

    const request = httpMock.expectOne(`${apiUrl}/4`);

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
