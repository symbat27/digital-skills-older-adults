
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Dashboard } from './dashboard';
import { AuthService } from '../../core/services/auth.service';
import { AssessmentService } from '../../core/services/assessment.service';

import { User } from '../../core/models/auth.models';
import { AssessmentResult } from '../../core/models/assessment.models';
import { Observable, of, throwError, Subject, tap } from 'rxjs';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  let latestResponse: Observable<AssessmentResult | null>;
let latestRequests: number;

  const userState = signal<User | null>(null);

  const resultState = signal<AssessmentResult | null>(null);

  const sampleResult: AssessmentResult = {
    assessmentId: 1,
    score: 60,
    level: 'intermediate',
    recommendations: [
      {
        lessonId: 1,
        title: 'Digital Safety Basics',
        description: 'Learn how to stay safe online.'
      },
      {
        lessonId: 2,
        title: 'Internet Essentials',
        description: 'Learn how to use the internet.'
      }
    ]
  };

  beforeEach(async () => {
    latestResponse = of(null);
latestRequests = 0;
    userState.set(null);
    resultState.set(null);

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            user: userState.asReadonly()
          }
        },
        {
  provide: AssessmentService,
  useValue: {
    result: resultState.asReadonly(),

    getLatestAssessment: () => {
      latestRequests++;

      return latestResponse.pipe(
        tap(result => resultState.set(result))
      );
    }
  }
}
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;

    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create the dashboard', () => {
    expect(component).toBeTruthy();
  });

  it('should display the user full name', () => {
    userState.set({
      id: 1,
      fullName: 'Test User',
      email: 'test@example.com'
    });

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Welcome back, Test User!');
  });

  it('should display a welcome message without a user', () => {
    expect(fixture.nativeElement.textContent)
      .toContain('Welcome to EasySteps!');
  });

  it('should display not assessed yet without a result', () => {
    expect(fixture.nativeElement.textContent)
      .toContain('Not assessed yet');
  });

  it('should display beginner skill level', () => {
    resultState.set({
      ...sampleResult,
      score: 20,
      level: 'beginner'
    });

    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.skill-level').textContent)
      .toContain('Beginner');
  });

  it('should display intermediate skill level', () => {
    resultState.set(sampleResult);

    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.skill-level').textContent)
      .toContain('Intermediate');
  });

  it('should display advanced skill level', () => {
    resultState.set({
      ...sampleResult,
      score: 100,
      level: 'advanced'
    });

    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.skill-level').textContent)
      .toContain('Advanced');
  });

  it('should display the assessment score', () => {
    resultState.set(sampleResult);

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Assessment score: 60%');
  });

  it('should display the first recommended lesson', () => {
    resultState.set(sampleResult);

    fixture.detectChanges();

    const recommendation = fixture.nativeElement
      .querySelector('.recommendation-card');

    expect(recommendation.textContent)
      .toContain('Digital Safety Basics');

    expect(recommendation.textContent)
      .toContain('Learn how to stay safe online.');
  });

  it('should display additional recommendations', () => {
    resultState.set(sampleResult);

    fixture.detectChanges();

    const additional = fixture.nativeElement
      .querySelector('.additional-section');

    expect(additional).toBeTruthy();

    expect(additional.textContent)
      .toContain('Internet Essentials');
  });

  it('should handle empty recommendations', () => {
    resultState.set({
      ...sampleResult,
      recommendations: []
    });

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('There are no personalized recommendations yet.');
  });

  it('should hide additional recommendations for one lesson', () => {
    resultState.set({
      ...sampleResult,
      recommendations: [sampleResult.recommendations[0]]
    });

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.additional-section')
    ).toBeNull();
  });

  it('should provide a link to the assessment page', () => {
    const link = fixture.nativeElement
      .querySelector('.recommendation-card a');

    expect(link.textContent)
      .toContain('Start assessment');

    expect(link.getAttribute('href'))
      .toBe('/assessment');
  });

  it('should provide a link to the lessons page', () => {
    resultState.set(sampleResult);

    fixture.detectChanges();

    const link = fixture.nativeElement
      .querySelector('.recommendation-card a');

    expect(link.textContent)
      .toContain('Browse lessons');

    expect(link.getAttribute('href'))
      .toBe('/lessons');
  });

  it('should display three general learning topics', () => {
    const topics = fixture.nativeElement
      .querySelectorAll('.topic-link');

    expect(topics.length).toBe(3);
  });
  function reopenDashboard(): void {
  fixture.destroy();

  userState.set({
    id: 1,
    fullName: 'Test User',
    email: 'test@example.com'
  });

  fixture = TestBed.createComponent(Dashboard);
  component = fixture.componentInstance;
  fixture.detectChanges();
}

it('should restore a saved assessment on dashboard initialization', () => {
  const response = new Subject<AssessmentResult | null>();
  latestResponse = response;

  reopenDashboard();

  expect(latestRequests).toBe(1);
  expect(fixture.nativeElement.textContent)
    .toContain('Loading your assessment result');

  response.next(sampleResult);
  response.complete();

  fixture.detectChanges();

  expect(fixture.nativeElement.textContent)
    .toContain('Assessment score: 60%');

  expect(fixture.nativeElement.textContent)
    .toContain('Intermediate');
});

it('should display not assessed yet when no saved result exists', () => {
  latestResponse = of(null);

  reopenDashboard();

  expect(latestRequests).toBe(1);

  expect(fixture.nativeElement.textContent)
    .toContain('Not assessed yet');
});

it('should display a loading error and allow retry', () => {
  latestResponse = throwError(() => new Error('Network error'));

  reopenDashboard();

  expect(fixture.nativeElement.textContent)
    .toContain('Your assessment result could not be loaded');

  latestResponse = of(sampleResult);

  fixture.nativeElement.querySelector('button').click();
  fixture.detectChanges();

  expect(latestRequests).toBe(2);

  expect(fixture.nativeElement.textContent)
    .toContain('Assessment score: 60%');
});

it('should not request the latest assessment when a result already exists', () => {
  resultState.set(sampleResult);

  reopenDashboard();

  expect(latestRequests).toBe(0);

  expect(fixture.nativeElement.textContent)
    .toContain('Assessment score: 60%');
});
it('should provide a repeat assessment link when a result exists', () => {
  resultState.set(sampleResult);
  fixture.detectChanges();

  const link = fixture.nativeElement
    .querySelector('.skill-card a');

  expect(link).toBeTruthy();
  expect(link.textContent).toContain('Repeat assessment');
  expect(link.getAttribute('href')).toBe('/assessment');
});
});
