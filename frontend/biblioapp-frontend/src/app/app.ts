import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CategoriaComponent } from './pages/categoria/categoria.component';

@Component({
  imports: [CategoriaComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('biblioapp-frontend');
  protected readonly version = '1.0.0';
}
