import { Component, computed, effect, inject } from '@angular/core';
import { CategoriaForm } from '../../forms/categoria.form';
import { FormField, FormRoot } from '@angular/forms/signals';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { CategoriaEditStore } from '../../../store/categoria-edit.store';
import { CategoriaStore } from '../../../store/categorias.store';
import { Categoria } from '../../../model/categoria';
import { CategoriaService } from '../../../services/categoria.service';
import { NotificationService } from '../../../services/notification.service';

@Component({
  imports: [
    FormRoot,
    MatInputModule,
    MatFormFieldModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    FormField,
    RouterLink
  ],
  selector: 'app-categoria-edit',
  styleUrl: './categoria-edit.component.css',
  templateUrl: './categoria-edit.component.html',
  providers: [CategoriaForm, CategoriaEditStore]
})
export class CategoriaEditComponent {

  protected readonly categoriaForm = inject(CategoriaForm);
  protected readonly categoriaEditStore = inject(CategoriaEditStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly categoriaService = inject(CategoriaService);
  private readonly categoriaStore = inject(CategoriaStore);
  private readonly notificationService = inject(NotificationService);
  
  private readonly $params = toSignal(this.route.params, {initialValue: {}});
  
  protected $id = computed(()=>{
    const id = this.$params()['id'];
    return id ? Number(id):null;
  });

  protected $idEdit = computed(()=> this.$id() !== null);

  constructor(){
    effect(()=>{
      this.categoriaEditStore.setId(this.$id());
    });

    effect(()=>{
      if(this.categoriaEditStore.categoriaResource.hasValue()){
        this.categoriaForm.patch(this.categoriaEditStore.categoriaResource.value())
      }
    });
  }

  operate(){
    if(this.categoriaForm.isInvalid()) return;

    const isEdit = this.$idEdit();
    const id = this.$id();
    const categoria: Categoria = this.categoriaForm.value();

    const operation$ = isEdit ? this.categoriaService.update(id, categoria) : this.categoriaService.save(categoria);

    operation$.subscribe(()=>{
      this.categoriaStore.reload();
      this.notificationService.notify(isEdit ? 'ACTUALIZADO!!':'CREADO!!');
      this.router.navigate(['pages/categoria']);
    });
  }
}
