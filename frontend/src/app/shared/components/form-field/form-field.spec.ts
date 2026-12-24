import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormField } from './form-field';

@Component({
  imports: [FormField],
  template: `
    <app-form-field
      label="Email address"
      fieldId="test-email"
      error="Enter a valid email address">

      <input
        id="test-email"
        type="email"
        aria-describedby="test-email-error" />

    </app-form-field>
  `
})
class FormFieldTestHost {}

describe('FormField', () => {
  let fixture: ComponentFixture<FormFieldTestHost>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormFieldTestHost]
    }).compileComponents();

    fixture = TestBed.createComponent(FormFieldTestHost);
    fixture.detectChanges();
  });

  it('should display the field label', () => {
    const label = fixture.nativeElement.querySelector('label');

    expect(label.textContent).toContain('Email address');
  });

  it('should associate the label with its input', () => {
    const label = fixture.nativeElement.querySelector('label');
    const input = fixture.nativeElement.querySelector('input');

    expect(label.getAttribute('for')).toBe(input.id);
  });

  it('should display an accessible error message', () => {
    const error = fixture.nativeElement
      .querySelector('[role="alert"]');

    expect(error.textContent)
      .toContain('Enter a valid email address');

    expect(error.id).toBe('test-email-error');
  });
});