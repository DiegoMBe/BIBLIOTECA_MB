# CRUD de Libros

| | |
| --- | --- |
| **Estado** | Lista para implementar |
| **Fecha** | 2026-12-07 |
| **Alcance** | `Libro` en `backend/biblioapp-backend` y `frontend/biblioapp-frontend` |

> La Parte 1 es la especificación. La Parte 2 registra el estado de la implementación y de la verificación.

---

# Parte 1 — Especificación

## Objetivo

Gestionar libros: listar, crear, editar y eliminar, desde una pantalla conectada a la API.

## Datos del libro

El DTO y el modelo de Angular usan los mismos nombres de campo. La entidad usa otros en algunos (`titulo`, `autor`, `isbn`, `fotoUrl`, `categoria`).

| Campo | Tipo (Java / TS) | Obligatorio | Reglas |
| --- | --- | --- | --- |
| `idLibro` | `Integer` / `number` | generado | identity |
| `idCategoria` | `Integer` / `number` | sí | categoría existente |
| `tituloLibro` | `String` / `string` | sí | máximo 255 caracteres, no solo espacios |
| `nombreCompletoAutor` | `String` / `string` | sí | máximo 150 caracteres, no solo espacios |
| `isbnLibro` | `String` / `string` | sí | patrón del ISBN (abajo), máximo 17 caracteres, único |
| `foto` | `String` / `string` | no | URL en texto, puede quedar vacía, máximo 250 caracteres |
| `disponible` | `Integer` / `number` | solo en el formulario | entero desde 0; 10 por defecto |

El ISBN tiene 10 o 13 caracteres sin contar los guiones; la `X` solo vale al final de los de 10. La unicidad se compara sin guiones; el ISBN se guarda tal como se escribió.

El patrón del ISBN es `^(?:(?:\d-?){9}[\dX]|(?:\d-?){12}\d)$`, el mismo en el backend (`@Pattern`) y en el formulario (`pattern()`).

En la API `disponible` sigue siendo opcional: sin valor, al crear queda en 10 y al editar se conserva el actual.

Fuera de alcance:

* No se sube ni se muestra la portada: solo se edita su URL.
* No se valida el dígito de control del ISBN.
* No se controla una reserva hecha mientras se edita el libro: al guardar, `disponible` toma el valor del formulario y ese descuento se pierde.
* No se recortan los espacios al inicio ni al final de los campos.

## Contrato

```
GET    /v1/libros        -> 200 OK + LibroDTO[]
GET    /v1/libros/{id}   -> 200 OK + LibroDTO
POST   /v1/libros        -> 201 Created + cabecera Location (sin cuerpo)
PUT    /v1/libros/{id}   -> 200 OK + LibroDTO
DELETE /v1/libros/{id}   -> 204 No Content
```

Errores: `400` datos inválidos, `404` id inexistente, `409` ISBN repetido, categoría inexistente o libro con reservas.

El controller tiene además `GET /v1/libros/hateoas/{id}`: no forma parte de este contrato y no se toca.

## Backend

La vertical de `Libro` ya existe (entidad, DTO, repo, service y controller). No volver a crearla. La entidad no se modifica.

Cambios necesarios:

* `dto/LibroDTO.java`: conservar las validaciones actuales y agregar `@NotBlank`, `@Size` y `@Pattern` según la tabla, con sus claves en los tres archivos `messages*.properties`.
* `repo/ILibroRepo.java` y `service/impl/LibroServiceImpl.java`: rechazar con `ModelConflictException` (`409`) un ISBN que ya use otro libro, al crear y al editar. Editar un libro conservando su ISBN debe funcionar.
* `service/impl/LibroServiceImpl.java`: ignorar el `idLibro` recibido al crear, para que un `POST` no sobrescriba otro libro.

## Frontend

Seguir el CRUD de `cliente` como referencia.

Archivos esperados (relativos a `src/app/`):

* `model/libro.ts`
* `services/libro.service.ts`: extiende `GenericService<Libro>`, con URL `/v1/libros`.
* `store/libros.store.ts`: listado y `reload()`.
* `store/libro-edit.store.ts`: consulta por id.
* `pages/forms/libro.form.ts`: Signal Form con las reglas de los datos del libro e `idLibro` deshabilitado.
* `pages/libro/libro.component.{ts,html,css}`
* `pages/libro/libro-edit/libro-edit.component.{ts,html,css}`
* `app.routes.ts`: agregar `pages/libro` con las rutas hijas `new` y `edit/:id`. El menú lateral ya enlaza esa ruta.

Comportamiento:

* Listado con ID, título, autor, ISBN, categoría, disponibles y acciones, con filtro, paginación y ordenamiento.
* La categoría se muestra por nombre y se elige en un `mat-select`, usando el `CategoriaStore` existente. La API de libros solo entrega `idCategoria`.
* El selector ofrece las categorías activas, más la que ya tenga el libro.
* El filtro y el ordenamiento por categoría usan su nombre, no `idCategoria`.
* El formulario permite guardar con la URL de la foto vacía. La API omite `foto` cuando es nula: al cargar el libro se convierte en `''`.
* El formulario muestra un mensaje por cada regla incumplida.
* El formulario rechaza un `disponible` con decimales (por ejemplo `2.5`), con su propio mensaje.
* En `tituloLibro` y `nombreCompletoAutor`, "no solo espacios" se valida con `pattern(/\S/)` y su propio mensaje.
* Eliminar pide confirmación con el `ConfirmDialogComponent` existente.
* Tras crear, editar o eliminar: recargar el listado y avisar con `NotificationService`.
* Si el backend responde `409` al guardar o eliminar, avisar en pantalla. Al guardar, el formulario sigue abierto. El texto depende de la operación.

## Criterios de aceptación

Leyenda: `[x]` = comprobado; `[ ]` = pendiente o sin comprobar.

* [ ] Los cinco endpoints responden según el contrato, con los campos bien convertidos entre DTO y entidad.
* [ ] El backend rechaza con `400` los datos que incumplan las reglas.
* [ ] El backend responde `404` con un id inexistente.
* [ ] El backend responde `409` con un ISBN repetido, con una categoría inexistente y al eliminar un libro con reservas.
* [ ] Se puede editar un libro sin cambiar su ISBN.
* [ ] Un ISBN que solo difiere en los guiones del de otro libro se rechaza con `409`.
* [ ] Un `POST` con un `idLibro` existente crea otro libro y no modifica el anterior.
* [ ] Se puede crear y editar un libro sin URL de foto.
* [ ] El listado muestra los libros y el nombre de su categoría, con filtro, paginación y ordenamiento.
* [ ] Se puede crear y editar, y el listado se actualiza después.
* [ ] El formulario no permite enviar datos que incumplan las reglas, incluido un `disponible` con decimales.
* [ ] Eliminar pide confirmación antes.
* [ ] Tras crear, editar o eliminar se muestra un aviso.
* [ ] Un `409` al guardar o eliminar se avisa en pantalla.
* [ ] El backend compila y el frontend construye.

---

# Parte 2 — Implementación

## Estado

Sin implementar.

## Archivos creados o modificados

Pendiente.

## Verificación

Pendiente. El backend requiere JDK 25. Probar la API requiere el `.env` del backend y escribe en la base real (Supabase): usar datos de prueba y borrarlos al terminar.
