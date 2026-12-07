# CRUD de Clientes

| | |
| --- | --- |
| **Estado** | Implementada y probada |
| **Fecha** | 2026-12-07 |
| **Alcance** | `Cliente` en `backend/biblioapp-backend` y `frontend/biblioapp-frontend` |

> La Parte 1 es la especificación. La Parte 2 registra el estado de la implementación y de la verificación.

---

# Parte 1 — Especificación

## Objetivo

Gestionar clientes: listar, crear, editar y eliminar, desde una pantalla conectada a la API.

## Datos del cliente

La entidad, el DTO y el modelo de Angular usan los mismos nombres de campo.

| Campo | Tipo (Java / TS) | Obligatorio | Reglas |
| --- | --- | --- | --- |
| `idCliente` | `Integer` / `number` | generado | identity |
| `nombres` | `String` / `string` | sí | de 3 a 100 caracteres, no solo espacios |
| `apellidos` | `String` / `string` | sí | de 3 a 100 caracteres, no solo espacios |
| `cedula` | `String` / `string` | sí | patrón `^\d{10}$`, única |
| `email` | `String` / `string` | sí | patrón `^[^\s@]+@[^\s@]+\.[^\s@]+$`, máximo 100 caracteres, único |

El formato de `cedula` y `email` se valida con el mismo patrón en el backend (`@Pattern`) y en el formulario (`pattern()`).

Fuera de alcance:

* No se recortan los espacios al inicio ni al final de los campos.
* No se normalizan las mayúsculas del email: la unicidad las distingue.

## Contrato

```
GET    /v1/clientes        -> 200 OK + ClienteDTO[]
GET    /v1/clientes/{id}   -> 200 OK + ClienteDTO
POST   /v1/clientes        -> 201 Created + cabecera Location (sin cuerpo)
PUT    /v1/clientes/{id}   -> 200 OK + ClienteDTO
DELETE /v1/clientes/{id}   -> 204 No Content
```

Errores: `400` datos inválidos, `404` id inexistente, `409` cédula o email repetidos, o cliente con reservas.

El controller tiene además `GET /v1/clientes/hateoas/{id}`: no forma parte de este contrato y no se toca.

## Backend

La vertical de `Cliente` ya existe (entidad, DTO, repo, service y controller). No volver a crearla. La entidad no se modifica.

Cambios necesarios en `dto/ClienteDTO.java`:

* `email`: conservar `@NotNull` y agregar `@Pattern` con el patrón de la tabla, reutilizando el mensaje `{cliente.email.invalid}`. Hace falta porque `@Email` por sí solo deja pasar un texto vacío o un dominio sin punto.
* `cedula`: ya tiene `@NotNull` y `@Pattern`; no cambia.
* `nombres` y `apellidos`: agregar `@NotBlank` con los mensajes `{cliente.nombres.notblank}` y `{cliente.apellidos.notblank}`, y agregar ambas claves en los tres archivos `messages*.properties`.

## Frontend

Seguir el CRUD de `categoria` como referencia.

Archivos esperados (relativos a `src/app/`):

* `model/cliente.ts`
* `services/cliente.service.ts`: extiende `GenericService<Cliente>`, con URL `/v1/clientes`.
* `store/clientes.store.ts`: listado y `reload()`.
* `store/cliente-edit.store.ts`: consulta por id.
* `pages/forms/cliente.form.ts`: Signal Form con las reglas de los datos del cliente e `idCliente` deshabilitado.
* `pages/cliente/cliente.component.{ts,html,css}`: reemplaza el stub actual.
* `pages/cliente/cliente-edit/cliente-edit.component.{ts,html,css}`
* `app.routes.ts`: agregar las rutas hijas `new` y `edit/:id` a `pages/cliente`.

Comportamiento:

* Listado con ID, nombres, apellidos, cédula, email y acciones, con filtro, paginación y ordenamiento.
* El formulario muestra un mensaje por cada regla incumplida.
* En `nombres` y `apellidos`, "no solo espacios" se valida con `pattern(/\S/)` y su propio mensaje: `required()` y `minLength()` no lo cubren.
* Eliminar pide confirmación con el `ConfirmDialogComponent` existente.
* Tras crear, editar o eliminar: recargar el listado y avisar con `NotificationService`.
* Si el backend responde `409` al guardar o eliminar, avisar en pantalla. Al guardar, el formulario sigue abierto.

## Criterios de aceptación

Leyenda: `[x]` = comprobado; `[ ]` = pendiente o sin comprobar.

* [x] Los cinco endpoints responden según el contrato.
* [x] El backend rechaza con `400` un cliente sin email.
* [x] El backend rechaza con `400` unos nombres o apellidos vacíos y una cédula o un email que no cumplan su patrón.
* [x] El backend responde `404` con un id inexistente.
* [x] El backend responde `409` con una cédula repetida, con un email repetido y al eliminar un cliente con reservas.
* [x] El listado muestra los clientes con filtro, paginación y ordenamiento.
* [x] Se puede crear y editar, y el listado se actualiza después.
* [x] El formulario no permite enviar datos que incumplan las reglas.
* [x] Eliminar pide confirmación antes.
* [x] Tras crear, editar o eliminar se muestra un aviso.
* [x] Un `409` al guardar o eliminar se avisa en pantalla.
* [x] El backend compila y el frontend construye.

## Por revisar al final

Cuando el CRUD de clientes funcione, ver con el usuario qué de lo que funcionó en otros CRUD se aplica aquí. No implementarlo antes de esa revisión.

* Aprobado e implementado: avisar en pantalla cuando el backend rechaza un guardado o un borrado (`409`). Al guardar, el formulario sigue abierto. El texto depende de la operación porque el backend responde el mismo mensaje para todo `409`.

---

# Parte 2 — Implementación

## Estado

* Backend: hechos los ajustes de `ClienteDTO` y las claves nuevas en los tres `messages*.properties`. La entidad, el repo, el service y el controller no se tocaron.
* Frontend: implementados modelo, servicio, stores, formulario, listado, alta/edición y rutas hijas.
* Sin pendientes de la especificación.

## Archivos creados o modificados

Backend (`backend/biblioapp-backend/src/main/`):

* Modificados: `java/com/diegomb/dto/ClienteDTO.java`, `resources/messages.properties`, `resources/messages_en.properties`, `resources/messages_fr.properties`.

Frontend (`frontend/biblioapp-frontend/src/app/`):

* Creados: `model/cliente.ts`, `services/cliente.service.ts`, `store/clientes.store.ts`, `store/cliente-edit.store.ts`, `pages/forms/cliente.form.ts`, `pages/cliente/cliente-edit/cliente-edit.component.{ts,html,css}`.
* Modificados: `pages/cliente/cliente.component.{ts,html,css}`, `app.routes.ts`.

## Verificación

* Backend: `mvnw.cmd -DskipTests compile` con JDK 25, correcto.
* Frontend: `npm run build`, correcto. Queda el aviso del presupuesto inicial: 910 kB sobre 500 kB (el límite de error es 1 MB).
* Reglas de `ClienteDTO` ejecutadas solo con el validador (sin API ni base de datos): un cliente válido pasa; se rechazan sin email, email vacío, email sin punto en el dominio, nombres vacíos, apellidos solo con espacios y cédula corta. No comprueba el código `400` ni los textos traducidos.
* El usuario probó el CRUD en el navegador y las respuestas `400`, `404` y `409` de la API: todo funcionó.
* Aviso del `409`: el frontend construye y el usuario lo probó en el navegador.
* Sin ejecutar: tests.

El backend requiere JDK 25: con un `JAVA_HOME` anterior la compilación falla con errores de sintaxis.

Probar la API requiere el `.env` del backend y escribe en la base real (Supabase): usar datos de prueba y borrarlos al terminar.
