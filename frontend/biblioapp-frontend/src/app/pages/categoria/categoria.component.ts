import { Component, inject, signal } from '@angular/core';
import { CategoriaService } from '../../services/categoria.service';
import { Categoria } from '../../model/categoria';
import { toSignal } from '@angular/core/rxjs-interop';
import { CategoriaStore } from '../../store/categorias.store';

@Component({
  imports: [],
  selector: 'app-categoria',
  styleUrl: './categoria.component.css',
  templateUrl: './categoria.component.html',
})
export class CategoriaComponent {

  private readonly categoriaService = inject(CategoriaService);
  //protected categorias: Categoria[] = [];
  //protected categorias = signal<Categoria[]>([]);
  //protected $categorias = toSignal(this.categoriaService.findAll(), {initialValue:[]});
  private readonly categoriaStore = inject(CategoriaStore);
  protected $categorias = this.categoriaStore.$categorias;

  /*ngOnInit(): void{
    this.categoriaService.findAll().subscribe(data => {
      //console.log(data);
      //this.categorias = data
      this.categorias.set(data);
    });
  }*/
}
