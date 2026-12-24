import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Register } from './register';

describe('Register', () => {
  let fixture: ComponentFixture<Register>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    fixture.detectChanges();
  });

  it('should create the registration page', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should display three required input fields', () => {
    const fields = fixture.nativeElement
      .querySelectorAll('input[required]');

    expect(fields.length).toBe(3);
  });

  it('should display a create account button', () => {
    const button = fixture.nativeElement
      .querySelector('button[type="submit"]');

    expect(button.textContent).toContain('Create account');
  });
});