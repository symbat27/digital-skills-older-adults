import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { Button } from '../../shared/components/button/button';
import { FormField } from '../../shared/components/form-field/form-field';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-register',
  imports: [RouterLink, ReactiveFormsModule, Button, FormField],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class Register {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  
  isSubmitting = signal(false);
  submitError = signal('');

  registrationForm = new FormGroup({
    fullName: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/\S/)
      ]
    }),

    email: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.email
      ]
    }),

    password: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(8)
      ]
    })
  });

  errorFor(field: 'fullName' | 'email' | 'password'): string {
    const control = this.registrationForm.controls[field];

    if (!control.touched || control.valid) {
      return '';
    }

    if (field === 'fullName') {
      return 'Please enter your full name.';
    }

    if (control.hasError('required')) {
      return field === 'email'
        ? 'Please enter your email address.'
        : 'Please enter your password.';
    }

    if (control.hasError('email')) {
      return 'Please enter a valid email address.';
    }

    if (control.hasError('minlength')) {
      return 'Password must contain at least 8 characters.';
    }

    return '';
  }

  onSubmit(): void {
  if (this.isSubmitting()) {
    return;
  }

  this.submitError.set('');
  this.registrationForm.markAllAsTouched();

  if (this.registrationForm.invalid) {
    return;
  }

  this.isSubmitting.set(true);

  const values = this.registrationForm.getRawValue();

  this.authService.register({
    fullName: values.fullName.trim(),
    email: values.email.trim(),
    password: values.password
  }).pipe(
    finalize(() => this.isSubmitting.set(false))
  ).subscribe({
    next: () => {
      void this.router.navigate(['/assessment']);
    },

    error: (error: HttpErrorResponse) => {
      if (error.status === 409) {
        this.submitError.set(
          'This email is already registered. Please sign in.'
        );
      } else if (error.status === 400) {
        this.submitError.set(
          'Please check your registration details.'
        );
      } else {
        this.submitError.set(
          'Registration is unavailable right now. Please try again later.'
        );
      }
    }
  });
}
}