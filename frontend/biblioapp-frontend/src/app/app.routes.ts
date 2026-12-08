import { Routes } from '@angular/router';
import { ClienteComponent } from './pages/cliente/cliente.component';
import { CategoriaComponent } from './pages/categoria/categoria.component';
import { LibroComponent } from './pages/libro/libro.component';

export const routes: Routes = [
    { path: 'pages/categoria', component: CategoriaComponent },
    { path: 'pages/cliente', component: ClienteComponent },
    { path: 'pages/libro', component: LibroComponent },
];
