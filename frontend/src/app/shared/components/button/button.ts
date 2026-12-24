import { Component, input } from '@angular/core';

@Component({
  selector: 'button[appButton]',
  templateUrl: './button.html',
  styleUrl: './button.css',
  host: {
    '[class.secondary]': "variant() === 'secondary'"
  }
})
export class Button {
  variant = input<'primary' | 'secondary'>('primary');
}