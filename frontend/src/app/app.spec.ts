import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('Application routing', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();
  });

  const pages = [
    ['/login', 'Welcome back'],
    ['/register', 'Welcome to EasySteps'],
    ['/assessment', 'Initial skills assessment'],
    ['/dashboard', 'Your learning dashboard'],
    ['/lessons', 'lessons works!'],
    ['/progress', 'progress works!']
  ];

  for (const [path, expectedText] of pages) {
    it(`should open ${path}`, async () => {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl(path);

      expect(harness.routeNativeElement?.textContent)
        .toContain(expectedText);
    });
  }

  it('should redirect the root path to login', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/');

    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('should redirect unknown routes to login', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/unknown');

    expect(TestBed.inject(Router).url).toBe('/login');
  });
});