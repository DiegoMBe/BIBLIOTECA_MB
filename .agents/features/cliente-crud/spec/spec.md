# CRUD de Clientes

| | |
| --- | --- |
| **Estado** | Pendiente: el backend existe (faltan ajustes de validación); falta todo el frontend |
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

## Criterios de aceptación

Leyenda: `[x]` = comprobado; `[ ]` = pendiente o sin comprobar.

* [ ] Los cinco endpoints responden según el contrato.
* [ ] El backend rechaza con `400` un cliente sin email.
* [ ] El backend rechaza con `400` unos nombres o apellidos vacíos y una cédula o un email que no cumplan su patrón.
* [ ] El backend responde `404` con un id inexistente.
* [ ] El backend responde `409` con una cédula repetida, con un email repetido y al eliminar un cliente con reservas.
* [ ] El listado muestra los clientes con filtro, paginación y ordenamiento.
* [ ] Se puede crear y editar, y el listado se actualiza después.
* [ ] El formulario no permite enviar datos que incumplan las reglas.
* [ ] Eliminar pide confirmación antes.
* [ ] Tras crear, editar o eliminar se muestra un aviso.
* [ ] El backend compila y el frontend construye.

## Por revisar al final

Cuando el CRUD de clientes funcione, ver con el usuario qué de lo que funcionó en otros CRUD se aplica aquí. No implementarlo antes de esa revisión.

* Candidato: avisar en pantalla cuando el backend rechaza un guardado o un borrado (`409`).

---

# Parte 2 — Implementación

## Estado

* Backend: vertical existente, revisada solo por lectura del código. Faltan los ajustes del DTO.
* Frontend: `pages/cliente` es un stub, sin rutas hijas, modelo, servicio, stores ni formulario.

## Archivos creados o modificados

Ninguno todavía.

## Verificación

Sin ejecutar. El backend requiere JDK 25: con un `JAVA_HOME` anterior la compilación falla con errores de sintaxis.

Probar la API requiere el `.env` del backend y escribe en la base real (Supabase): usar datos de prueba y borrarlos al terminar.
