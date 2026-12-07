import { inject, Service } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { Categoria } from '../model/categoria';

@Service()
//@Injectable({providedIn: 'root'}) // Utilizado en angular antes de 22..
export class CategoriaService {

    url: string = `${environment.HOST}/v1/categorias`;
    private readonly http = inject(HttpClient);

    findAll(){
        return this.http.get<Categoria[]>(this.url);
    }
}
