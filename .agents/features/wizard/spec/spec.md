# Registrar reserva — wizard con `mat-stepper`

| | |
| --- | --- |
| **Estado** | Pendiente |
| **Fecha** | 2026-12-07 |
| **Alcance** | `frontend/biblioapp-frontend` (el backend no cambia) |
| **Afecta** | `model/reserva.ts`, `services/reserva.service.ts`, `pages/forms/reserva-wizard.form.ts`, `pages/reserva-wizard/`, `app.routes.ts`, `pages/layout/layout.component.html` y el `AGENTS.md` del frontend |
| **Referencia** | Feature de backend `consult-reserva` (`POST /v1/reservas`, ya implementado) y el CRUD de `libro` (stores, `LibroForm`, `NotificationService`, manejo de errores) |

> La Parte 1 es la especificación. La Parte 2 se completa al implementar.

---

# Parte 1 — Especificación

## Problema

El backend ya registra reservas (`POST /v1/reservas`, transaccional, con control de ejemplares), pero el frontend no
tiene ninguna pantalla para hacerlo. El menú lateral muestra **Registrar Reserva W.**, pero apunta a
`/pages/consult-wizard`, una ruta que no existe.

## Objetivo

Una pantalla sencilla, en 3 pasos, para registrar una reserva: elegir un cliente, elegir uno o más libros y confirmar.
No se envía nada al backend hasta pulsar **Guardar** en el último paso.

## Alcance

Dentro:

* Ruta nueva `pages/reserva-wizard` y su componente, abiertos desde la opción del menú existente.
* Paso 1 — Cliente: buscar y seleccionar un cliente.
* Paso 2 — Libros: seleccionar de 1 a 10 libros con ejemplares disponibles.
* Paso 3 — Confirmar: resumen de solo lectura y botón Guardar.
* Modelo y servicio de reserva (solo el `POST`).
* Pruebas con Vitest del wizard.

Fuera:

* Backend: sin cambios. El contrato ya existe y está probado.
* Editar, anular o listar reservas (consultas, búsqueda y reporte son otras features).
* Crear clientes o libros desde el wizard.
* Elegir el usuario que registra (lo pone el backend desde su configuración) o la fecha (la asigna el servidor).
* Avisar al salir de la pantalla con datos sin guardar: se descartan.
* Librerías nuevas: **solo Angular, Angular Material y Angular CDK**, que ya están instalados.

## Reglas

### Generales

**Solo componentes de Angular Material.** `mat-stepper` (lineal), `mat-form-field`, `mat-input`, `mat-autocomplete`,
`mat-selection-list`, `mat-list`, `mat-button`, `mat-icon`, `mat-progress-bar` y `MatSnackBar`, más
`BreakpointObserver` de `@angular/cdk/layout`. No se agregan dependencias al `package.json`.

**Se reutiliza lo que existe.** `ClienteStore` y `LibroStore` (en los `providers` del componente) cargan los datos;
`ReservaService` extiende `GenericService<Reserva>` y usa el `save()` heredado, sin sobrescribir nada. No se modifican
`GenericService`, los stores ni los modelos existentes. Solo se usa `save()`: los `GET` de `/v1/reservas` devuelven
otra forma (`ConsultaReservaDTO`) y no forman parte de esta feature.

**Nombres de campo del frontend.** Los modelos existentes usan `tituloLibro`, `nombreCompletoAutor`, `isbnLibro`,
`disponible` (libro) y `nombres`, `apellidos`, `cedula` (cliente). El ISBN se muestra tal como viene de la API.

**Una sola petición al final.** El wizard arma el cuerpo y llama a `POST /v1/reservas` una vez. Los pasos 1 y 2 no
llaman al backend (salvo las lecturas de clientes y libros al abrir la pantalla).

**El límite de libros es una constante** `MAX_LIBROS_RESERVA = 10`, exportada desde el formulario (el mismo máximo de
`ReservaDTO`).

### Navegación

**El stepper es lineal; no se avanza con datos inválidos:**

* Paso 1 → 2: solo con un cliente elegido de la lista.
* Paso 2 → 3: solo con 1 a 10 libros seleccionados.
* Guardar: deshabilitado si falta algo de lo anterior o si ya se está guardando.

Con **Atrás** se puede volver y cambiar el cliente o los libros sin perder lo elegido en los otros pasos.

**Orientación:** horizontal en escritorio y vertical con pantallas de menos de 600 px (`BreakpointObserver` con
`Breakpoints.XSmall`, convertido a signal con `toSignal`, enlazado a `[orientation]`).

### Paso 1 — Cliente

**Búsqueda con `mat-autocomplete`.** Un `mat-input` filtra en memoria (`computed()`) por nombres, apellidos o cédula,
sin distinguir mayúsculas ni tildes. Cada opción muestra `nombres apellidos — cedula`.

**Solo vale un cliente elegido de la lista.** El texto escrito y el cliente elegido son cosas distintas:

* el texto del campo vive en un signal del componente (`$textoCliente`);
* `idCliente` vive en `ReservaWizardForm` (Signal Forms, `required`) y solo se asigna en `(optionSelected)`;
* si el usuario edita el texto después de elegir, `idCliente` vuelve a `null` y el paso deja de ser válido;
* `displayWith` muestra el cliente elegido con el mismo formato que las opciones.

Si el filtro no encuentra nada, el panel muestra una opción deshabilitada "Sin resultados".

### Paso 2 — Libros

**Solo se ofrecen libros con ejemplares.** Los libros con `disponible = 0` se muestran deshabilitados (con el texto
"Sin ejemplares"), para que no se puedan elegir. Un libro no puede elegirse dos veces: la lista es de selección y cada
libro aparece una sola vez.

**Al llegar a 10 libros**, los no seleccionados se deshabilitan y se muestra el contador `n / 10`.

**Búsqueda.** Un `mat-input` sobre la lista filtra por título, autor o ISBN (en memoria, con `computed()`). Filtrar no
quita los libros ya seleccionados de la selección.

**La selección es un signal de ids** (`$idsLibros: number[]`) en el componente; los libros elegidos completos salen
de un `computed()` que cruza esos ids con `LibroStore.$libros()`.

### Carga, listas vacías y errores de lectura

* Mientras `$loading()` de un store es `true`, ese paso muestra un `mat-progress-bar` indeterminado.
* Si `$error()` tiene valor: "No se pudieron cargar los clientes/libros" y un botón Reintentar que llama a `reload()`.
* Sin clientes: "No hay clientes registrados". Sin ningún libro con ejemplares: "No hay libros con ejemplares
  disponibles". En ambos casos no se puede avanzar.

### Guardar

**No se puede guardar dos veces.** Signal `$guardando`: Guardar y Atrás se deshabilitan mientras la petición está en
curso, se muestra un `mat-progress-bar` y se usa `finalize` para volver a `false`.

**Avisos con `NotificationService`**, como el resto de la app. El wizard no tiene listado detrás, así que el propio
componente tiene el `effect` que lee `$message()`, abre el `MatSnackBar` y llama a `clear()` (igual que
`LibroComponent.setupNotificationEffect`).

**Después de guardar con éxito:**

* aviso `"RESERVA REGISTRADA!!"`;
* `libroStore.reload()` (los ejemplares bajaron);
* `reservaWizardForm.reset()`, `$textoCliente`, `$idsLibros` y el filtro de libros vuelven a vacío, y
  `stepper.reset()` regresa al paso 1.

**Si falla, el wizard se queda en el paso 3 con los datos**, para corregir o reintentar:

| Respuesta | Aviso | Además |
| --- | --- | --- |
| `409` (libro sin ejemplares) | el `message` del backend (`LIBRO NO DISPONIBLE: <id> - <título>`) | recarga los libros |
| `404` (cliente o libro ya no existe) | el `message` del backend | recarga clientes y libros |
| `400` u otro `4xx` | `"No se puede guardar: los datos no son válidos"` | — |
| `0` o `5xx` | `"No se pudo guardar. Inténtalo de nuevo más tarde"` | — |

**Tras recargar**, la selección se corrige con un `effect`: se quitan los libros que ya no existen o quedaron sin
ejemplares, y si el cliente elegido ya no existe, `idCliente` y `$textoCliente` vuelven a vacío.

**Si la corrección deja un paso incompleto, el wizard vuelve solo a ese paso** (cambiando `stepper.selectedIndex`):

* si el cliente ya no existe, al paso 1 (aunque también falten libros: el primero incompleto manda);
* si no quedó ningún libro, al paso 2;
* si quedan libros válidos y el cliente sigue, se queda en el paso 3 con la lista ya corregida.

El aviso del backend se muestra igual en los tres casos. Al volver, el foco pasa al encabezado del paso (lo hace
`mat-stepper`).

### Convenciones

Se siguen las del `AGENTS.md` del frontend: componentes standalone, `inject()`, signals con prefijo `$`, control de
flujo nativo (`@if`, `@for`), bindings de `class` en lugar de `ngClass`, ruta cargada con `component` como las demás, y
accesibilidad WCAG AA:

* cada campo con `mat-label`; la lista de libros con `aria-label="Libros a reservar"`;
* el contador `n / 10` y los mensajes de lista vacía en una región `aria-live="polite"`;
* los libros deshabilitados dicen por qué ("Sin ejemplares"), no solo con color.

## Contrato (existente)

```
POST /v1/reservas   -> 201 Created + Location, sin cuerpo
```

```json
{ "idCliente": 1, "detalle": [ { "idLibro": 2 }, { "idLibro": 5 } ] }
```

Los errores llegan como `CustomErrorTemplate` (`datetime`, `message`, `details`). El detalle completo está en la
feature de backend `consult-reserva`.

## Pantalla

**Paso 1 — Cliente.** Campo con autocompletado "Cliente" (nombre, apellido o cédula). Botón Siguiente
(`matStepperNext`).

**Paso 2 — Libros.** Campo de búsqueda, contador `n / 10` y un `mat-selection-list` con una opción por libro:
`tituloLibro` en la primera línea; `nombreCompletoAutor`, `isbnLibro` y los ejemplares disponibles en la segunda.
Botones Atrás y Siguiente.

**Paso 3 — Confirmar.** Resumen de solo lectura: cliente (`nombres apellidos — cedula`) y `mat-list` con los libros
elegidos (título, autor, ISBN). Botones Atrás y Guardar.

## Archivos

Rutas relativas a `frontend/biblioapp-frontend/src/app/`.

| Archivo | Contenido |
| --- | --- |
| `model/reserva.ts` | `Reserva { idCliente: number; detalle: DetalleReserva[] }` y `DetalleReserva { idLibro: number }`, con los nombres del backend |
| `services/reserva.service.ts` | `ReservaService extends GenericService<Reserva>`, `url = ${environment.HOST}/v1/reservas` (importando el environment igual que los demás servicios) |
| `pages/forms/reserva-wizard.form.ts` | `ReservaWizardForm` con Signal Forms (`@Service({ autoProvided: false })`): `idCliente` obligatorio, `reset()` y la constante `MAX_LIBROS_RESERVA` |
| `pages/reserva-wizard/reserva-wizard.component.{ts,html,css}` | El wizard. `providers: [ClienteStore, LibroStore, ReservaWizardForm]` |
| `pages/reserva-wizard/reserva-wizard.component.spec.ts` | Pruebas Vitest con `HttpTestingController` |
| `app.routes.ts` | `{ path: 'pages/reserva-wizard', component: ReservaWizardComponent }` |
| `pages/layout/layout.component.html` | La opción **Registrar Reserva W.** pasa de `/pages/consult-wizard` a `/pages/reserva-wizard` |
| `AGENTS.md` del frontend | "Estado actual": Registrar Reserva W. ya tiene ruta |

## Pruebas (Vitest)

En `reserva-wizard.component.spec.ts`, con la API simulada por `HttpTestingController` (nada llega al backend):

* el autocompletado filtra por nombre y cédula, y escribir después de elegir anula el cliente;
* no se avanza del paso 1 sin cliente ni del paso 2 sin libros;
* un libro con `disponible = 0` está deshabilitado y con 10 elegidos el resto también;
* Guardar envía exactamente `{ idCliente, detalle: [{ idLibro }] }` y una sola vez aunque se pulse dos veces;
* con `201`: aviso, recarga de libros y wizard vacío en el paso 1;
* con `409`: aviso con el `message` del backend, sigue en el paso 3 y se recargan los libros;
* con `409` sobre el único libro elegido: el wizard vuelve al paso 2;
* con `404` de un cliente que ya no existe: el wizard vuelve al paso 1.

## Criterios de aceptación

* [ ] La opción **Registrar Reserva W.** del menú abre el wizard en `/pages/reserva-wizard`.
* [ ] El paso 1 busca clientes por nombre, apellido o cédula y no deja avanzar sin elegir uno de la lista.
* [ ] El paso 2 lista los libros; los que tienen `disponible = 0` aparecen deshabilitados.
* [ ] El paso 2 no deja avanzar sin libros ni permite elegir más de 10.
* [ ] La búsqueda de libros filtra por título, autor o ISBN sin perder la selección.
* [ ] El paso 3 muestra el cliente y los libros elegidos.
* [ ] Guardar envía `{ idCliente, detalle: [{ idLibro }] }` a `POST /v1/reservas` una sola vez, aunque se pulse varias veces.
* [ ] Con éxito: aviso, el wizard vuelve vacío al paso 1 y los ejemplares de los libros reservados bajan en 1.
* [ ] Con `409`: aviso con el libro no disponible, el wizard sigue en el paso 3 y ese libro sale de la selección.
* [ ] Si tras un `409` o `404` queda un paso incompleto (sin libros o sin cliente), el wizard vuelve solo a ese paso.
* [ ] Con el backend apagado: aviso de error y los datos se conservan.
* [ ] Con clientes o libros vacíos, o con error al cargarlos, se muestra el mensaje correspondiente.
* [ ] En una pantalla de menos de 600 px el stepper es vertical y los botones quedan visibles.
* [ ] No se agregó ninguna dependencia al `package.json`.
* [ ] Las pruebas de `reserva-wizard.component.spec.ts` pasan.
* [ ] `npm run build` termina sin errores (se acepta el aviso de presupuesto que ya existe).
* [ ] `npm test` no tiene fallos nuevos (hoy ya fallan los 2 tests de `app.spec.ts`).

## Requisitos previos

* Backend levantado en el puerto 9696 con la feature `consult-reserva` (ya implementada) y el usuario por defecto
  (`RESERVA_ID_USUARIO`) existente en la BD.
* Al menos un cliente y un libro con ejemplares disponibles.

## Limitaciones conocidas

* Las listas se cargan completas, sin paginación ni búsqueda en el servidor: suficiente para el volumen del curso.
* Los ejemplares mostrados pueden quedar desactualizados si otra persona reserva al mismo tiempo; el backend lo
  controla con el `409`.

---

# Parte 2 — Implementación

> Se completa al terminar. Separar lo compilado de lo probado en el navegador o contra el backend.

## Archivos

## Desviaciones

## Verificación
