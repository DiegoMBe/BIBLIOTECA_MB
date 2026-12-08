import { Component, computed, effect, inject, signal } from '@angular/core';
import { CategoriaForm } from '../../forms/categoria.form';
import { FormField, FormRoot } from '@angular/forms/signals';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs';
import { CategoriaEditStore } from '../../../store/categoria-edit.store';
import { Categoria } from '../../../model/categoria';
import { CategoriaService } from '../../../services/categoria.service';

export interface CategoriaDialogData {
  idCategoria: number | null; // null: alta
}

@Component({
  imports: [
    FormRoot,
    MatInputModule,
    MatFormFieldModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    FormField,
    MatDialogModule
  ],
  selector: 'app-categoria-edit',
  styleUrl: './categoria-edit.component.css',
  templateUrl: './categoria-edit.component.html',
  providers: [CategoriaForm, CategoriaEditStore]
})
export class CategoriaEditComponent {

  protected readonly categoriaForm = inject(CategoriaForm);
  protected readonly categoriaEditStore = inject(CategoriaEditStore);
  private readonly categoriaService = inject(CategoriaService);
  private readonly data = inject<CategoriaDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<CategoriaEditComponent, boolean>>(MatDialogRef);

  protected $id = signal<number | null>(this.data.idCategoria);

  protected $idEdit = computed(()=> this.$id() !== null);

  protected readonly $guardando = signal(false);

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
    if(this.categoriaForm.isInvalid() || this.$guardando()) return;

    const isEdit = this.$idEdit();
    const id = this.$id();
    const categoria: Categoria = this.categoriaForm.value();

    const operation$ = isEdit ? this.categoriaService.update(id, categoria) : this.categoriaService.save(categoria);

    // Mientras se guarda no se puede cerrar: el listado no se enteraría del cambio
    this.setGuardando(true);
    operation$.pipe(finalize(()=> this.setGuardando(false))).subscribe(()=>{
      this.dialogRef.close(true);
    });
  }

  private setGuardando(guardando: boolean){
    this.$guardando.set(guardando);
    this.dialogRef.disableClose = guardando;
  }
}
