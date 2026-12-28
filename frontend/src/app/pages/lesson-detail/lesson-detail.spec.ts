
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';

import { LessonDetail } from './lesson-detail';
import { Lessons } from '../lessons/lessons';

import { LessonService } from '../../core/services/lesson.service';
import { LessonCatalogueResponse } from '../../core/models/lesson.models';

import { routes } from '../../app.routes';

describe('LessonDetail', () => {
  let harness: RouterTestingHarness;
  let response$: Observable<LessonCatalogueResponse>;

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

  beforeEach(async () => {
    response$ = of(sampleResponse);

    await TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: LessonService,
          useValue: {
            getLessons: () => response$
          }
        }
      ]
    }).compileComponents();

    harness = await RouterTestingHarness.create();
  });

  it('should open an individual lesson by ID', async () => {
    const component = await harness.navigateByUrl(
      '/lessons/1',
      LessonDetail
    );

    expect(component.lesson()?.id).toBe(1);

    expect(harness.routeNativeElement?.textContent)
      .toContain('Internet Essentials');

    expect(harness.routeNativeElement?.textContent)
      .toContain('Learn how to browse the internet safely.');

    expect(harness.routeNativeElement?.textContent)
      .toContain('Beginner');
  });

  it('should display the correct selected lesson', async () => {
    const component = await harness.navigateByUrl(
      '/lessons/2',
      LessonDetail
    );

    expect(component.lesson()?.id).toBe(2);

    expect(harness.routeNativeElement?.textContent)
      .toContain('Online Services');

    expect(harness.routeNativeElement?.textContent)
      .toContain('Intermediate');
  });

  it('should navigate from the catalogue to lesson details', async () => {
    await harness.navigateByUrl('/lessons', Lessons);

    const link = harness.routeNativeElement
      ?.querySelector<HTMLAnchorElement>('.lesson-card a');

    expect(link).toBeTruthy();

    const component = await harness.navigateByUrl(
      link!.getAttribute('href')!,
      LessonDetail
    );

    expect(component.lesson()?.id).toBe(1);
  });

  it('should display a back link to the catalogue', async () => {
    await harness.navigateByUrl('/lessons/1', LessonDetail);

    const link = harness.routeNativeElement
      ?.querySelector('.back-link');

    expect(link?.getAttribute('href')).toBe('/lessons');
  });

  it('should handle an unavailable lesson', async () => {
    await harness.navigateByUrl('/lessons/999', LessonDetail);

    expect(harness.routeNativeElement?.textContent)
      .toContain('Lesson not found');
  });

  it('should handle backend errors', async () => {
    response$ = throwError(() =>
      new HttpErrorResponse({
        status: 500
      })
    );

    await harness.navigateByUrl('/lessons/1', LessonDetail);

    expect(harness.routeNativeElement?.textContent)
      .toContain('Unable to load lesson. Please try again.');
  });

  it('should handle missing authentication', async () => {
    response$ = throwError(() =>
      new HttpErrorResponse({
        status: 401
      })
    );

    const component = await harness.navigateByUrl(
      '/lessons/1',
      LessonDetail
    );

    expect(component.authenticationRequired()).toBe(true);

    expect(harness.routeNativeElement?.textContent)
      .toContain('Please log in to access this lesson.');
  });
});
