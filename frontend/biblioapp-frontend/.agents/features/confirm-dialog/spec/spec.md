# Componente de diálogo de confirmación

|             |                                               |
| ----------- | --------------------------------------------- |
| **Estado**  | Aprobado                                      |
| **Fecha**   | 07-12-2026                                    |
| **Alcance** | `src/app/shared/components`, `pages/categoria` |
| **Afecta**  | `ConfirmDialogComponent`, `CategoriaComponent` |

> Especificación de un diálogo de confirmación reutilizable con Angular Material, usado primero al eliminar categorías.

---

# Parte 1 — Especificación

*Escrita antes de la implementación.*

## Problema

En `CategoriaComponent`, el botón **Delete** de la tabla llama a `delete(idCategoria)` y elimina el registro de inmediato: un clic por error borra la categoría sin posibilidad de cancelar. Las próximas pantallas con borrado tendrán la misma necesidad, y repetir el diálogo en cada una duplicaría código y daría un comportamiento inconsistente.

## Objetivo

Crear un diálogo reutilizable que pida confirmación y devuelva la decisión del usuario a quien lo abrió, y usarlo antes de eliminar una categoría.

## Alcance

Incluye:

* Componente reutilizable en `src/app/shared/components/confirm-dialog` (la carpeta `shared/` todavía no existe).
* Apertura con `MatDialog` de Angular Material.
* Resultado `true` al confirmar y `false` al cancelar.
* Integración en `CategoriaComponent.delete()`.

No incluye:

* Títulos o mensajes personalizables.
* Textos de botones personalizables.
* Iconos o ilustraciones.
* Internacionalización (i18n).
* Estilos propios del componente.
* Manejo de errores de la petición de borrado.
* Traducir o cambiar los botones y textos que ya tiene la pantalla de categorías.

## Decisiones

**Componente standalone, sin declararlo.**
Es el valor por defecto en Angular 22: no se escribe `standalone: true` ni `changeDetection`.

**Plantilla en línea.**
El componente es pequeño y así queda en un solo archivo.

**Nombre `confirm-dialog.component.ts` y clase `ConfirmDialogComponent`.**
Sigue la convención del proyecto (`categoria.component.ts`, `CategoriaComponent`).

**`MatDialogRef` se obtiene con `inject()`.**
Igual que el resto de dependencias del proyecto; no se inyecta por constructor.

**Textos fijos en español: título «Confirmar eliminación», mensaje «¿Está seguro de eliminar este registro?», botones «Cancelar» y «Eliminar».**
El mensaje es genérico para que sirva en cualquier pantalla.

**Los botones usan la apariencia por defecto de Material.**
No se reutiliza la clase global `cancel-button`: su texto blanco sobre `red` tiene un contraste de 4:1, por debajo del mínimo AA (4.5:1).

**El botón «Eliminar» lleva `cdkFocusInitial`.**
El foco del teclado queda en la acción principal al abrir el diálogo. Como consecuencia, pulsar Enter confirma el borrado.

**Solo se borra si el resultado es `true`.**
Al cerrar con Escape o con un clic fuera del diálogo, `afterClosed()` emite `undefined`, no `false`.

## Contrato

El componente no tiene entradas ni salidas (`input()` / `output()`).

| Acción del usuario               | Resultado de `afterClosed()` |
| -------------------------------- | ---------------------------- |
| Clic en **Eliminar**             | `true`                       |
| Clic en **Cancelar**             | `false`                      |
| Tecla Escape o clic fuera        | `undefined`                  |

Quien lo usa lo abre con `MatDialog` y trata como cancelación todo lo que no sea `true`.

## Implementación esperada

```text
src/app/
├── shared/
│   └── components/
│       └── confirm-dialog/
│           └── confirm-dialog.component.ts   (nuevo)
└── pages/
    └── categoria/
        └── categoria.component.ts            (modificado)
```

### `ConfirmDialogComponent`

* Selector `app-confirm-dialog`.
* Imports: `MatDialogModule` y `MatButtonModule`.
* Plantilla en línea con `mat-dialog-title`, `mat-dialog-content` y `mat-dialog-actions`.
* `MatDialogRef<ConfirmDialogComponent, boolean>` inyectado con `inject()`.
* Método `onNoClick()` que cierra el diálogo con `false`, usado por el botón «Cancelar».
* Botón «Eliminar» con `[mat-dialog-close]="true"` y `cdkFocusInitial`.

### `CategoriaComponent`

* Inyectar `MatDialog` con `inject()`.
* `delete(idCategoria)` abre el diálogo y encadena el borrado solo si se confirma. La plantilla HTML no cambia.
* Se mantiene lo que ocurre después de borrar: `categoriaStore.reload()` y la notificación `ELIMINADO!!`.

```ts
delete(idCategoria: number) {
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
```

## Criterios de aceptación

* [x] El componente existe en `src/app/shared/components/confirm-dialog`, con selector `app-confirm-dialog`.
* [ ] Al pulsar **Delete** en la tabla de categorías se abre el diálogo y todavía no se envía ninguna petición.
* [ ] **Eliminar** cierra el diálogo, borra la categoría, recarga la tabla y muestra `ELIMINADO!!`.
* [ ] **Cancelar**, Escape y el clic fuera cierran el diálogo sin enviar la petición `DELETE`.
* [ ] Al abrir el diálogo, el foco está en **Eliminar**; al cerrarlo, vuelve al botón que lo abrió (si la fila sigue existiendo).
* [ ] El diálogo pasa las comprobaciones de AXE y cumple el contraste WCAG AA.
* [x] `npm run build` termina sin errores.

## Pendiente

* Probar en el navegador, con el backend en marcha, los criterios sin marcar. La apertura sin petición, la confirmación, las tres formas de cancelar y el foco pasaron en una prueba temporal con jsdom y HTTP simulado (no quedó en el repositorio).
* AXE y el contraste WCAG AA no se comprobaron.
* El build avisa que el paquete inicial supera el presupuesto de 500 kB (898.74 kB; antes de esta feature, 866.91 kB). El límite de error es 1 MB.
