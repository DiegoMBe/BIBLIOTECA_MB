# Alta y edición en diálogos — `MatDialog` en los CRUD existentes

| | |
| --- | --- |
| **Estado** | Implementado y probado |
| **Fecha** | 2026-12-07 |
| **Alcance** | `frontend/biblioapp-frontend` |
| **Afecta** | `pages/categoria`, `pages/cliente`, `pages/libro`, `app.routes.ts` y el `AGENTS.md` del frontend |
| **Referencia** | `shared/components/confirm-dialog/confirm-dialog.component.ts` (uso actual de `MatDialog`) y el método `delete()` de cada listado |

> La Parte 1 es la especificación. La Parte 2 se completa al implementar.

---

# Parte 1 — Especificación

## Problema

El formulario de alta y edición de categorías, clientes y libros es una ruta hija (`new` y `edit/:id`) que se pinta en un `<router-outlet>` colocado encima de la tabla. El formulario empuja el listado hacia abajo y la URL cambia para algo que en realidad es una acción modal.

## Objetivo

Mostrar el formulario de alta y edición en un `MatDialog` abierto desde el listado. Los campos, las validaciones, el formato del ISBN, el selector de categoría y la subida de la portada siguen funcionando como ahora: cambia el contenedor.

Entregables:

1. Los 3 componentes de edición convertidos en contenido de diálogo.
2. Los 3 listados abriendo ese diálogo.
3. Las rutas y la documentación actualizadas.

## Alcance

Dentro:

* `CategoriaEditComponent`, `ClienteEditComponent` y `LibroEditComponent` pasan a ser contenido de diálogo.
* El botón flotante de cada listado abre el diálogo vacío y el botón "Edit" de cada fila lo abre con el registro cargado.
* Se eliminan las 6 rutas hijas (`new` y `edit/:id` de cada CRUD) y los 3 `<router-outlet>` de los listados.
* Tras guardar, el listado se recarga y muestra el aviso.
* Mientras se guarda, el diálogo no se puede cerrar ni reenviar.

Fuera:

* Backend: sin cambios.
* Modelos, servicios, stores, formularios, `NotificationService` y `ConfirmDialogComponent`: se reutilizan sin modificarlos.
* Manejo de errores nuevo: cada formulario conserva el que tiene hoy.
* Eliminación de registros: `delete()` no cambia.
* Traducir o renombrar etiquetas existentes.

## Reglas

**El diálogo no recarga el listado ni avisa del éxito: se cierra con `true` y lo hace el listado.**
`MatDialog` crea el diálogo desde el inyector raíz, así que no alcanza los stores que el listado declara en sus `providers`.

**El id llega por `MAT_DIALOG_DATA`**, no por parámetros de ruta. `null` significa alta.

**Cada diálogo estrena formulario.** Los `providers` (`<Recurso>Form` y `<Recurso>EditStore`) se quedan en el componente de edición, así que cada `open()` crea instancias nuevas.

**El diálogo de libro declara además `CategoriaStore`** en sus `providers`: hoy lo toma del listado y dentro del diálogo no lo alcanza. El listado conserva el suyo para la columna "Categoría".

**Los componentes mantienen su nombre y ubicación** (`pages/<recurso>/<recurso>-edit/`), para que el cambio sea pequeño.

**No se puede cerrar mientras se guarda.** Si se cerrara con la petición en curso, el registro se guardaría y el listado no se enteraría. En los 3 formularios:

* un signal `$guardando` (libro ya lo tiene);
* `operate()` no hace nada si el formulario es inválido o ya se está guardando;
* al empezar: `$guardando.set(true)` y `dialogRef.disableClose = true`;
* al terminar, con éxito o error (`finalize`): ambos vuelven a `false`;
* OK y Cancelar se deshabilitan mientras `$guardando()` es `true`.

**El resto del tiempo, Esc y el clic fuera cierran el diálogo** (comportamiento por defecto de Material). Lo escrito se descarta.

**Los errores dejan el diálogo abierto** con los datos escritos. Los avisos que ya existen (`409` en cliente; `400`, `409`, `500` y red en libro) los muestra el listado, que sigue montado detrás.

**Se conservan los comentarios didácticos y el código comentado.** Solo se reemplaza el comentario que explica el reinicio de `$file` al cambiar de libro, porque deja de ser cierto.

Se siguen las convenciones del `AGENTS.md` del frontend: `inject()`, signals con prefijo `$` y accesibilidad WCAG AA.

## Componentes

Rutas relativas a `frontend/biblioapp-frontend/src/app/`.

| Recurso | Componente de edición | Dato del diálogo | Títulos | `aria-label` del botón flotante |
| --- | --- | --- | --- | --- |
| Categoría | `CategoriaEditComponent` | `CategoriaDialogData { idCategoria: number \| null }` | "Nueva categoría" / "Editar categoría" | "Nueva categoría" (hoy no tiene) |
| Cliente | `ClienteEditComponent` | `ClienteDialogData { idCliente: number \| null }` | "Nuevo cliente" / "Editar cliente" | "Nuevo cliente" |
| Libro | `LibroEditComponent` | `LibroDialogData { idLibro: number \| null }` | "Nuevo libro" / "Editar libro" | "Nuevo libro" |

### Componente de edición (`.ts`), en los 3

* Exportar la interfaz del dato del diálogo.
* Inyectar `MAT_DIALOG_DATA` (con ese tipo) y `MatDialogRef<<Recurso>EditComponent, boolean>`.
* Quitar `ActivatedRoute`, `Router`, `RouterLink`, `toSignal`, `$params` y la inyección del store del listado (`<Recurso>Store`).
* `$id = signal<number | null>(data.<id>)`; `$idEdit` se mantiene como `computed`.
* Mantener los efectos actuales: `setId(...)` y `patch(...)` cuando el recurso tiene valor.
* `operate()`: las mismas llamadas a `save` / `update`. Al tener éxito solo llama a `dialogRef.close(true)`.
* `NotificationService` se quita en categoría; en cliente y libro se mantiene para los avisos de error.
* Agregar `MatDialogModule` a `imports`.

Solo en libro:

* Agregar `CategoriaStore` a `providers`.
* `$file` y `$fileError` pasan de `linkedSignal` a `signal`, porque cada diálogo es una instancia nueva.
* Se mantienen sin cambios `$categorias`, `$preview`, `onIsbnInput`, `onFileSelected` y la validación de la portada.

### Plantilla de edición (`.html`), en los 3

`<form [formRoot]="..." (submit)="operate()">` envuelve:

* `<h2 mat-dialog-title>` con el título según `$idEdit()`;
* `<mat-dialog-content class="example-container">` con todos los campos actuales, sin cambios;
* `<mat-dialog-actions align="end">` con Cancelar (`type="button"`, `[mat-dialog-close]="false"`) y después OK (`type="submit"`), conservando iconos y clases.

La condición `[disabled]` de OK conserva lo que ya valida cada formulario y agrega `$guardando()`.

El CSS se toca solo si hace falta para que el contenido se vea bien dentro del diálogo.

### Listados (`.ts` y `.html`)

* Agregar `openDialog(id: number | null = null)`. Ejemplo con libro:

  ```ts
  openDialog(idLibro: number | null = null) {
    this.dialog
      .open<LibroEditComponent, LibroDialogData, boolean>(LibroEditComponent, {
        data: { idLibro },
        width: '520px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .pipe(filter((guardado) => guardado === true))
      .subscribe(() => {
        this.libroStore.reload();
        this.notificationService.notify(idLibro !== null ? 'ACTUALIZADO!!' : 'CREADO!!');
      });
  }
  ```

* Botón "Edit": `(click)="openDialog(row.<id>)"` en lugar de `[routerLink]`.
* Botón flotante: `(click)="openDialog()"` en lugar de `routerLink`.
* Quitar `<router-outlet>`, y `RouterOutlet` y `RouterLink` de `imports`.

### Rutas y documentación

* `app.routes.ts`: `pages/categoria`, `pages/cliente` y `pages/libro` sin `children`. Quitar los 3 imports de los componentes de edición.
* `AGENTS.md` del frontend: la referencia de un CRUD pasa a ser listado más diálogo de alta y edición, en lugar de ruta hija.

## Criterios de aceptación

En categoría, cliente y libro:

* [x] El botón flotante abre un diálogo vacío con el título de alta. — _Vitest, HTTP simulado._
* [x] "Edit" abre el diálogo con el título de edición y el registro cargado (en libro, también la categoría y la portada actual). — _Vitest, HTTP simulado._
* [x] OK guarda, cierra el diálogo, recarga el listado y muestra "CREADO!!" o "ACTUALIZADO!!". — _Vitest, HTTP simulado: se comprobó la petición enviada, no el guardado real._
* [x] Cancelar, Esc o un clic fuera cierran sin guardar, recargar ni avisar. — _Vitest y Edge sin interfaz._
* [x] Con la petición en curso, no se puede cerrar el diálogo y pulsar OK o Enter no envía otra. — _Edge sin interfaz con la respuesta retenida, y Vitest._
* [x] Un error deja el diálogo abierto con los datos, permite cerrarlo y muestra el aviso que ya existía. — _Vitest: 409 en cliente; 400, 409, 500 y red en libro; 500 en categoría, que no tiene aviso._
* [x] Las validaciones y el botón OK deshabilitado se comportan como antes. — _formularios y campos sin cambios; Vitest comprobó OK deshabilitado con el formulario vacío y con un archivo no admitido._
* [x] El foco entra en el diálogo al abrirlo y, al cancelar, vuelve al botón que lo abrió. — _Edge sin interfaz, desde el botón flotante y "Edit", con Esc, Cancelar y clic fuera._
* [x] Eliminar con confirmación sigue funcionando. — _Vitest, HTTP simulado._

Generales:

* [x] Las rutas `new` y `edit/:id` ya no existen y los 3 listados se siguen mostrando. — _Edge sin interfaz._
* [x] En libro, la portada se sube al crear y al editar, y el formato automático del ISBN sigue funcionando. — _con HTTP simulado y probado por el usuario contra el backend real._
* [x] En una pantalla pequeña, el contenido del diálogo de libro se desplaza y los botones quedan visibles. — _Edge sin interfaz a 360x560, 640x360 y 320x400._
* [x] `npm run build` termina sin errores. — _con el aviso de presupuesto que ya existía._
* [x] `npm test` no tiene fallos nuevos (hoy ya fallan los 2 tests de `app.spec.ts`). — _solo fallan esos 2._

## Requisitos previos

* Para probar en el navegador: backend levantado en el puerto 9696 y, para las portadas, Supabase configurado en su `.env`.

## Limitaciones conocidas

* El botón "atrás" del navegador cierra el diálogo aunque se esté guardando.
* Después de guardar, la tabla se vuelve a pintar y el foco puede no regresar al botón "Edit" de la fila.

---

# Parte 2 — Implementación

> Se completa al terminar. Separar lo compilado de lo probado en el navegador o contra el backend.

## Archivos

Rutas relativas a `frontend/biblioapp-frontend/`.

| Archivo | Cambio |
| --- | --- |
| `src/app/pages/{categoria,cliente,libro}/<recurso>-edit/*.component.ts` | Exporta `<Recurso>DialogData`; el id llega por `MAT_DIALOG_DATA`; `$guardando` y `disableClose` mientras se guarda; al guardar solo cierra con `true`. Libro declara `CategoriaStore` y `$file` / `$fileError` son `signal`. |
| `src/app/pages/{categoria,cliente,libro}/<recurso>-edit/*.component.html` | Título, `mat-dialog-content` con los mismos campos y `mat-dialog-actions` con Cancelar y OK. |
| `src/app/pages/{categoria,cliente,libro}/<recurso>-edit/*.component.css` | `max-height` del contenido del diálogo. |
| `src/app/pages/{categoria,cliente,libro}/<recurso>.component.{ts,html}` | `openDialog()`, que recarga y avisa; sin `<router-outlet>` ni `routerLink`; `aria-label` en el botón flotante de categoría. |
| `src/app/app.routes.ts` | Sin las 6 rutas hijas ni los imports de los componentes de edición. |
| `AGENTS.md` | La referencia de un CRUD es listado más diálogo. |

## Desviaciones

* **CSS:** las 3 hojas de edición limitan el contenido a `min(65vh, calc(100vh - 10rem))`. Con el `65vh` de Material, a 640x360 y 320x400 los botones del diálogo de libro quedaban parcialmente fuera de la pantalla. Se aplicó a los 3 porque comparten la estructura.
* Los botones conservan su texto actual (`cancel` y `OK`): "Cancelar" en la Parte 1 nombra la acción, y renombrar etiquetas está fuera del alcance.

## Verificación

**Compilado**

* `npm run build`: sin errores. Sigue el aviso del presupuesto de 500 kB (paquete inicial: 928 kB; antes del cambio, 928 kB).
* `npm test` (`ng test --watch=false`): solo fallan los 2 tests de `app.spec.ts`.

**Probado con la API simulada** (nada se escribió en el backend ni en la base; las pruebas temporales se borraron)

* Vitest con `HttpTestingController`: 21 pruebas pasan, sobre los 3 CRUD.
* Edge sin interfaz sobre `ng serve`, interceptando las peticiones al puerto 9696: listados, foco, cierre, petición en curso, pantallas pequeñas y rutas eliminadas.

**Probado por el usuario contra el backend real**

* El usuario probó la feature y confirmó que funciona.

**Sin probar**

* Revisión de accesibilidad con AXE.
