import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Compb } from './compb/compb';
import { Compa } from './compa/compa';
import { CalculatorComponent } from './calculator/calculator';

@Component({
  imports: [CalculatorComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('biblioapp-frontend');
  protected readonly version = '1.0.0';
}
