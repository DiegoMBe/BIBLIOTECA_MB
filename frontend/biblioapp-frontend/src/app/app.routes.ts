import { Routes } from '@angular/router';
import { ClienteComponent } from './pages/cliente/cliente.component';
import { CategoriaComponent } from './pages/categoria/categoria.component';
import { CategoriaEditComponent } from './pages/categoria/categoria-edit/categoria-edit.component';

export const routes: Routes = [
    { path: 'pages/categoria', component: CategoriaComponent, children: [
        { path: 'new', component: CategoriaEditComponent},
        { path: 'edit/:id', component: CategoriaEditComponent},
    ]},
    { path: 'pages/cliente', component: ClienteComponent},
];
