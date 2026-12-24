import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Button } from './button';

@Component({
  imports: [Button],
  template: `
    <button appButton type="button">Continue</button>
    <button appButton variant="secondary" type="button">
      Previous
    </button>
    <button appButton type="button" disabled>
      Unavailable
    </button>
  `
})
class ButtonTestHost {}

describe('Button', () => {
  let fixture: ComponentFixture<ButtonTestHost>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ButtonTestHost]
    }).compileComponents();

    fixture = TestBed.createComponent(ButtonTestHost);
    fixture.detectChanges();
  });

  it('should display button text', () => {
    const button = fixture.nativeElement.querySelector('button');

    expect(button.textContent).toContain('Continue');
  });

  it('should support the secondary variant', () => {
    const button = fixture.nativeElement
      .querySelector('button.secondary');

    expect(button).not.toBeNull();
  });

  it('should support disabled buttons', () => {
    const button = fixture.nativeElement
      .querySelector('button[disabled]');

    expect(button.disabled).toBe(true);
  });
});