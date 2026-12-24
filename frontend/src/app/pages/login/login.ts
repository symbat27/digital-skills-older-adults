import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '../../shared/components/button/button';
import { FormField } from '../../shared/components/form-field/form-field';

@Component({
  selector: 'app-login',
  imports: [RouterLink, Button, FormField],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  previewMessage = signal('');

  previewSignIn(event: Event): void {
    event.preventDefault();
    this.previewMessage.set(
      'Sign-in will be available after backend integration.'
    );
  }
}