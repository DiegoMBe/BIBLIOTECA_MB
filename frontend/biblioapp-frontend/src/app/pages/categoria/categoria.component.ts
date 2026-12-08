import { Component, effect, inject, signal, viewChild } from '@angular/core';
import { CategoriaService } from '../../services/categoria.service';
//import { Categoria } from '../../model/categoria';
//import { toSignal } from '@angular/core/rxjs-interop';
import { CategoriaStore } from '../../store/categorias.store';
import {MatTableDataSource, MatTableModule} from '@angular/material/table';
import { Categoria } from '../../model/categoria';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatIconModule } from '@angular/material/icon';
import { NotificationService } from '../../services/notification.service';
import {MatSnackBar, MatSnackBarModule} from '@angular/material/snack-bar';
import { filter, switchMap } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { CategoriaDialogData, CategoriaEditComponent } from './categoria-edit/categoria-edit.component';

@Component({
  imports: [
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatPaginatorModule,
    MatSortModule,
    MatIconModule,
    MatSnackBarModule
],
  providers: [CategoriaStore],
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
  private readonly notificationService = inject(NotificationService);
  private readonly dialog = inject(MatDialog);

  protected $categorias = this.categoriaStore.$categorias;
  protected dataSource = new MatTableDataSource<Categoria>();
  protected displayedColumns: string[] = ['idCategoria','nombreCategoria','descripcionCategoria','estadoCategoria','actions'];
  protected readonly $paginator = viewChild(MatPaginator);
  protected readonly $sort = viewChild(MatSort);
  private snackBar = inject(MatSnackBar);

  constructor(){
    this.setupTableEffect();
    this.setupNotificationEffect();
  }

  private setupTableEffect(){
    effect(() => {
      const data = this.$categorias();
      const p = this.$paginator();
      const s = this.$sort();

      this.dataSource.data = data;
      this.dataSource.paginator = p;
      this.dataSource.sort = s;
    });
  }

  private setupNotificationEffect(){
    effect(()=>{
      const message = this.notificationService.$message();
      if(message){
        this.snackBar.open(message, 'INFO', {duration: 3000, horizontalPosition: 'right', verticalPosition: 'top'});
        this.notificationService.clear();
      }
    });
  }

  openDialog(idCategoria: number | null = null) {
    this.dialog
      .open<CategoriaEditComponent, CategoriaDialogData, boolean>(CategoriaEditComponent, {
        data: { idCategoria },
        width: '520px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .pipe(filter((guardado) => guardado === true))
      .subscribe(() => {
        this.categoriaStore.reload();
        this.notificationService.notify(idCategoria !== null ? 'ACTUALIZADO!!' : 'CREADO!!');
      });
  }

  delete(idCategoria: number){
    this.dialog
      .open(ConfirmDialogComponent)
      .afterClosed()
      .pipe(
        filter((confirmado) => confirmado === true),
        switchMap(() => this.categoriaService.delete(idCategoria)),
      )
      .subscribe(() => {
        this.categoriaStore.reload();
        this.notificationService.notify('ELIMINADO!!');
      });
  }

  /*constructor(){
    effect(() => {
      const data = this.$categorias();
      const p = this.$paginator();
      const s = this.$sort();

      this.dataSource.data = data;
      this.dataSource.paginator = p;
      this.dataSource.sort = s;
    });

    effect(()=>{
      const message = this.notificationService.$message();
      if(message){
        this.snackBar.open(message, 'INFO', {duration: 3000, horizontalPosition: 'right', verticalPosition: 'top'});
        this.notificationService.clear();
      }
    });
  }*/

  /*ngOnInit(): void{
    this.categoriaService.findAll().subscribe(data => {
      console.log(data);
      this.dataSource = new MatTableDataSource(data)
    });
  }*/

  /*ngOnInit(): void{
    this.categoriaService.findAll().subscribe(data => {
      //console.log(data);
      //this.categorias = data
      this.categorias.set(data);
    });
  }*/

  applyFilter(e: any){
    const filterValue = e.target.value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }
}
