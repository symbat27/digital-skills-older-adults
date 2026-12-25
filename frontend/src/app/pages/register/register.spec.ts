import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { vi } from 'vitest';

import { Register } from './register';
import { API_BASE_URL } from '../../core/config/api.config';

describe('Register', () => {
  let fixture: ComponentFixture<Register>;
  let component: Register;
  let httpMock: HttpTestingController;

  const url = `${API_BASE_URL}/auth/register`;

  const validPayload = {
    fullName: 'Test User',
    email: 'test@example.com',
    password: 'TestPass123'
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);

    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create the registration page', () => {
    expect(component).toBeTruthy();
  });

  it('should display three required input fields', () => {
    const fields = fixture.nativeElement
      .querySelectorAll('input[required]');

    expect(fields.length).toBe(3);
  });

  it('should reject an empty registration form', () => {
    component.onSubmit();

    expect(component.registrationForm.invalid).toBe(true);

    httpMock.expectNone(url);
  });

  it('should reject an invalid email', () => {
    component.registrationForm.setValue({
      ...validPayload,
      email: 'invalid-email'
    });

    component.onSubmit();

    expect(component.errorFor('email'))
      .toBe('Please enter a valid email address.');

    httpMock.expectNone(url);
  });

  it('should reject a short password', () => {
    component.registrationForm.setValue({
      ...validPayload,
      password: '123'
    });

    component.onSubmit();

    expect(component.errorFor('password'))
      .toBe('Password must contain at least 8 characters.');

    httpMock.expectNone(url);
  });

  it('should reject a whitespace-only name', () => {
    component.registrationForm.setValue({
      ...validPayload,
      fullName: '   '
    });

    component.onSubmit();

    expect(component.errorFor('fullName'))
      .toBe('Please enter your full name.');

    httpMock.expectNone(url);
  });

  it('should register and navigate to assessment', () => {
    const navigate = vi.spyOn(
      TestBed.inject(Router),
      'navigate'
    ).mockResolvedValue(true);

    component.registrationForm.setValue(validPayload);
    component.onSubmit();

    const request = httpMock.expectOne(url);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(validPayload);

    request.flush({
      message: 'Registration successful',
      token: 'mock-token',
      user: {
        id: 1,
        fullName: 'Test User',
        email: 'test@example.com'
      }
    }, {
      status: 201,
      statusText: 'Created'
    });

    expect(navigate).toHaveBeenCalledWith(['/assessment']);
    expect(component.isSubmitting()).toBe(false);
  });

  it('should display an error for a duplicate email', () => {
    component.registrationForm.setValue(validPayload);
    component.onSubmit();

    httpMock.expectOne(url).flush(
      { message: 'Email already registered' },
      { status: 409, statusText: 'Conflict' }
    );

    expect(component.submitError())
      .toBe('This email is already registered. Please sign in.');

    expect(component.isSubmitting()).toBe(false);
  });
});