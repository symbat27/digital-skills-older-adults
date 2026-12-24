import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

describe('Application routing', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter(routes)]
    }).compileComponents();
  });

  it('should open the login page', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/login');

    expect(harness.routeNativeElement?.textContent)
      .toContain('login works!');
  });

  it('should open the registration page', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/register');

    expect(harness.routeNativeElement?.textContent)
      .toContain('register works!');
  });

  it('should open the assessment page', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/assessment');

    expect(harness.routeNativeElement?.textContent)
      .toContain('assessment works!');
  });

  it('should open the dashboard page', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/dashboard');

    expect(harness.routeNativeElement?.textContent)
      .toContain('dashboard works!');
  });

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