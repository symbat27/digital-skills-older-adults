
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, Subject, of, throwError } from 'rxjs';

import { Lessons } from './lessons';
import { LessonService } from '../../core/services/lesson.service';

import {
  LessonCatalogueResponse,
  LessonFilters
} from '../../core/models/lesson.models';

describe('Lessons', () => {
  let component: Lessons;
  let fixture: ComponentFixture<Lessons>;

  let requests: LessonFilters[];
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
    requests = [];
    response$ = of(sampleResponse);

    await TestBed.configureTestingModule({
      imports: [Lessons],
      providers: [
        provideRouter([]),
        {
          provide: LessonService,
          useValue: {
            getLessons: (filters: LessonFilters = {}) => {
              requests.push({ ...filters });
              return response$;
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Lessons);
    component = fixture.componentInstance;
  });

  it('should create the lessons component', () => {
    expect(component).toBeTruthy();
  });

  it('should load lessons on initialization', () => {
    fixture.detectChanges();

    expect(requests.length).toBe(1);
    expect(requests[0]).toEqual({});
    expect(component.lessons().length).toBe(2);
  });

  it('should display lesson cards with their information', () => {
    fixture.detectChanges();

    const cards = fixture.nativeElement
      .querySelectorAll('.lesson-card');

    expect(cards.length).toBe(2);

    expect(cards[0].textContent)
      .toContain('Internet Essentials');

    expect(cards[0].textContent)
      .toContain('Learn how to browse the internet safely.');

    expect(cards[0].textContent)
      .toContain('Beginner');

    expect(cards[1].textContent)
      .toContain('Online Services');

    expect(cards[1].textContent)
      .toContain('Intermediate');
  });

  it('should display available categories', () => {
    fixture.detectChanges();

    expect(component.categories()).toEqual([
      'internet-essentials',
      'online-services'
    ]);

    const select = fixture.nativeElement
      .querySelector('#category-filter');

    expect(select.options.length).toBe(3);
    expect(select.textContent).toContain('Internet Essentials');
    expect(select.textContent).toContain('Online Services');
  });

  it('should display a loading state', () => {
    const pending = new Subject<LessonCatalogueResponse>();

    response$ = pending.asObservable();

    fixture.detectChanges();

    expect(component.loading()).toBe(true);

    expect(fixture.nativeElement.textContent)
      .toContain('Loading lessons...');

    pending.next(sampleResponse);
    pending.complete();

    fixture.detectChanges();

    expect(component.loading()).toBe(false);

    expect(fixture.nativeElement
      .querySelectorAll('.lesson-card').length).toBe(2);
  });

  it('should apply a category filter', () => {
    fixture.detectChanges();

    response$ = of({
      lessons: [sampleResponse.lessons[0]]
    });

    const select = fixture.nativeElement
      .querySelector('#category-filter');

    select.value = 'internet-essentials';
    select.dispatchEvent(new Event('change'));

    fixture.detectChanges();

    expect(component.selectedCategory())
      .toBe('internet-essentials');

    expect(requests[requests.length - 1]).toEqual({
      category: 'internet-essentials'
    });

    expect(component.lessons().length).toBe(1);

    expect(component.categories().length).toBe(2);
  });

  it('should apply a difficulty filter', () => {
    fixture.detectChanges();

    response$ = of({
      lessons: [sampleResponse.lessons[0]]
    });

    const select = fixture.nativeElement
      .querySelector('#difficulty-filter');

    select.value = 'beginner';
    select.dispatchEvent(new Event('change'));

    fixture.detectChanges();

    expect(component.selectedDifficulty())
      .toBe('beginner');

    expect(requests[requests.length - 1]).toEqual({
      difficulty: 'beginner'
    });

    expect(component.lessons().length).toBe(1);
  });

  it('should apply combined filters', () => {
    fixture.detectChanges();

    response$ = of({
      lessons: [sampleResponse.lessons[0]]
    });

    component.selectCategory('internet-essentials');
    component.selectDifficulty('beginner');

    fixture.detectChanges();

    expect(requests[requests.length - 1]).toEqual({
      category: 'internet-essentials',
      difficulty: 'beginner'
    });

    expect(component.lessons().length).toBe(1);
  });

  it('should reset selected filters', () => {
    fixture.detectChanges();

    component.selectCategory('internet-essentials');
    component.selectDifficulty('beginner');

    fixture.detectChanges();

    const resetButton = fixture.nativeElement
      .querySelector('.filters .secondary-button');

    resetButton.click();

    fixture.detectChanges();

    expect(component.selectedCategory()).toBe('');
    expect(component.selectedDifficulty()).toBe('');

    expect(requests[requests.length - 1]).toEqual({});

    expect(component.lessons().length).toBe(2);
    expect(resetButton.disabled).toBe(true);
  });

  it('should display an empty state when no lessons match', () => {
    response$ = of({ lessons: [] });

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('No lessons found');

    expect(fixture.nativeElement
      .querySelectorAll('.lesson-card').length).toBe(0);
  });

  it('should display a backend error message', () => {
    response$ = throwError(() =>
      new HttpErrorResponse({
        status: 500,
        statusText: 'Internal Server Error'
      })
    );

    fixture.detectChanges();

    expect(component.loading()).toBe(false);

    expect(fixture.nativeElement.textContent)
      .toContain('Unable to load lessons. Please try again.');

    expect(fixture.nativeElement
      .querySelector('.error-state')).toBeTruthy();
  });

  it('should retry a failed request', () => {
    response$ = throwError(() =>
      new HttpErrorResponse({
        status: 500
      })
    );

    fixture.detectChanges();

    response$ = of(sampleResponse);

    const retryButton = fixture.nativeElement
      .querySelector('.error-state button');

    retryButton.click();

    fixture.detectChanges();

    expect(requests.length).toBe(2);
    expect(component.error()).toBeNull();
    expect(component.lessons().length).toBe(2);
  });

  it('should handle unauthorized users', () => {
    response$ = throwError(() =>
      new HttpErrorResponse({
        status: 401,
        statusText: 'Unauthorized'
      })
    );

    fixture.detectChanges();

    expect(component.authenticationRequired()).toBe(true);

    expect(fixture.nativeElement.textContent)
      .toContain('Please log in to access the learning catalogue.');

    const loginLink = fixture.nativeElement
      .querySelector('.error-state a');

    expect(loginLink.getAttribute('href')).toBe('/login');
  });

  it('should provide links to individual lesson details', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    const links = fixture.nativeElement
      .querySelectorAll('.lesson-card a');

    expect(links.length).toBe(2);

    expect(links[0].getAttribute('href'))
      .toBe('/lessons/1');

    expect(links[1].getAttribute('href'))
      .toBe('/lessons/2');
  });

  it('should ignore outdated lesson requests', () => {
    const firstRequest = new Subject<LessonCatalogueResponse>();

    response$ = firstRequest.asObservable();

    fixture.detectChanges();

    response$ = of({
      lessons: [sampleResponse.lessons[1]]
    });

    component.selectCategory('online-services');

    firstRequest.next(sampleResponse);
    firstRequest.complete();

    fixture.detectChanges();

    expect(component.lessons().length).toBe(1);
    expect(component.lessons()[0].id).toBe(2);
  });
});
