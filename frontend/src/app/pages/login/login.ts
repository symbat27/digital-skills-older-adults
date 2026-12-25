import { Component, signal, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { finalize } from 'rxjs';

import { Button } from '../../shared/components/button/button';
import { FormField } from '../../shared/components/form-field/form-field';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [RouterLink, ReactiveFormsModule, Button, FormField],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  isSubmitting = signal(false);
  submitError = signal('');

  loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.email
      ]
    }),

    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  });

  errorFor(field: 'email' | 'password'): string {
    const control = this.loginForm.controls[field];

    if (!control.touched || control.valid) {
      return '';
    }

    if (control.hasError('required')) {
      return field === 'email'
        ? 'Please enter your email address.'
        : 'Please enter your password.';
    }

    if (control.hasError('email')) {
      return 'Please enter a valid email address.';
    }

    return '';
  }

  onSubmit(): void {
    if (this.isSubmitting()) {
      return;
    }

    this.submitError.set('');
    this.loginForm.markAllAsTouched();

    if (this.loginForm.invalid) {
      return;
    }

    this.isSubmitting.set(true);

    const values = this.loginForm.getRawValue();

    this.authService.login({
      email: values.email.trim(),
      password: values.password
    }).pipe(
      finalize(() => this.isSubmitting.set(false))
    ).subscribe({
      next: () => {
        void this.router.navigate(['/dashboard']);
      },

      error: (error: HttpErrorResponse) => {
        if (error.status === 401) {
          this.submitError.set(
            'Incorrect email or password. Please try again.'
          );
        } else if (error.status === 400) {
          this.submitError.set(
            'Please check your sign-in details.'
          );
        } else {
          this.submitError.set(
            'Sign-in is unavailable right now. Please try again later.'
          );
        }
      }
    });
  }
}