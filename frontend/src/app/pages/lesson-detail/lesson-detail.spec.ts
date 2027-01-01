
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, Subject, of, throwError } from 'rxjs';

import { LessonDetail } from './lesson-detail';
import { Lessons } from '../lessons/lessons';

import { LessonService } from '../../core/services/lesson.service';
import { LessonDetailResponse } from '../../core/models/lesson.models';

import { routes } from '../../app.routes';

describe('LessonDetail', () => {
  let harness: RouterTestingHarness;
  let response$: Observable<LessonDetailResponse>;
  let requestedIds: number[];

  const sampleResponse: LessonDetailResponse = {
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

  beforeEach(async () => {
    response$ = of(sampleResponse);
    requestedIds = [];

    await TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: LessonService,
          useValue: {
            getLessons: () => of({
              lessons: [sampleResponse.lesson]
            }),

            getLessonById: (id: number) => {
              requestedIds.push(id);
              return response$;
            }
          }
        }
      ]
    }).compileComponents();

    harness = await RouterTestingHarness.create();
  });

  async function openLesson() {
    return harness.navigateByUrl(
      '/lessons/4',
      LessonDetail
    );
  }

  function clickButton(selector: string): void {
    const button = harness.routeNativeElement
      ?.querySelector<HTMLButtonElement>(selector);

    expect(button).toBeTruthy();

    button!.click();
    harness.detectChanges();
  }

  it('should retrieve and display the selected lesson', async () => {
    const component = await openLesson();

    expect(requestedIds).toEqual([4]);
    expect(component.lesson()?.id).toBe(4);

    expect(harness.routeNativeElement?.textContent)
      .toContain('Smartphone Basics');

    expect(harness.routeNativeElement?.textContent)
      .toContain('Learn how to connect your smartphone to Wi-Fi.');
  });

  it('should display one learning step at a time', async () => {
    const component = await openLesson();

    const stepCard = harness.routeNativeElement
      ?.querySelector('.step-card');

    expect(component.currentStepNumber()).toBe(1);

    expect(stepCard?.textContent)
      .toContain('Open Settings');

    expect(stepCard?.textContent)
      .not.toContain('Find Wi-Fi');

    const previousButton = harness.routeNativeElement
      ?.querySelector<HTMLButtonElement>(
        '.step-navigation .secondary-button'
      );

    expect(previousButton?.disabled).toBe(true);
    expect(component.progressPercent()).toBe(0);
  });

  it('should navigate to the next step and update progress', async () => {
    const component = await openLesson();

    clickButton('.step-navigation .primary-button');

    expect(component.currentStepNumber()).toBe(2);
    expect(component.completedSteps()).toBe(1);
    expect(component.progressPercent()).toBe(50);

    expect(harness.routeNativeElement
      ?.querySelector('.step-card')?.textContent)
      .toContain('Find Wi-Fi');

    const progressBar = harness.routeNativeElement
      ?.querySelector<HTMLProgressElement>('.progress-bar');

    expect(progressBar?.value).toBe(1);
    expect(progressBar?.max).toBe(2);
  });

  it('should navigate backwards without losing progress', async () => {
    const component = await openLesson();

    clickButton('.step-navigation .primary-button');
    clickButton('.step-navigation .secondary-button');

    expect(component.currentStepNumber()).toBe(1);
    expect(component.completedSteps()).toBe(1);
    expect(component.progressPercent()).toBe(50);

    clickButton('.step-navigation .primary-button');

    expect(component.currentStepNumber()).toBe(2);
    expect(component.completedSteps()).toBe(1);
  });

  it('should complete the lesson after the last step', async () => {
    const component = await openLesson();

    clickButton('.step-navigation .primary-button');

    expect(harness.routeNativeElement?.textContent)
      .toContain('Finish lesson');

    clickButton('.step-navigation .primary-button');

    expect(component.lessonCompleted()).toBe(true);
    expect(component.completedSteps()).toBe(2);
    expect(component.progressPercent()).toBe(100);

    expect(harness.routeNativeElement?.textContent)
      .toContain('Well done!');

    expect(harness.routeNativeElement
      ?.querySelector('.step-card')).toBeNull();
  });

  it('should allow users to repeat a completed lesson', async () => {
    const component = await openLesson();

    clickButton('.step-navigation .primary-button');
    clickButton('.step-navigation .primary-button');

    clickButton('.completion-actions button');

    expect(component.lessonCompleted()).toBe(false);
    expect(component.currentStepNumber()).toBe(1);
    expect(component.completedSteps()).toBe(0);
    expect(component.progressPercent()).toBe(0);

    expect(harness.routeNativeElement
      ?.querySelector('.step-card')?.textContent)
      .toContain('Open Settings');
  });

  it('should allow restarting an unfinished lesson', async () => {
    const component = await openLesson();

    clickButton('.step-navigation .primary-button');
    clickButton('.repeat-button');

    expect(component.currentStepNumber()).toBe(1);
    expect(component.completedSteps()).toBe(0);
    expect(component.progressPercent()).toBe(0);
  });

  it('should support navigation from and back to the catalogue', async () => {
    await harness.navigateByUrl('/lessons', Lessons);

    const lessonLink = harness.routeNativeElement
      ?.querySelector<HTMLAnchorElement>('.lesson-card a');

    expect(lessonLink?.getAttribute('href'))
      .toBe('/lessons/4');

    const component = await harness.navigateByUrl(
      lessonLink!.getAttribute('href')!,
      LessonDetail
    );

    expect(component.lesson()?.id).toBe(4);

    const backLink = harness.routeNativeElement
      ?.querySelector<HTMLAnchorElement>('.back-link');

    expect(backLink?.getAttribute('href'))
      .toBe('/lessons');

    await harness.navigateByUrl(
      backLink!.getAttribute('href')!,
      Lessons
    );

    expect(harness.routeNativeElement?.textContent)
      .toContain('Browse lessons');
  });

  it('should display a loading state', async () => {
    const pending = new Subject<LessonDetailResponse>();

    response$ = pending.asObservable();

    const component = await openLesson();

    expect(component.loading()).toBe(true);

    expect(harness.routeNativeElement?.textContent)
      .toContain('Loading lesson...');

    pending.next(sampleResponse);
    pending.complete();

    harness.detectChanges();

    expect(component.loading()).toBe(false);
    expect(component.lesson()?.id).toBe(4);
  });

  it('should display a lesson not found state', async () => {
    response$ = throwError(() =>
      new HttpErrorResponse({
        status: 404
      })
    );

    await openLesson();

    expect(harness.routeNativeElement?.textContent)
      .toContain('Lesson not found');
  });

  it('should reject invalid lesson route IDs', async () => {
    await harness.navigateByUrl(
      '/lessons/invalid',
      LessonDetail
    );

    expect(requestedIds.length).toBe(0);

    expect(harness.routeNativeElement?.textContent)
      .toContain('Lesson not found');
  });

  it('should display server errors and allow retrying', async () => {
    response$ = throwError(() =>
      new HttpErrorResponse({
        status: 500
      })
    );

    const component = await openLesson();

    expect(harness.routeNativeElement?.textContent)
      .toContain('Unable to load lesson. Please try again.');

    response$ = of(sampleResponse);

    clickButton('.error-state button');

    expect(component.error()).toBeNull();
    expect(component.lesson()?.id).toBe(4);
    expect(requestedIds).toEqual([4, 4]);
  });

  it('should handle missing authentication', async () => {
    response$ = throwError(() =>
      new HttpErrorResponse({
        status: 401
      })
    );

    const component = await openLesson();

    expect(component.authenticationRequired()).toBe(true);

    expect(harness.routeNativeElement?.textContent)
      .toContain('Please log in to access this lesson.');

    const loginLink = harness.routeNativeElement
      ?.querySelector('.error-state a');

    expect(loginLink?.getAttribute('href')).toBe('/login');
  });

  it('should handle lessons without learning steps', async () => {
    response$ = of({
      lesson: {
        ...sampleResponse.lesson,
        steps: []
      }
    });

    const component = await openLesson();

    expect(component.totalSteps()).toBe(0);
    expect(component.progressPercent()).toBe(0);
    expect(component.lessonCompleted()).toBe(false);

    expect(harness.routeNativeElement?.textContent)
      .toContain('Learning steps are unavailable');
  });

  it('should reset progress when opening a different lesson', async () => {
    await openLesson();

    clickButton('.step-navigation .primary-button');

    response$ = of({
      lesson: {
        ...sampleResponse.lesson,
        id: 5,
        title: 'Digital Safety'
      }
    });

    const component = await harness.navigateByUrl(
      '/lessons/5',
      LessonDetail
    );

    expect(requestedIds).toEqual([4, 5]);
    expect(component.lesson()?.id).toBe(5);
    expect(component.currentStepNumber()).toBe(1);
    expect(component.progressPercent()).toBe(0);
  });

  it('should ignore outdated lesson requests', async () => {
    const pending = new Subject<LessonDetailResponse>();

    response$ = pending.asObservable();

    await openLesson();

    response$ = of({
      lesson: {
        ...sampleResponse.lesson,
        id: 5,
        title: 'Digital Safety'
      }
    });

    const component = await harness.navigateByUrl(
      '/lessons/5',
      LessonDetail
    );

    pending.next(sampleResponse);
    pending.complete();

    harness.detectChanges();

    expect(component.lesson()?.id).toBe(5);

    expect(harness.routeNativeElement?.textContent)
      .toContain('Digital Safety');
  });
});
