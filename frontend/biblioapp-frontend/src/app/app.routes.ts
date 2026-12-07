import { Routes } from '@angular/router';
import { ClienteComponent } from './pages/cliente/cliente.component';
import { CategoriaComponent } from './pages/categoria/categoria.component';
import { CategoriaEditComponent } from './pages/categoria/categoria-edit/categoria-edit.component';
import { ClienteEditComponent } from './pages/cliente/cliente-edit/cliente-edit.component';
import { LibroComponent } from './pages/libro/libro.component';
import { LibroEditComponent } from './pages/libro/libro-edit/libro-edit.component';

export const routes: Routes = [
    { path: 'pages/categoria', component: CategoriaComponent, children: [
        { path: 'new', component: CategoriaEditComponent},
        { path: 'edit/:id', component: CategoriaEditComponent},
    ]},
    { path: 'pages/cliente', component: ClienteComponent, children: [
        { path: 'new', component: ClienteEditComponent},
        { path: 'edit/:id', component: ClienteEditComponent},
    ]},
    { path: 'pages/libro', component: LibroComponent, children: [
        { path: 'new', component: LibroEditComponent},
        { path: 'edit/:id', component: LibroEditComponent},
    ]},
];
