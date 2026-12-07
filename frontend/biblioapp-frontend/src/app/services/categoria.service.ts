import { inject, Service } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { Categoria } from '../model/categoria';
import { GenericService } from './generic.service';

@Service()
//@Injectable({providedIn: 'root'}) // Utilizado en angular antes de 22..
export class CategoriaService extends GenericService<Categoria>{

    protected override url: string = `${environment.HOST}/v1/categorias`;
    //private readonly http = inject(HttpClient);

    /*findAll(){
        return this.http.get<Categoria[]>(this.url);
    }

    findById(id: number){
        return this.http.get<Categoria>(`${this.url}/${id}`);
    }

    save(categoria: Categoria){
        return this.http.post(this.url, categoria);
    }

    update(id: number, categoria: Categoria){
        return this.http.put(`${this.url}/${id}`, categoria);
    }

    delete(id: number){
        return this.http.delete(`${this.url}/${id}`);
    }*/
}
