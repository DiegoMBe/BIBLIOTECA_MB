# CRUD de Libros

| | |
| --- | --- |
| **Estado** | Implementada y probada |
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

El ISBN tiene 10 o 13 caracteres sin contar los guiones; la `X` solo vale al final de los de 10. La unicidad se compara sin guiones; el ISBN se guarda tal como llega, con sus guiones (el formulario los pone solo; ver Frontend).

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
* `pages/forms/isbn-format.ts`: función que pone los guiones del ISBN.
* `pages/libro/libro.component.{ts,html,css}`
* `pages/libro/libro-edit/libro-edit.component.{ts,html,css}`
* `app.routes.ts`: agregar `pages/libro` con las rutas hijas `new` y `edit/:id`. El menú lateral ya enlaza esa ruta.

Comportamiento:

* Listado con ID, título, autor, ISBN, categoría, disponibles y acciones, con filtro, paginación y ordenamiento.
* La categoría se muestra por nombre y se elige en un `mat-select`, usando el `CategoriaStore` existente. La API de libros solo entrega `idCategoria`.
* El selector ofrece las categorías activas, más la que ya tenga el libro.
* El filtro y el ordenamiento por categoría usan su nombre, no `idCategoria`.
* El formulario permite guardar con la URL de la foto vacía. La API omite `foto` cuando es nula: al cargar el libro se convierte en `''`.
* El campo ISBN pone los guiones mientras se escribe o se pega:
  * si empieza con `978` o `979`, bloques 3-1-2-6-1 (`978-0-00-000002-8`);
  * si no, se trata como de 10, con bloques 1-2-6-1 (`0-00-000002-X`);
  * descarta letras (salvo la `X` final de los de 10) y lo que sobre de la longitud;
  * son bloques fijos: no siguen los rangos oficiales de cada país o editorial;
  * un ISBN ya guardado no se reformatea al abrirlo, solo al modificar el campo.
* El formulario muestra un mensaje por cada regla incumplida.
* El formulario rechaza un `disponible` con decimales (por ejemplo `2.5`), con su propio mensaje.
* En `tituloLibro` y `nombreCompletoAutor`, "no solo espacios" se valida con `pattern(/\S/)` y su propio mensaje.
* Eliminar pide confirmación con el `ConfirmDialogComponent` existente.
* Tras crear, editar o eliminar: recargar el listado y avisar con `NotificationService`.
* Si el backend responde `409` al guardar o eliminar, avisar en pantalla. Al guardar, el formulario sigue abierto. El texto depende de la operación.

## Criterios de aceptación

Leyenda: `[x]` = comprobado; `[ ]` = pendiente o sin comprobar.

* [x] Los cinco endpoints responden según el contrato, con los campos bien convertidos entre DTO y entidad.
* [x] El backend rechaza con `400` los datos que incumplan las reglas.
* [x] El backend responde `404` con un id inexistente.
* [x] El backend responde `409` con un ISBN repetido, con una categoría inexistente y al eliminar un libro con reservas.
* [x] Se puede editar un libro sin cambiar su ISBN.
* [x] Un ISBN que solo difiere en los guiones del de otro libro se rechaza con `409`.
* [x] Un `POST` con un `idLibro` existente crea otro libro y no modifica el anterior.
* [x] Se puede crear y editar un libro sin URL de foto.
* [x] El listado muestra los libros y el nombre de su categoría, con filtro, paginación y ordenamiento.
* [x] Se puede crear y editar, y el listado se actualiza después.
* [x] El formulario no permite enviar datos que incumplan las reglas, incluido un `disponible` con decimales.
* [x] Eliminar pide confirmación antes.
* [x] Tras crear, editar o eliminar se muestra un aviso.
* [x] Un `409` al guardar o eliminar se avisa en pantalla.
* [x] El backend compila y el frontend construye.
* [x] Al escribir o pegar un ISBN aparecen los guiones, y el valor del formulario (el que se guarda) los incluye.

---

# Parte 2 — Implementación

## Estado

* Backend: hechos los ajustes de `LibroDTO`, las claves nuevas en los tres `messages*.properties`, la unicidad del ISBN y el descarte del `idLibro` al crear. La entidad, el controller y el mapper no se tocaron.
* Fuera de la lista de cambios: al editar, el service comprueba que la categoría exista. Sin eso la API respondía `500` en vez de `409`.
* Frontend: implementados modelo, servicio, stores, formulario, listado, alta/edición y rutas.
* Guiones automáticos en el campo ISBN: implementados solo en el frontend.
* Sin pendientes de la especificación.

## Archivos creados o modificados

Backend (`backend/biblioapp-backend/src/main/`):

* Modificados: `java/com/diegomb/dto/LibroDTO.java`, `java/com/diegomb/repo/ILibroRepo.java`, `java/com/diegomb/service/impl/LibroServiceImpl.java`, `resources/messages.properties`, `resources/messages_en.properties`, `resources/messages_fr.properties`.

Frontend (`frontend/biblioapp-frontend/src/app/`):

* Creados: `model/libro.ts`, `services/libro.service.ts`, `store/libros.store.ts`, `store/libro-edit.store.ts`, `pages/forms/libro.form.ts`, `pages/libro/libro.component.{ts,html,css}`, `pages/libro/libro-edit/libro-edit.component.{ts,html,css}`, `pages/forms/isbn-format.ts`.
* Modificados: `app.routes.ts`.

## Verificación

* Backend: `mvnw.cmd -DskipTests compile` con JDK 25, correcto.
* Frontend: `npm run build`, correcto. Queda el aviso del presupuesto inicial: 925 kB sobre 500 kB (el límite de error es 1 MB).
* API: la aplicación real levantada contra una base H2 en memoria (no Supabase ni PostgreSQL), con una prueba temporal fuera del repositorio. Respondieron como se esperaba los cinco endpoints, la conversión de todos los campos, los `400`, `404` y `409`, la unicidad sin guiones en ambos sentidos, el `POST` con un `idLibro` existente y los textos en los tres idiomas. Los criterios marcados del backend se comprobaron así.
* Pantallas: prueba temporal fuera del repositorio con Vitest y jsdom, con la API simulada. Pasó para el listado (nombres, filtro, ordenamiento y paginación), el selector de categorías, los mensajes del formulario, el alta, la edición, la confirmación al eliminar y los avisos, incluidos los `409`.
* El usuario probó el CRUD en el navegador y lo dio por bueno; con eso se marcaron los criterios de las pantallas.
* Guiones del ISBN: prueba temporal (borrada al terminar) con Vitest y jsdom (tecla a tecla, borrado, pegado, `X`, edición en medio) y `npm run build`, correctos. Sin probar en el navegador.
* Sin ejecutar: los tests del repositorio.

El backend requiere JDK 25: con un `JAVA_HOME` anterior la compilación falla con errores de sintaxis.

Probar la API requiere el `.env` del backend y escribe en la base real (Supabase): usar datos de prueba y borrarlos al terminar.
