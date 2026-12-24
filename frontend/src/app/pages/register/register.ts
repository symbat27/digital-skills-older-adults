import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '../../shared/components/button/button';
import { FormField } from '../../shared/components/form-field/form-field';

@Component({
  selector: 'app-register',
  imports: [RouterLink, Button, FormField],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class Register {
  previewMessage = signal('');

  previewRegister(event: Event): void {
    event.preventDefault();
    this.previewMessage.set(
      'Registration will be available after backend integration.'
    );
  }
}