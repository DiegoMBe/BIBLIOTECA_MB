import { Routes } from '@angular/router';
import { ClienteComponent } from './pages/cliente/cliente.component';
import { CategoriaComponent } from './pages/categoria/categoria.component';
import { LibroComponent } from './pages/libro/libro.component';

export const routes: Routes = [
    { path: 'pages/categoria', component: CategoriaComponent },
    { path: 'pages/cliente', component: ClienteComponent },
    { path: 'pages/libro', component: LibroComponent },
    // Carga diferida: con `component` el paquete inicial supera el límite de error de 1 MB
    // { path: 'pages/reserva-wizard', component: ReservaWizardComponent },
    {
        path: 'pages/reserva-wizard',
        loadComponent: () =>
            import('./pages/reserva-wizard/reserva-wizard.component').then(
                (m) => m.ReservaWizardComponent,
            ),
    },
    // Búsqueda de reservas (opción Search del menú), también con carga diferida
    {
        path: 'pages/search',
        loadComponent: () =>
            import('./pages/search/search.component').then((m) => m.SearchComponent),
    },
];
