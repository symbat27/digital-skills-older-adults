import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { vi } from 'vitest';

import { Login } from './login';
import { API_BASE_URL } from '../../core/config/api.config';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let component: Login;
  let httpMock: HttpTestingController;

  const url = `${API_BASE_URL}/auth/login`;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);

    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create the login page', () => {
    expect(component).toBeTruthy();
  });

  it('should display two required input fields', () => {
    const fields = fixture.nativeElement
      .querySelectorAll('input[required]');

    expect(fields.length).toBe(2);
  });

  it('should reject an empty form', () => {
    component.onSubmit();

    expect(component.loginForm.invalid).toBe(true);
    expect(component.errorFor('email')).not.toBe('');
    expect(component.errorFor('password')).not.toBe('');

    httpMock.expectNone(url);
  });

  it('should reject an invalid email', () => {
    component.loginForm.setValue({
      email: 'invalid-email',
      password: 'TestPass123'
    });

    component.onSubmit();

    expect(component.errorFor('email'))
      .toBe('Please enter a valid email address.');

    httpMock.expectNone(url);
  });

  it('should log in and navigate to dashboard', () => {
    const navigate = vi.spyOn(
      TestBed.inject(Router),
      'navigate'
    ).mockResolvedValue(true);

    const payload = {
      email: 'test@example.com',
      password: 'TestPass123'
    };

    component.loginForm.setValue(payload);
    component.onSubmit();

    expect(component.isSubmitting()).toBe(true);

    const request = httpMock.expectOne(url);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);

    request.flush({
      message: 'Login successful',
      token: 'mock-token',
      user: {
        id: 1,
        fullName: 'Test User',
        email: 'test@example.com'
      }
    });

    expect(navigate).toHaveBeenCalledWith(['/dashboard']);
    expect(component.isSubmitting()).toBe(false);
  });

  it('should display an error for invalid credentials', () => {
    component.loginForm.setValue({
      email: 'test@example.com',
      password: 'WrongPassword'
    });

    component.onSubmit();

    httpMock.expectOne(url).flush(
      { message: 'Invalid credentials' },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(component.submitError())
      .toBe('Incorrect email or password. Please try again.');

    expect(component.isSubmitting()).toBe(false);
  });

  it('should handle a server error', () => {
    component.loginForm.setValue({
      email: 'test@example.com',
      password: 'TestPass123'
    });

    component.onSubmit();

    httpMock.expectOne(url).flush(
      { message: 'Server error' },
      { status: 500, statusText: 'Internal Server Error' }
    );

    expect(component.submitError()).toContain('unavailable');
    expect(component.isSubmitting()).toBe(false);
  });
});