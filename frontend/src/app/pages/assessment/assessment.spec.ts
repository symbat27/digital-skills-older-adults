import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { vi } from 'vitest';

import { Assessment } from './assessment';
import { AuthService } from '../../core/services/auth.service';
import { API_BASE_URL } from '../../core/config/api.config';

describe('Assessment', () => {
  let fixture: ComponentFixture<Assessment>;
  let component: Assessment;
  let httpMock: HttpTestingController;

  const questionsUrl =
    `${API_BASE_URL}/assessments/questions`;

  const submitUrl =
    `${API_BASE_URL}/assessments`;

  const mockQuestions = [
    {
      id: 1,
      question: 'How do you connect to Wi-Fi?',
      options: [
        { id: 1, text: 'Through network settings' },
        { id: 2, text: 'Through the camera' }
      ]
    },
    {
      id: 2,
      question: 'What makes a password secure?',
      options: [
        { id: 1, text: 'Using your name' },
        { id: 2, text: 'Using a long and unique password' }
      ]
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Assessment],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            getToken: () => 'mock-token'
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Assessment);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);

    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  function loadMockQuestions(): void {
    httpMock.expectOne(questionsUrl).flush({
      questions: mockQuestions
    });

    fixture.detectChanges();
  }

  it('should display one question at a time', () => {
    loadMockQuestions();

    expect(component.currentQuestion()?.id).toBe(1);

    const legend = fixture.nativeElement.querySelector('legend');

    expect(legend.textContent)
      .toContain('How do you connect to Wi-Fi?');
  });

  it('should update progress when moving forward', () => {
    loadMockQuestions();

    expect(component.progress()).toBe(50);

    component.selectOption(1);
    component.nextQuestion();

    expect(component.currentIndex()).toBe(1);
    expect(component.progress()).toBe(100);
  });

  it('should prevent continuing without an answer', () => {
    loadMockQuestions();

    component.nextQuestion();

    expect(component.currentIndex()).toBe(0);
    expect(component.answerError())
      .toBe('Please select an answer before continuing.');
  });

  it('should preserve answers when returning back', () => {
    loadMockQuestions();

    component.selectOption(1);
    component.nextQuestion();
    component.previousQuestion();

    expect(component.currentIndex()).toBe(0);
    expect(component.selectedOptionId()).toBe(1);
  });

  it('should reject an invalid option', () => {
    loadMockQuestions();

    component.selectOption(999);

    expect(component.selectedOptionId()).toBeNull();
  });

  it('should prevent incomplete assessment submission', () => {
    loadMockQuestions();

    component.selectOption(1);
    component.submitAssessment();

    expect(component.answerError())
      .toBe('Please answer all questions.');

    httpMock.expectNone(submitUrl);
  });

  it('should submit completed answers and open dashboard', () => {
    loadMockQuestions();

    const navigate = vi.spyOn(
      TestBed.inject(Router),
      'navigate'
    ).mockResolvedValue(true);

    component.selectOption(1);
    component.nextQuestion();

    component.selectOption(2);
    component.nextQuestion();

    const request = httpMock.expectOne(submitUrl);

    expect(request.request.method).toBe('POST');

    expect(request.request.body).toEqual({
      answers: [
        { questionId: 1, optionId: 1 },
        { questionId: 2, optionId: 2 }
      ]
    });

    request.flush({
      assessmentId: 1,
      score: 100,
      level: 'advanced',
      recommendations: []
    }, {
      status: 201,
      statusText: 'Created'
    });

    expect(navigate).toHaveBeenCalledWith(['/dashboard']);
    expect(component.isSubmitting()).toBe(false);
  });

  it('should handle an error when loading questions', () => {
    httpMock.expectOne(questionsUrl).flush(
      { message: 'Server error' },
      { status: 500, statusText: 'Internal Server Error' }
    );

    expect(component.loadError())
      .toBe('Unable to load questions. Please try again.');

    expect(component.isLoading()).toBe(false);
  });

  it('should handle empty question results', () => {
    httpMock.expectOne(questionsUrl).flush({
      questions: []
    });

    fixture.detectChanges();

    expect(component.currentQuestion()).toBeNull();

    expect(fixture.nativeElement.textContent)
      .toContain('No questions available');
  });

  it('should handle an assessment submission error', () => {
    loadMockQuestions();

    component.selectOption(1);
    component.nextQuestion();

    component.selectOption(2);
    component.nextQuestion();

    httpMock.expectOne(submitUrl).flush(
      { message: 'Server error' },
      { status: 500, statusText: 'Internal Server Error' }
    );

    expect(component.submitError())
      .toBe('Unable to save your assessment. Please try again.');

    expect(component.isSubmitting()).toBe(false);
  });
});