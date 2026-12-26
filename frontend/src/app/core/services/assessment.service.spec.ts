import { TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';

import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { AssessmentService } from './assessment.service';
import { AuthService } from './auth.service';
import { API_BASE_URL } from '../config/api.config';
import { AssessmentResult } from '../models/assessment.models';

describe('AssessmentService', () => {
  let service: AssessmentService;
  let httpMock: HttpTestingController;
  let token: WritableSignal<string | null>;

  const mockQuestions = {
    questions: [
      {
        id: 1,
        question: 'How do you connect to Wi-Fi?',
        options: [
          { id: 1, text: 'Through network settings' },
          { id: 2, text: 'Through the camera' }
        ]
      }
    ]
  };

  const mockResult: AssessmentResult = {
    assessmentId: 1,
    score: 50,
    level: 'intermediate',
    recommendations: [
      {
        lessonId: 1,
        title: 'Digital Safety Basics',
        description: 'Learn how to protect your information.'
      }
    ]
  };

  const payload = {
    answers: [
      { questionId: 1, optionId: 1 }
    ]
  };

  beforeEach(() => {
    token = signal<string | null>('mock-token');

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            getToken: () => token()
          }
        }
      ]
    });

    service = TestBed.inject(AssessmentService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load assessment questions', () => {
    service.getQuestions().subscribe(response => {
      expect(response).toEqual(mockQuestions);
    });

    const request = httpMock.expectOne(
      `${API_BASE_URL}/assessments/questions`
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization'))
      .toBe('Bearer mock-token');

    request.flush(mockQuestions);
  });

  it('should submit answers and store the result', () => {
    service.submitAssessment(payload).subscribe(response => {
      expect(response).toEqual(mockResult);
    });

    const request = httpMock.expectOne(
      `${API_BASE_URL}/assessments`
    );

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    expect(request.request.headers.get('Authorization'))
      .toBe('Bearer mock-token');

    request.flush(mockResult, {
      status: 201,
      statusText: 'Created'
    });

    expect(service.result()).toEqual(mockResult);
  });

  it('should reject unauthenticated question requests', () => {
    token.set(null);

    service.getQuestions().subscribe({
      error: error => {
        expect(error.status).toBe(401);
      }
    });

    httpMock.expectNone(
      `${API_BASE_URL}/assessments/questions`
    );
  });

  it('should reject unauthenticated submissions', () => {
    token.set(null);

    service.submitAssessment(payload).subscribe({
      error: error => {
        expect(error.status).toBe(401);
      }
    });

    httpMock.expectNone(
      `${API_BASE_URL}/assessments`
    );
  });

  it('should handle invalid assessment answers', () => {
    service.submitAssessment(payload).subscribe({
      error: error => {
        expect(error.status).toBe(400);
      }
    });

    httpMock.expectOne(
      `${API_BASE_URL}/assessments`
    ).flush(
      { message: 'Invalid answers' },
      { status: 400, statusText: 'Bad Request' }
    );

    expect(service.result()).toBeNull();
  });

  it('should hide the result after the session changes', () => {
    service.submitAssessment(payload).subscribe();

    httpMock.expectOne(
      `${API_BASE_URL}/assessments`
    ).flush(mockResult);

    expect(service.result()).toEqual(mockResult);

    token.set(null);

    expect(service.result()).toBeNull();
  });

  it('should load the latest assessment and store the result', () => {
  service.getLatestAssessment().subscribe(response => {
    expect(response).toEqual(mockResult);
  });

  const request = httpMock.expectOne(
    `${API_BASE_URL}/assessments/latest`
  );

  expect(request.request.method).toBe('GET');
  expect(request.request.headers.get('Authorization'))
    .toBe('Bearer mock-token');

  request.flush(mockResult);

  expect(service.result()).toEqual(mockResult);
});

it('should handle a user without a previous assessment', () => {
  service.getLatestAssessment().subscribe(response => {
    expect(response).toBeNull();
  });

  const request = httpMock.expectOne(
    `${API_BASE_URL}/assessments/latest`
  );

  request.flush(null, {
    status: 200,
    statusText: 'OK'
  });

  expect(service.result()).toBeNull();
});

it('should reject unauthenticated latest assessment requests', () => {
  token.set(null);

  service.getLatestAssessment().subscribe({
    error: error => {
      expect(error.status).toBe(401);
    }
  });

  httpMock.expectNone(
    `${API_BASE_URL}/assessments/latest`
  );
});

it('should ignore a latest assessment response from an old session', () => {
  service.getLatestAssessment().subscribe();

  const request = httpMock.expectOne(
    `${API_BASE_URL}/assessments/latest`
  );

  token.set('another-user-token');

  request.flush(mockResult);

  expect(service.result()).toBeNull();
});

});