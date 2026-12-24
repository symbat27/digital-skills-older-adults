import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Login } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
  });

  it('should create the login page', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should display required email and password fields', () => {
    const element = fixture.nativeElement;

    const email = element.querySelector('input[type="email"]');
    const password = element.querySelector('input[type="password"]');

    expect(email.required).toBe(true);
    expect(password.required).toBe(true);
  });

  it('should display a sign-in button', () => {
    const button = fixture.nativeElement
      .querySelector('button[type="submit"]');

    expect(button.textContent).toContain('Sign in');
  });
});