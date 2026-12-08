# Search Reserva — búsqueda de reservas por número, cliente, fechas y libro

| | |
| --- | --- |
| **Status** | Done |
| **Date** | 2026-12-08 |
| **Scope** | raíz: `biblioapp-backend` + `biblioapp-frontend` |
| **Affects** | Backend: `repo/IReservaRepo`, `service/IReservaService`, `service/impl/ReservaServiceImpl`, `controller/ReservaController`, `exception/ResponseExceptionHandler`. Frontend: `model/`, `services/reserva.service.ts`, `store/`, `pages/forms/`, `pages/search/`, `app.routes.ts` y el `AGENTS.md` del frontend |
| **Reference** | Feature de backend `consult-reserva` (`ConsultaReservaDTO`, `GET /v1/reservas/{id}` y `/cliente/{idCliente}`, ya implementados) y feature `wizard-reserva-libro` (autocompletado de clientes, carga diferida, avisos) |

> Solo especificación. La Parte 2 se escribe después de la implementación.

---

# Part 1 — Specification

## Problem

Las reservas se registran con el wizard (`POST /v1/reservas`), pero no hay forma de encontrarlas desde el frontend. El
menú lateral muestra **Search**, que apunta a `/pages/search`, una ruta que no existe.

El backend permite consultar una reserva por su número y las reservas de un cliente, pero no tiene búsquedas por rango
de fechas ni por libro reservado. Sin ellas, para saber quién reservó un libro o qué se reservó en una semana habría
que descargar todas las reservas y revisarlas a mano.

## Goal

Una pantalla de búsqueda con cuatro modos excluyentes (número de reserva, cliente, fechas y libro) y un diálogo de
detalle de solo lectura, respaldada por los dos endpoints de consulta que faltan en el backend.

Entregables:

1. Backend: `GET /v1/reservas/search/dates` y `POST /v1/reservas/search/libro`, con sus consultas JPQL y un handler
   nuevo para parámetros obligatorios ausentes.
2. Frontend: la pantalla `pages/search` (pestañas, tabla de resultados y diálogo de detalle), su formulario, su store
   y la ampliación de `ReservaService`.
3. Pruebas Vitest de la pantalla.

## Scope

Dentro:

* Backend: 2 endpoints nuevos en `ReservaController`, 2 consultas en `IReservaRepo`, 2 métodos en
  `IReservaService` / `ReservaServiceImpl`, el `record FilterReservaDTO` (dentro del controller) y 1 handler nuevo en
  `ResponseExceptionHandler`.
* Frontend: 4 modos de búsqueda en un `mat-tab-group` con un solo botón Buscar; 4 endpoints consumidos (2 existentes y
  2 nuevos); tabla con paginación y orden en memoria; diálogo de detalle; ruta `pages/search` con carga diferida.

Fuera:

* Cambios en entidades, tablas o en `ConsultaReservaDTO`.
* Combinar varios modos en una misma búsqueda (por ejemplo, cliente + fechas).
* Paginación, orden o filtros en el servidor.
* Anular, editar o devolver reservas desde la búsqueda (el backend no tiene `PUT` ni `DELETE` de reservas).
* Mostrar el usuario que registró la reserva o la cédula del cliente en la tabla (`ConsultaReservaDTO` no los trae).
* Librerías nuevas: **solo Angular, Angular Material y Angular CDK**, que ya están instalados (no se agrega
  `date-fns` ni similares).

## Rules

### Generales

**Cuatro modos de búsqueda, una pantalla, un solo botón Buscar.** La pestaña activa decide qué endpoint se llama. El
componente lee `selectedIndex` del `mat-tab-group` (con `viewChild`) y despacha a una rama u otra. No hay consulta
combinada ni un parámetro de modo en el servidor.

**Fechas con `GET` y parámetros; libro con `POST` y cuerpo.** La búsqueda por fechas es una lectura simple que se
puede compartir como URL. La búsqueda por libro lleva un objeto filtro y se modela como comando. Esta asimetría es
intencional: el store depende de ella.

**Se conserva lo existente.** No se modifican las entidades, `ConsultaReservaDTO`, `convertToConsultaDto`,
`GenericService`, los stores existentes ni los comentarios didácticos de los archivos que se editen. La única
excepción es el comentario de `ReservaService` ("Solo se usa save()..."), que deja de ser cierto y se actualiza.

**Convenciones de los `AGENTS.md`:**

* Backend: `controller` → `service` → `repo`; inyección por constructor con `@RequiredArgsConstructor`; endpoints
  bajo `/v1/...`; respuestas siempre como DTO.
* Frontend: componentes standalone, `inject()`, signals con prefijo `$`, control de flujo nativo, bindings de `class`,
  Signal Forms en `pages/forms/`, stores en `store/` con `@Service({ autoProvided: false })` y avisos con
  `NotificationService` + `MatSnackBar`.

### Backend

**El filtro es un `record` declarado dentro de `ReservaController`.** `record FilterReservaDTO(String isbn, String
titulo, String autor)`. No se reutiliza fuera de este endpoint y no va en el paquete `dto`. Sin `@Valid`: la
validación la hace el service.

**Las consultas viven en `IReservaRepo` como JPQL `@Query`**, no como métodos derivados por nombre, con el mismo
`select distinct ... left join fetch r.detalleReserva d left join fetch d.libro` de las consultas existentes (evita N+1
y `LazyInitializationException`) y el mismo orden: `fechaReserva desc, idReserva desc`.

**El filtro por libro va en un subquery `exists`, nunca en el `join fetch`.** Si se filtrara con
`where d.libro.titulo like ...` sobre el alias del `join fetch`, Hibernate llenaría `detalleReserva` solo con los
libros que coinciden y una reserva de 3 libros se mostraría con 1. Con `exists` la reserva sale completa.

**Las fechas viajan como `LocalDate` (`yyyy-MM-dd`), sin hora.** El controller las recibe con
`@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate`. Una fecha mal escrita lanza
`MethodArgumentTypeMismatchException`, que el handler existente ya devuelve como `400`
(`"INVALID VALUE FOR date1: ..."`).

**El rango incluye los dos días completos.** El service convierte a `desde = date1.atStartOfDay()` y
`hasta = date2.plusDays(1).atStartOfDay()`, y la consulta usa `fechaReserva >= :desde and fechaReserva < :hasta`. Así
entran las reservas registradas en cualquier hora del último día (con `between` y `date2` a medianoche se perderían).

**Un rango invertido es un error.** Si `date1` es posterior a `date2`, el service lanza
`ModelValidationException("FECHA INICIAL POSTERIOR A LA FECHA FINAL")` → `400`. Igual que los demás mensajes del
service (`LIBRO REPETIDO EN LA RESERVA`), es un texto fijo, sin clave i18n.

**`isbn` exacto OR `titulo` parcial OR `autor` parcial.**

* El service normaliza: cada campo se recorta (`trim`) y, si queda vacío, pasa a `null`. A `isbn` además se le quitan
  los guiones y los espacios (`978-0-00-000001-1` → `9780000000011`).
* Si los tres quedan en `null`, `ModelValidationException("DEBE INDICAR ISBN, TITULO O AUTOR")` → `400`. Sin esto, la
  consulta devolvería todo o nada según cómo se enlacen los nulos.
* Los tres campos se combinan con **OR**: enviar varios amplía el resultado, no lo reduce.
* `isbn` se compara por igualdad con `libro.isbn` **sin guiones ni espacios en los dos lados**
  (`replace(replace(libro.isbn, '-', ''), ' ', '')`): los ISBN se guardan con guiones y así se encuentran se escriban
  con ellos o sin ellos. `titulo` y `autor` se comparan con
  `lower(libro.titulo) like lower(concat('%', :titulo, '%'))` y lo mismo sobre `libro.autor`: **el backend pone las
  minúsculas a la columna y al parámetro**, así que el frontend puede enviar el texto como lo escribió el usuario.
* Un parámetro en `null` hace falsa su condición (`= null` y `like null` no coinciden con nada), así que solo cuentan
  los campos informados.

**Parámetro obligatorio ausente → `400`.** `ResponseExceptionHandler` no extiende `ResponseEntityExceptionHandler`, así
que hoy un `GET /v1/reservas/search/dates` sin `date1` cae en el handler genérico y responde `500`. Se agrega un
handler de `MissingServletRequestParameterException` → `400` con `CustomErrorTemplate` y el mensaje
`"MISSING PARAMETER: <nombre>"`.

**El service valida y delega.** `searchByDates` y `searchByLibro` hacen solo las validaciones y conversiones de arriba y
llaman al repo. El controller convierte con `convertToConsultaDto`, que ya existe.

**Resultados vacíos son `200 []`**, nunca `404`, en los dos endpoints nuevos.

### Frontend

**Un solo `$reservaData` en el store.** `SearchStore` expone un signal `$reservaData` (`ConsultaReserva[]`) que
escriben todos los modos, así la tabla tiene una sola fuente sea cual sea la búsqueda.

* **Las tres búsquedas `GET`** (número, cliente y fechas) van por un único `httpResource`, dirigido por un signal
  `$getRequest` que empieza en `undefined`: mientras sea `undefined` el recurso está inactivo y **no hace ninguna
  petición**. Cada búsqueda asigna un objeto request nuevo (una referencia nueva vuelve a disparar la petición aunque
  la URL sea la misma). La respuesta de `GET /v1/reservas/{id}` es un objeto y no una lista: el recurso la normaliza
  con `parse` (`Array.isArray(r) ? r : [r]`). Un `effect` copia el valor a `$reservaData` cuando `hasValue()` es
  `true`.
* **Errores del recurso.** Con error, `hasValue()` es `false` y el `effect` anterior no copia nada, así que la tabla
  conservaría el resultado anterior. Un segundo `effect` lee `error()` (un `HttpErrorResponse`): con `404` pone
  `$reservaData` en `[]`; en todos los casos llama a `NotificationService.notify()` con el aviso de la tabla de avisos.
* **La búsqueda por libro** va por `ReservaService.searchByLibro()` y asigna `$reservaData` en el `subscribe`:
  `httpResource` es solo de lectura y no expresa un `POST`.
* **Sin respuestas cruzadas.** Al lanzar el `POST`, `$getRequest` vuelve a `undefined` (el recurso cancela lo que
  tenga en curso); al lanzar un `GET` o al pulsar Limpiar, se cancela la suscripción del `POST` pendiente. Así una
  respuesta tardía de una búsqueda anterior no pisa la última.
* **Estado de carga:** `$loading` = recurso cargando o `POST` en curso.
* Cada nueva búsqueda **reemplaza** los resultados, no los acumula.

**`SearchForm` con Signal Forms**, en `pages/forms/search.form.ts`, `@Service({ autoProvided: false })`, listado en
los `providers` del componente (cada visita a la pantalla empieza vacía). Campos: `idReserva`, `idCliente`,
`fechaInicio`, `fechaFin`, `isbn`, `titulo`, `autor`.

**Buscar solo se habilita si la pestaña activa es válida:**

| Pestaña | Válida cuando |
| --- | --- |
| N.º de reserva | `idReserva` entero mayor que 0 |
| Cliente | hay un cliente elegido de la lista (`idCliente` no nulo) |
| Fechas | `fechaInicio` y `fechaFin` informadas (el `mat-date-range-input` ya impide un fin anterior al inicio) |
| Libro | `isbn`, `titulo` o `autor` con texto (sin contar espacios) |

También se deshabilita mientras `$loading()` es `true`.

**Cliente: mismo patrón que el paso 1 del wizard.** `mat-autocomplete` sobre `ClienteStore` (en los `providers` del
componente; por eso `GET /v1/clientes` sale al abrir la pantalla aunque no se elija esa pestaña, y es lo esperado),
filtrado en memoria por nombres, apellidos o cédula sin distinguir mayúsculas ni tildes. El texto escrito vive en
`$textoCliente`; `idCliente` solo se asigna en `(optionSelected)` y vuelve a `null` si el usuario edita el texto.
Opción deshabilitada "Sin resultados" si el filtro no encuentra nada. Mientras carga, `mat-progress-bar`; con error,
mensaje y botón Reintentar (`reload()`).

**Fechas sin dependencias nuevas.** `mat-date-range-input` con `provideNativeDateAdapter()` en los `providers` del
componente. Las fechas se formatean como `yyyy-MM-dd` con `formatDate` de `@angular/common` y viajan en `HttpParams`.

**Buscar con Enter.** El contenido de cada pestaña va dentro de un `<form (submit)>` que llama al mismo método que el
botón Buscar; si la pestaña activa no es válida o hay una búsqueda en curso, no hace nada. El botón Buscar queda fuera
de las pestañas, con `type="button"`, y llama a ese mismo método.
El campo ISBN lleva la pista `mat-hint` "Con o sin guiones".

**Limpiar.** Un botón Limpiar junto a Buscar vacía el formulario, `$textoCliente` y `$reservaData`, y devuelve
`$getRequest` a `undefined`. Cambiar de pestaña **no** borra los resultados: solo cambia qué hará el próximo Buscar.

**Avisos con `NotificationService`**, mostrados con `MatSnackBar` por un `effect` del componente que lee `$message()`
y llama a `clear()`, igual que en el wizard:

| Caso | Aviso | Tabla |
| --- | --- | --- |
| `404` en N.º de reserva | `"No existe la reserva N.º <id>"` | vacía |
| `404` en cliente | el `message` del backend (`CLIENTE ID NOT FOUND: <id>`) | vacía |
| `400` | el `message` del backend (o `"Los datos de búsqueda no son válidos"` si no viene) | sin cambios |
| `0` o `5xx` | `"No se pudo buscar. Inténtalo de nuevo más tarde"` | sin cambios |

**Tabla.** `mat-table` con `MatTableDataSource`, `MatPaginator` y `MatSort` en memoria (como el listado de libros).
Columnas: `idReserva` (N.º), `fechaReserva` (`DatePipe`, `dd/MM/yyyy HH:mm`), `cliente`, `libros` (cantidad) y
`acciones` (botón de detalle).

* **Orden:** un `sortingDataAccessor` ordena `libros` por `libros.length` y `fechaReserva` por su texto ISO (que
  ordena igual que la fecha); el resto, por su valor.
* **La tabla siempre está en el DOM** y se oculta con un binding de `class` cuando no hay filas. No va dentro de un
  `@if`: si lo estuviera, `viewChild(MatPaginator)` y `viewChild(MatSort)` quedarían `undefined` al iniciar y no se
  conectarían al `MatTableDataSource`. Los mensajes de estado van fuera de la tabla.
* **Cada búsqueda nueva vuelve a la primera página** (`paginator.firstPage()`).

Estados:

* antes de la primera búsqueda: "Elige un criterio y pulsa Buscar";
* buscando: `mat-progress-bar` indeterminado;
* sin resultados: "No se encontraron reservas";
* con resultados: un contador "N reservas encontradas" en una región `aria-live="polite"`.

**Diálogo de detalle.** `SearchDialogComponent` recibe la `ConsultaReserva` por `MAT_DIALOG_DATA` y muestra el número,
la fecha, el cliente y una `mat-list` con los libros (título, autor, ISBN). No hace peticiones: los libros ya vienen en
la respuesta. Botón Cerrar.

**Ruta con carga diferida.** `{ path: 'pages/search', loadComponent: ... }`, como `pages/reserva-wizard`. El menú ya
apunta a `/pages/search`, así que `layout.component.html` no cambia.

**Accesibilidad (WCAG AA):** cada campo con `mat-label`; las pestañas con texto visible; el botón de detalle con
`aria-label="Ver detalle de la reserva <id>"`; los estados vacíos y el contador en una región `aria-live="polite"`.

## Data Flow

```
 pestaña 0  N.º      --> GET  /v1/reservas/{id}                         --+
 pestaña 1  Cliente  --> GET  /v1/reservas/cliente/{idCliente}           +--> httpResource ($getRequest) --+
 pestaña 2  Fechas   --> GET  /v1/reservas/search/dates?date1&date2    --+                                 |
 pestaña 3  Libro    --> POST /v1/reservas/search/libro {isbn,titulo,autor} --> ReservaService.subscribe --+
                                                                                                           |
                                                                                                           v
                                                          ConsultaReserva[] --> $reservaData --> mat-table
                                                                                                    |
                                                                                  "Ver detalle" --> diálogo
                                                                                                (sin petición)
```

## Contract

```
GET  /v1/reservas/{id}                -> 200 ConsultaReservaDTO     (existente)
GET  /v1/reservas/cliente/{idCliente} -> 200 ConsultaReservaDTO[]   (existente)
GET  /v1/reservas/search/dates        -> 200 ConsultaReservaDTO[]   (nuevo)
POST /v1/reservas/search/libro        -> 200 ConsultaReservaDTO[]   (nuevo)
```

Los errores llegan como `CustomErrorTemplate` (`datetime`, `message`, `details`).

**`GET /v1/reservas/search/dates`**

| Parámetro | Tipo | Obligatorio | Formato |
| --- | --- | --- | --- |
| `date1` | `LocalDate` | sí | `yyyy-MM-dd` (primer día, incluido) |
| `date2` | `LocalDate` | sí | `yyyy-MM-dd` (último día, incluido completo) |

Errores: `400` si falta un parámetro o llega vacío (`date1=`; Spring lo convierte a `null` y lanza la misma excepción)
(`MISSING PARAMETER: <nombre>`), si una fecha no tiene el formato
(`INVALID VALUE FOR <nombre>: <valor>`) o si `date1 > date2` (`FECHA INICIAL POSTERIOR A LA FECHA FINAL`).

**`POST /v1/reservas/search/libro`**

Cuerpo `application/json`:

| Campo | Tipo | Obligatorio | Descripción |
| --- | --- | --- | --- |
| `isbn` | `String` | no | Igualdad exacta con `libro.isbn`, ignorando guiones y espacios en los dos lados |
| `titulo` | `String` | no | Contiene, sin distinguir mayúsculas, en `libro.titulo` |
| `autor` | `String` | no | Contiene, sin distinguir mayúsculas, en `libro.autor` |

Al menos uno de los tres con texto; si no, `400` (`DEBE INDICAR ISBN, TITULO O AUTOR`). JSON mal formado: `400`
(`MALFORMED JSON REQUEST`, handler existente). Devuelve las reservas que incluyen **al menos un** libro que coincide,
cada una con **todos** sus libros.

Ejemplos:

```
GET /v1/reservas/search/dates?date1=2026-12-01&date2=2026-12-08
```

```json
{ "isbn": null, "titulo": "soledad", "autor": null }
```

## Queries

`IReservaRepo` (se agregan; las existentes no cambian):

```java
@Query("select distinct r from Reserva r left join fetch r.detalleReserva d left join fetch d.libro " +
        "where r.fechaReserva >= :desde and r.fechaReserva < :hasta " +
        "order by r.fechaReserva desc, r.idReserva desc")
List<Reserva> searchByDates(@Param("desde") LocalDateTime desde, @Param("hasta") LocalDateTime hasta);

@Query("select distinct r from Reserva r left join fetch r.detalleReserva d left join fetch d.libro " +
        "where exists (select d2.idDetalle from DetalleReserva d2 where d2.reserva = r and " +
        "(replace(replace(d2.libro.isbn, '-', ''), ' ', '') = :isbn " +
        "or lower(d2.libro.titulo) like lower(concat('%', :titulo, '%')) " +
        "or lower(d2.libro.autor) like lower(concat('%', :autor, '%')))) " +
        "order by r.fechaReserva desc, r.idReserva desc")
List<Reserva> searchByLibro(@Param("isbn") String isbn, @Param("titulo") String titulo,
                             @Param("autor") String autor);
```

`IReservaService` / `ReservaServiceImpl`:

```java
List<Reserva> searchByDates(LocalDate date1, LocalDate date2) throws Exception;
List<Reserva> searchByLibro(String isbn, String titulo, String autor) throws Exception;
```

## Components

Rutas relativas a `frontend/biblioapp-frontend/src/app/`.

* **`model/consulta-reserva.ts`**: `ConsultaReserva { idReserva: number; fechaReserva: string; idCliente: number;
  cliente: string; libros: LibroReservado[] }` y `LibroReservado { idLibro: number; titulo: string; autor: string;
  isbn: string }`, con los nombres de `ConsultaReservaDTO`.
* **`model/filter-reserva.ts`**: clase `FilterReserva` con constructor de propiedades `(isbn, titulo, autor)`; los
  campos vacíos se envían como `null`.
* **`services/reserva.service.ts`**: se agrega `searchByLibro(filter: FilterReserva)` (`POST`, devuelve
  `Observable<ConsultaReserva[]>`) y los métodos que arman los `HttpResourceRequest` de las tres búsquedas `GET`
  (`byIdRequest(id)`, `byClienteRequest(idCliente)`, `byDatesRequest(date1, date2)` con `HttpParams`). `save()` sigue
  como está.
* **`store/search.store.ts`**: `SearchStore` (`@Service({ autoProvided: false })`) con `$reservaData`, `$getRequest`,
  el `httpResource`, `$loading`, `$error` y los métodos `searchById`, `searchByCliente`, `searchByDates`,
  `searchByLibro` y `clear`.
* **`pages/forms/search.form.ts`**: `SearchForm` con los 7 campos y las reglas de validez por pestaña.
* **`pages/search/search.component.{ts,html,css}`**: pestañas, botones Buscar y Limpiar, tabla y apertura del
  diálogo. `providers: [SearchForm, SearchStore, ClienteStore, provideNativeDateAdapter()]`.
* **`pages/search/search-dialog/search-dialog.component.ts`**: diálogo de detalle (plantilla en línea, es pequeño).
* **`pages/search/search.component.spec.ts`**: pruebas Vitest con `HttpTestingController`.
* **`app.routes.ts`**: ruta `pages/search` con `loadComponent`.
* **`AGENTS.md` del frontend**: "Estado actual", Search ya tiene ruta.

Se reutilizan `GenericService`, `ClienteStore` y `NotificationService` sin modificarlos.

## Tests (Vitest)

En `search.component.spec.ts`, con la API simulada por `HttpTestingController` (nada llega al backend):

* no sale ninguna petición a `/v1/reservas` al abrir la pantalla;
* cada pestaña llama a su endpoint con los datos correctos (`/v1/reservas/7`, `/v1/reservas/cliente/1`,
  `/search/dates?date1=2026-12-01&date2=2026-12-08` y el `POST` a `/search/libro` con `{ isbn, titulo, autor }`);
* la respuesta de `GET /{id}` (un objeto) se muestra como una fila;
* buscar en otra pestaña reemplaza los resultados;
* Buscar está deshabilitado con la pestaña activa incompleta (sin cliente elegido, sin fechas, libro vacío);
* un `404` del N.º muestra el aviso y deja la tabla vacía;
* un `400` muestra el `message` del backend;
* en la pestaña Libro, los campos en blanco se envían como `null`;
* Limpiar vacía el formulario y la tabla, y con un `POST` en curso su respuesta ya no vuelve a llenarla;
* Enter en un campo de la pestaña activa lanza la búsqueda (y no hace nada si la pestaña no es válida).

## Acceptance Criteria

Backend (probado con `curl` contra la app levantada):

* [x] `./mvnw -DskipTests compile` pasa.
* [x] `GET /v1/reservas/search/dates?date1=<d>&date2=<d>` con el mismo día devuelve las reservas de ese día,
  incluidas las registradas después del mediodía.
* [x] Un rango que incluye varias reservas las devuelve ordenadas de la más reciente a la más antigua.
* [x] `date1 > date2` devuelve `400` con `FECHA INICIAL POSTERIOR A LA FECHA FINAL`.
* [x] Una fecha mal escrita (`date1=01-12-2026`) devuelve `400`, no `500`.
* [x] Sin `date1`, o con `date1=` vacío, devuelve `400` con `MISSING PARAMETER: date1`, no `500`.
* [x] `POST /search/libro` con un ISBN exacto devuelve las reservas que incluyen ese libro, tanto con guiones
  (`978-0-00-000001-1`) como sin ellos (`9780000000011`).
* [x] `POST /search/libro` con un `titulo` parcial en mayúsculas o minúsculas devuelve las mismas reservas.
* [x] `POST /search/libro` con un `autor` parcial en mayúsculas o minúsculas devuelve las reservas con libros de ese
  autor.
* [x] Con `isbn`, `titulo` y `autor` de libros distintos devuelve la unión de las tres búsquedas.
* [x] Una reserva de varios libros encontrada por uno de ellos se devuelve con **todos** sus libros.
* [x] Con `isbn`, `titulo` y `autor` vacíos o ausentes devuelve `400` con `DEBE INDICAR ISBN, TITULO O AUTOR`.
* [x] Sin coincidencias, los dos endpoints nuevos devuelven `200 []`.
* [x] No cambió ninguna entidad ni tabla.

Frontend:

* [x] La opción **Search** del menú abre la pantalla en `/pages/search`.
* [x] No sale ninguna petición a `/v1/reservas` antes del primer Buscar (sí sale `GET /v1/clientes`, que es esperado).
* [x] Cada una de las 4 pestañas busca con su endpoint y muestra los resultados en la misma tabla.
* [x] Buscar en otra pestaña reemplaza los resultados en lugar de acumularlos.
* [x] Buscar está deshabilitado mientras la pestaña activa está incompleta o hay una búsqueda en curso.
* [x] El autocompletado de clientes no deja buscar sin elegir uno de la lista.
* [x] Un N.º inexistente muestra el aviso y la tabla queda vacía.
* [x] La tabla muestra N.º, fecha, cliente y cantidad de libros, sin celdas vacías, con paginación y orden.
* [x] El diálogo de detalle lista todos los libros de la reserva con título, autor e ISBN.
* [x] Limpiar vacía el formulario y la tabla.
* [x] Enter en un campo de la pestaña activa lanza la búsqueda.
* [x] Con resultados en la página 2 o más, una búsqueda nueva muestra la página 1.
* [x] Ordenar por la columna de libros ordena por cantidad.
* [x] Con el backend apagado se muestra el aviso de error.
* [x] No se agregó ninguna dependencia al `package.json`.
* [x] Las pruebas de `search.component.spec.ts` pasan y `npm test` no tiene fallos nuevos (hoy ya fallan los 2 de
  `app.spec.ts`).
* [x] `npm run build` termina sin errores (se acepta el aviso de presupuesto que ya existe) y el tamaño del paquete
  inicial no crece de forma notable (la pantalla va en un chunk aparte).

## Prerequisites

* `.env` del backend con acceso a la BD de Supabase y la app levantada en el puerto 9696
  (`./mvnw spring-boot:run`); el usuario la reinicia tras cada cambio de código.
* En la BD: al menos 3 reservas, de 2 o más clientes, con fechas en días distintos y al menos una con varios libros
  (se pueden registrar con el wizard).
* Para la prueba del último día completo, una reserva registrada después del mediodía.

## Known Limitations

* Los resultados se traen completos y se paginan en el navegador: suficiente para el volumen del curso.
* `fechaReserva` no tiene zona horaria: el rango se interpreta en la zona del servidor, igual que al registrar.
* Las búsquedas por `titulo` y `autor` distinguen tildes (`"canción"` no encuentra `"cancion"`): PostgreSQL no las
  ignora sin `unaccent`, que queda fuera.
* Sin diseño propio para pantallas de menos de 600 px: las pestañas se desplazan (lo hace `mat-tab-group`) y la tabla
  muestra todas sus columnas. Ocultar columnas en móvil queda para otra feature.

---

# Part 2 — Implementation Notes

> Se completa al terminar la implementación. Separar lo compilado, lo probado sin conexión (Vitest, sin BD) y lo
> probado contra el backend real o en el navegador.

## What was done

Fecha: 2026-12-08.

**Backend** (`backend/biblioapp-backend/src/main/java/com/diegomb/`):

* `repo/IReservaRepo.java`: `searchByDates(desde, hasta)` y `searchByLibro(isbn, titulo, autor)`, con el JPQL de la
  Parte 1 (filtro de libro en un `exists`; ISBN sin guiones ni espacios). Las consultas existentes no cambiaron.
* `service/IReservaService.java` y `service/impl/ReservaServiceImpl.java`: `searchByDates` (400 si `date1 > date2`;
  convierte a `[date1 00:00, date2 + 1 día 00:00)`) y `searchByLibro` (recorta, quita guiones y espacios al ISBN,
  vacíos a `null`; 400 si los tres quedan en `null`), con un helper privado `blankToNull`.
* `controller/ReservaController.java`: `GET /search/dates` (`LocalDate` con `@DateTimeFormat(iso = DATE)`),
  `POST /search/libro` y el `record FilterReservaDTO(isbn, titulo, autor)` anidado. Usan `convertToConsultaDto`.
* `exception/ResponseExceptionHandler.java`: handler de `MissingServletRequestParameterException` → 400
  `MISSING PARAMETER: <nombre>`. Los demás handlers y los comentarios no cambiaron.
* Sin cambios en entidades, tablas, `ConsultaReservaDTO` ni bundles de mensajes.

**Frontend** (`frontend/biblioapp-frontend/src/app/`):

* Nuevos: `model/consulta-reserva.ts`, `model/filter-reserva.ts`, `store/search.store.ts`,
  `pages/forms/search.form.ts`, `pages/search/search.component.{ts,html,css}`,
  `pages/search/search-dialog/search-dialog.component.ts` y `pages/search/search.component.spec.ts` (14 pruebas).
* Modificados: `services/reserva.service.ts` (`searchByLibro`, `byIdRequest`, `byClienteRequest`, `byDatesRequest`;
  comentario de cabecera actualizado), `app.routes.ts` (ruta `pages/search` con `loadComponent`) y el "Estado
  actual" del `AGENTS.md` del frontend.
* `layout.component.html` no cambió (ya apuntaba a `/pages/search`). `package.json` sin cambios.

## Deviations / notes

1. **Un solo `<form>` alrededor de las pestañas**, no uno por pestaña. Con Enter, el navegador solo envía un
   formulario de varios campos si tiene un botón `submit`; así el único botón Buscar (`type="submit"`) sirve para
   las 4 pestañas. Si Buscar está deshabilitado, Enter no envía nada. `buscar()` hace `preventDefault()`.
2. **La pestaña activa es un signal** (`$pestana`, con `[selectedIndex]` y `(selectedIndexChange)`) en lugar de leer
   `selectedIndex` con `viewChild`: así el `disabled` de Buscar es un `computed()` reactivo.
3. **Sin atributo `min="1"`** en el campo N.º: el compilador lo rechaza en nodos con `[formField]` (NG8022). La
   validación va en el esquema (`min(path.idReserva, 1)` y entero) y en `pestanaValida(0)`.
4. **Repetir la misma búsqueda GET** llama a `reload()` del recurso en lugar de asignar un request nuevo con la misma
   URL y parámetros (comparados por `url` + `params.toString()`); así no depende de cómo compare el recurso los
   requests.
5. **El store agrega `$buscado`** (para el mensaje "Elige un criterio y pulsa Buscar") y recuerda el modo del último
   GET para armar el aviso del 404 (`No existe la reserva N.º <id>`). Si un 404 llega sin `message`, se muestra
   `"No se encontró el recurso buscado"`.
6. **Paquete inicial: +21,9 kB** (936,17 kB sin la ruta → 958,04 kB con ella, medido con `npm run build` en los dos
   casos). La pantalla va en su propio chunk (`search-component`, 174,7 kB). Sigue el aviso de 500 kB que ya existía
   y no se acerca al límite de error de 1 MB.
7. **Rango de fechas escrito a mano al revés:** el datepicker no deja elegir un fin anterior al inicio, pero escrito
   a mano sí; en ese caso el backend responde 400 y se muestra su mensaje.

## Acceptance Criteria — verification

Backend — compilado con `./mvnw -q -DskipTests compile` (JDK 25) y probado con `curl` contra la app reiniciada y la BD
real (2026-12-08), con 8 reservas del 2026-12-01 y el 2026-12-07:

* [x] `./mvnw -DskipTests compile` pasa.
* [x] Mismo día incluye las reservas de después del mediodía. — _`date1=date2=2026-12-07` devuelve las reservas 9 y 8,
  registradas a las 22:42 y 22:32._
* [x] Rango ordenado de la más reciente a la más antigua. — _`2026-12-01` a `2026-12-08`: 9, 8, 6, 5, 4, 3, 2, 1._
* [x] `date1 > date2` → 400 `FECHA INICIAL POSTERIOR A LA FECHA FINAL`.
* [x] Fecha mal escrita → 400. — _`date1=01-12-2026` → `INVALID VALUE FOR date1: 01-12-2026`._
* [x] Sin `date1` o con `date1=` vacío → 400 `MISSING PARAMETER: date1` (los dos casos).
* [x] ISBN con y sin guiones. — _`978-0-00-000008-9` y `9780000000089` devuelven las mismas reservas (9 y 5)._
* [x] `titulo` parcial sin distinguir mayúsculas. — _`SAPI` y `sapi` devuelven 9 y 5._
* [x] `autor` parcial sin distinguir mayúsculas. — _`HARARI` devuelve 9 y 5._
* [x] Unión de las tres búsquedas. — _ISBN del libro de la reserva 3 + `titulo` "atlas" (reserva 4) + `autor`
  "cuatro" (reserva 2) devuelve 4, 3 y 2._
* [x] Reserva encontrada por un libro sale con todos sus libros. — _la 9 y la 5, encontradas por "Sapiens", salen con
  sus 2 libros._
* [x] Los tres vacíos → 400 `DEBE INDICAR ISBN, TITULO O AUTOR`. — _con `" "`, `""` y `null`, y con cuerpo `{}`._
* [x] Sin coincidencias → `200 []`. — _rango de 2020 y `titulo` "zzzz"._
* [x] No cambió ninguna entidad ni tabla. — _por inspección del diff._

Además: JSON mal formado en `/search/libro` → 400 `MALFORMED JSON REQUEST`.

Frontend — Vitest con `HttpTestingController`, `npm run build` y prueba del usuario en el navegador contra el backend
real (2026-12-08: "probé y funciona"):

* [x] La opción Search abre `/pages/search`. — _probado por el usuario._
* [x] No sale ninguna petición a `/v1/reservas` antes del primer Buscar. — _Vitest._
* [x] Cada pestaña busca con su endpoint y muestra los resultados en la misma tabla. — _Vitest (URL, parámetros y
  cuerpo del POST) y probado por el usuario._
* [x] Buscar en otra pestaña reemplaza los resultados. — _Vitest._
* [x] Buscar deshabilitado con la pestaña incompleta o con una búsqueda en curso. — _Vitest (estado del botón y sin
  peticiones); la búsqueda en curso, por `$loading`._
* [x] El autocompletado no deja buscar sin elegir un cliente. — _Vitest y probado por el usuario._
* [x] Un N.º inexistente avisa y deja la tabla vacía. — _Vitest._
* [x] Tabla sin celdas vacías, con paginación y orden. — _Vitest (paginación y `sortingDataAccessor`) y probado por el
  usuario._
* [x] El diálogo lista todos los libros. — _probado por el usuario._
* [x] Limpiar vacía el formulario y la tabla. — _Vitest (también cancela el POST en curso)._
* [x] Enter lanza la búsqueda. — _Vitest con el evento `submit`._
* [x] Una búsqueda nueva vuelve a la página 1. — _Vitest._
* [x] La columna de libros ordena por cantidad. — _Vitest sobre `sortingDataAccessor`._
* [x] Con el backend apagado se muestra el aviso. — _Vitest (status 0)._
* [x] Sin dependencias nuevas en `package.json`.
* [x] Las 14 pruebas de `search.component.spec.ts` pasan; `npm test`: 22 pasan y fallan solo las 2 de `app.spec.ts`
  que ya fallaban.
* [x] `npm run build` sin errores; solo el aviso de presupuesto que ya existía (ver desviación 6).

## Runtime caveats to check first

Resueltos al probar contra el backend real:

* PostgreSQL acepta los parámetros `null` de `searchByLibro`: las búsquedas con un solo campo (`isbn`, `titulo` o
  `autor`) funcionan.
* `replace(replace(...))` sobre `libro.isbn` encuentra el ISBN con y sin guiones.
* El rango de fechas enlazado con `[formField]` funciona en la pantalla (prueba del usuario).

Pendiente:

* Revisión de accesibilidad (AXE) de la pantalla y del diálogo.
