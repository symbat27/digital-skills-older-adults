import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Header } from './header';

describe('Header', () => {
  let fixture: ComponentFixture<Header>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(Header);
    fixture.detectChanges();
  });

  it('should display the EasySteps brand', () => {
    expect(fixture.nativeElement.textContent)
      .toContain('EasySteps');
  });

  it('should display three navigation links', () => {
    const links = fixture.nativeElement.querySelectorAll('nav a');

    expect(links.length).toBe(3);
  });

  it('should have accessible navigation', () => {
    const nav = fixture.nativeElement.querySelector('nav');

    expect(nav.getAttribute('aria-label'))
      .toBe('Main navigation');
  });
});