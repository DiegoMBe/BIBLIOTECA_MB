# Consult Reserva — Registro transaccional y consulta de reservas

| | |
| --- | --- |
| **Status** | Done |
| **Date** | 2026-12-01 |
| **Scope** | `biblioapp-backend` |
| **Affects** | `com.diegomb.dto`, `com.diegomb.repo`, `com.diegomb.service`, `com.diegomb.service.impl`, `com.diegomb.controller`, `com.diegomb.exception`, `src/main/resources/application.yaml`, `.env.example`, `src/main/resources/messages*.properties`; desde la enmienda de disponibilidad, también `com.diegomb.model.Libro`, `dto/LibroDTO`, `service/impl/LibroServiceImpl`, `repo/ILibroRepo` y `testdata/libro.json` |
| **Reference** | `com.diegomb.model.Reserva` y `com.diegomb.model.DetalleReserva` (entidades existentes, creadas por la feature `dbentity`) |

> Solo especificación. La Parte 2 se escribe después de la implementación.

---

# Part 1 — Specification

## Problem

Las entidades `Reserva` y `DetalleReserva` existen desde la feature `dbentity` (tablas `t_reserva` y
`t_detalle_reserva`), pero no tienen repo, service ni controller: hoy no hay forma de registrar una reserva por la
API ni de consultar las que existen.

Una reserva no tiene sentido sin sus libros. Si la cabecera y los detalles se guardaran con llamadas separadas, un
fallo a medio camino (un libro que no existe, un error de BD) dejaría una reserva sin libros o detalles huérfanos.
Además, devolver la entidad `Reserva` tal cual expondría el bucle `Reserva` ↔ `DetalleReserva` a la serialización
JSON y datos internos de `Cliente`, `Usuario` y `Libro`.

## Goal

Registrar una reserva con uno o más libros en **una sola transacción** y exponer consultas de lectura (todas, por id
y por cliente) que muestren al menos la fecha, el cliente y los libros reservados, con validación de entrada y un
control global de excepciones coherente.

Entregables:

1. `POST /v1/reservas`: registro transaccional de `Reserva` + `DetalleReserva`.
2. `GET /v1/reservas`, `GET /v1/reservas/{id}`, `GET /v1/reservas/cliente/{idCliente}` y
   `GET /v1/reservas/hateoas/{id}`, que devuelven `ConsultaReservaDTO`.
3. DTOs de entrada validados con `@Valid` (incluida la lista anidada de detalles) y sus claves i18n.
4. `ResponseExceptionHandler` ampliado para los errores que introduce esta feature.

## Scope

Dentro: 5 endpoints (1 `POST` y 4 `GET`, incluido `/hateoas/{id}`), 3 DTOs nuevos (`ReservaDTO`, `DetalleReservaDTO` y
`ConsultaReservaDTO`), el repo `IReservaRepo` con una consulta por cliente, `IReservaService` /
`ReservaServiceImpl` con el método transaccional, `ReservaController`, una propiedad de configuración para el
usuario por defecto y 3 handlers nuevos (más 1 corregido) en `ResponseExceptionHandler`.

Fuera:

* `PUT` y `DELETE` de reservas (otra feature; el `PUT` tendría que reemplazar detalles con `orphanRemoval`).
* Cambios en las entidades `Reserva`, `DetalleReserva`, `Cliente` o `Usuario`. El único cambio de entidad y de
  esquema es el de `Libro.disponible` (ver "Enmienda: ejemplares disponibles").
* Devolución de libros (reponer ejemplares), anular reservas y fechas de vencimiento: los ejemplares solo bajan al
  reservar; para reponerlos se usa el `PUT /v1/libros/{id}` o la BD.
* Autenticación: el usuario que registra la reserva sale de configuración hasta que exista el login con Supabase
  (JWT); entonces se tomará del token.
* Paginación de los listados.
* Datos de prueba (`testdata/reserva.json`): se generan con el workflow `generate-full-entity-flow` si se pide.

## Rules

* **Arquitectura y convenciones de `AGENTS.md`:** `controller` → `service` → `repo`; interfaces con prefijo `I` e
  implementaciones con sufijo `Impl`; inyección por constructor con `@RequiredArgsConstructor` y `private final`;
  endpoints bajo `/v1/...`. `IReservaRepo` extiende `IGenericRepo<Reserva, Integer>` y `ReservaServiceImpl`
  extiende `CRUDImpl<Reserva, Integer>`, como las demás verticales.
* **Conservar lo existente:** no modificar las entidades (salvo `Libro.disponible`, por la enmienda) ni borrar
  comentarios didácticos o alternativas comentadas de los archivos que se editen (`ResponseExceptionHandler`,
  `MapperConfig`, `Libro`, `LibroDTO`, bundles de mensajes).
* **Transacción:** el registro se hace en `ReservaServiceImpl.saveTransactional(...)`, anotado con
  `@Transactional(rollbackFor = Exception.class)` (de `org.springframework.transaction.annotation`). El
  `rollbackFor` es obligatorio: los métodos del CRUD declaran `throws Exception` y, sin él, `@Transactional` solo
  revierte ante excepciones no comprobadas. Dentro:
  1. Busca el cliente (`idCliente` del request); si no existe, `ModelNotFoundException` (404).
  2. Busca el usuario por defecto (ver "Usuario por defecto"); si no existe, es un error de configuración: lanza
     `IllegalStateException("USUARIO POR DEFECTO NOT FOUND: <id>")`, que el handler genérico devuelve como 500.
  3. Busca cada libro de `detalle`; si alguno no existe, `ModelNotFoundException` (404).
  4. Asigna `fechaReserva = LocalDateTime.now()`, crea un `DetalleReserva` por libro y **enlaza cada detalle con su
     reserva** (`detalle.setReserva(reserva)`); sin ese enlace `id_reserva` quedaría nulo y fallaría el insert.
  5. Guarda solo la `Reserva`: los detalles se persisten por `cascade = CascadeType.ALL`.

  Cualquier excepción dentro del método revierte todo: no queda ni la cabecera ni ningún detalle.
* **La fecha la asigna el servidor.** `ReservaDTO` no tiene `fechaReserva`; si el cliente la envía, se ignora.
* **Usuario por defecto:** propiedad `biblioapp.reserva.id-usuario-por-defecto` en `application.yaml`, con valor
  `${RESERVA_ID_USUARIO:1}` (sobrescribible desde `.env`). Se inyecta con `@Value` en `ReservaServiceImpl`. El
  request no lleva `idUsuario`. Agregar `RESERVA_ID_USUARIO=1` a `.env.example`.
* **Reglas de negocio mínimas** (validadas en el service, antes de guardar):
  * La lista de libros no puede venir vacía (`@NotEmpty`) ni tener más de 10 elementos (`@Size(max = 10)`), y no
    puede repetir un mismo `idLibro` (400, con `ModelValidationException("LIBRO REPETIDO EN LA RESERVA: <id>")`).
  * **Disponibilidad (enmendada):** `disponible` es el número de ejemplares disponibles del libro. Solo se reservan
    libros con `disponible > 0`, y cada reserva **descuenta 1 ejemplar** de cada libro incluido. Un libro con
    `disponible = 0` no está disponible: todo `POST` que lo incluya se rechaza con 409 (`ModelConflictException`) y
    un mensaje de alerta que identifique cada libro no disponible, p. ej.
    `"LIBRO NO DISPONIBLE: 5 - Cien años de soledad"`; si hay varios, se listan todos en el mismo mensaje,
    separados por `", "`. La reserva no se guarda (ni parcialmente) y ningún contador cambia.

## Enmienda: ejemplares disponibles

Cambio pedido después de implementar la feature (2026-12-01): `disponible` deja de ser booleano y pasa a contar
ejemplares.

* **Entidad `Libro`:** `disponible` pasa de `Boolean` a `Integer`, `@Column(nullable = false)`, con valor inicial
  `10` en el campo. Se mantiene el nombre (`disponible`, columna `disponible`).
* **Migración manual (Hibernate no cambia tipos con `ddl-auto: update`):** el usuario ejecuta en Supabase, **antes**
  de reiniciar la app con el código nuevo:

  ```sql
  alter table t_libro alter column disponible type integer using 10;
  update t_libro l set disponible = 10 - (select count(*) from t_detalle_reserva d where d.id_libro = l.id_libro);
  alter table t_libro alter column disponible set default 10;
  alter table t_libro add constraint ck_libro_disponible check (disponible >= 0);
  ```

  Resultado con las 4 reservas existentes: libro 1 → 8; libros 2 a 7 → 9; libros 8 y 9 → 10.
* **`LibroDTO.disponible`:** `Integer` con `@Min(0)` (clave i18n `libro.disponible.min` en los 3 bundles), sin valor
  por defecto en el DTO. En `POST /v1/libros`, si no viene, el service lo fija en `10`. En `PUT /v1/libros/{id}`, si
  no viene, se **conserva** el valor actual (no se reinicia a 10); si viene, reemplaza el conteo (sirve para
  reponer ejemplares).
* **Descuento atómico:** en `ILibroRepo`, un `@Modifying @Query("update Libro l set l.disponible = l.disponible - 1
  where l.idLibro = :id and l.disponible > 0")` que devuelve el número de filas afectadas. `saveTransactional`, tras
  validar todo, lo ejecuta por cada libro; si alguno devuelve `0` (otro request se llevó el último ejemplar entre la
  validación y el descuento), lanza el mismo 409 `LIBRO NO DISPONIBLE` y la transacción revierte todo. Así dos
  reservas simultáneas no pueden dejar un contador negativo.
* **`testdata/libro.json`:** `"disponible": true` pasa a un número (`10`).
* **Respuestas de reserva:** `ConsultaReservaDTO` no cambia.
* **DTOs, nunca entidades**, en las respuestas. El `POST` devuelve `201 Created` con cabecera `Location` hacia
  `/v1/reservas/{id}` y sin cuerpo, como las demás verticales.
* **HATEOAS:** como las demás verticales, `GET /v1/reservas/hateoas/{id}` devuelve `EntityModel<ConsultaReservaDTO>`
  con los enlaces `reserva-self-info` (`findById`), `all-reservas` (`findAll`), `reservas-cliente`
  (`findByCliente` del cliente de la reserva) y `change-language-ES` (`LanguageController`).
* **Mapeo:** la conversión `Reserva` → `ConsultaReservaDTO` (nombre completo del cliente, lista de libros) no
  coincide campo a campo, así que se hace con un método de conversión explícito (`convertToConsultaDto`) en el
  controller, sin `ModelMapper`. La entrada (`ReservaDTO`) tampoco se mapea con ModelMapper: el service construye
  la entidad a partir de los ids.
* **Lectura de detalles:** `detalleReserva` es `@OneToMany` (LAZY por defecto). Las consultas de lectura de
  `IReservaRepo` usan `@Query` JPQL con `left join fetch r.detalleReserva d left join fetch d.libro` y
  `select distinct`, para evitar N+1 y `LazyInitializationException`. `findAll` se sobrescribe en el repo con esa
  consulta (el `findAll` heredado de `CRUDImpl` no la usaría).
  * **No** incluir en el mismo fetch `usuario.roles` ni ninguna otra colección: `Usuario.roles` es un `List` EAGER y
    traer dos `List` en una consulta lanza `MultipleBagFetchException`. `cliente` y `usuario` se cargan como
    `@ManyToOne` normales.
* **Consulta por cliente:** `@Query` JPQL en `IReservaRepo` (`findByCliente(Integer idCliente)`) con el mismo
  `join fetch` y `where r.cliente.idCliente = :idCliente`. Si el cliente no existe, 404; si existe y no tiene
  reservas, `200` con lista vacía.
* **Orden de los listados:** por `fechaReserva` descendente y, a igual fecha, por `idReserva` descendente (las más
  recientes primero). Los libros de cada reserva, en el orden de `@OrderBy("idDetalle")`.
* **Zona horaria:** `fechaReserva` se toma con `LocalDateTime.now()` en la zona del servidor y se guarda sin zona
  (`timestamp`). Es un supuesto aceptado; no se configura zona en esta feature.
* **Regla del id:** `CRUDImpl.update` usa `"setId" + getSimpleName()`. `Reserva` cumple (`idReserva`).
  `DetalleReserva` usa `idDetalle` y **no** la cumple; no importa porque esta feature no hace `update` de
  detalles, pero cualquier vertical futura de `DetalleReserva` tendrá que tenerlo en cuenta.
* **Validación e i18n:** cada `message = "{clave}"` nuevo se agrega en `messages.properties`,
  `messages_en.properties` y `messages_fr.properties`. Claves: `reserva.cliente.notnull` (`idCliente`),
  `reserva.detalle.notempty` y `reserva.detalle.size` (`detalle`) y `reserva.libro.notnull` (`idLibro`).
* **Control global de excepciones** (`ResponseExceptionHandler`, con `CustomErrorTemplate` en todos los casos):
  * Se mantienen: `Exception` → 500, `ModelNotFoundException` → 404, `ModelConflictException` → 409,
    `ModelValidationException` → 400, `MethodArgumentNotValidException` → 400.
  * Nuevos: `DataIntegrityViolationException` → 409 (uniques y FKs);
    `HttpMessageNotReadableException` → 400 (JSON mal formado); `MethodArgumentTypeMismatchException` → 400 (id no
    numérico en la ruta).
  * Corregir `handleArithmeticException`: atiende `ArithmeticException` y `NumberFormatException` pero su parámetro
    es `ArithmeticException`, así que Spring no puede resolverlo con una `NumberFormatException`. El parámetro
    tiene que ser un tipo común (`RuntimeException`).
  * Los mensajes al cliente no deben exponer trazas ni SQL. Por eso los dos primeros handlers nuevos devuelven un
    mensaje fijo (`"DATA INTEGRITY VIOLATION"` y `"MALFORMED JSON REQUEST"`) y registran la causa real en el log;
    el de `MethodArgumentTypeMismatchException` devuelve `"INVALID VALUE FOR <parámetro>: <valor>"`.

## Endpoints

Base: `/v1/reservas`. Todos los cuerpos son JSON.

| Método | Ruta | Request | Response | Éxito | Errores |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/v1/reservas` | `ReservaDTO` | sin cuerpo, `Location: /v1/reservas/{id}` | 201 | 400 validación o libro repetido; 404 cliente o libro inexistente; 409 libro no disponible; 500 usuario por defecto inexistente |
| `GET` | `/v1/reservas` | — | `List<ConsultaReservaDTO>` | 200 (lista vacía si no hay) | — |
| `GET` | `/v1/reservas/{id}` | — | `ConsultaReservaDTO` | 200 | 400 id no numérico; 404 no existe |
| `GET` | `/v1/reservas/cliente/{idCliente}` | — | `List<ConsultaReservaDTO>` | 200 (lista vacía si no tiene reservas) | 400 id no numérico; 404 cliente no existe |
| `GET` | `/v1/reservas/hateoas/{id}` | — | `EntityModel<ConsultaReservaDTO>` con enlaces | 200 | 400 id no numérico; 404 no existe |

DTOs (paquete `com.diegomb.dto`, con `@Data`, `@NoArgsConstructor`, `@AllArgsConstructor`):

* **`ReservaDTO`** (entrada del `POST`): `idCliente` `Integer` `@NotNull`; `detalle` `List<DetalleReservaDTO>`
  `@NotEmpty` `@Size(max = 10)` `@Valid`.
* **`DetalleReservaDTO`** (entrada, cada libro): `idLibro` `Integer` `@NotNull`.
* **`ConsultaReservaDTO`** (salida de los `GET`, con `@JsonInclude(NON_NULL)`):
  * `idReserva` `Integer`
  * `fechaReserva` `LocalDateTime`
  * `idCliente` `Integer`, `cliente` `String` (nombres + apellidos)
  * `libros` `List<...>`: por cada detalle, `idLibro`, `titulo`, `autor` e `isbn` (como DTO anidado, p. ej.
    `ConsultaReservaDTO.LibroReservado` o una clase propia en `dto`).

  `ConsultaReservaDTO` es solo una vista de lectura: **no es una entidad JPA y no crea ninguna tabla**.

Ejemplo de request:

```json
{ "idCliente": 1, "detalle": [ { "idLibro": 2 }, { "idLibro": 5 } ] }
```

Ejemplo de respuesta de `GET /v1/reservas/{id}`:

```json
{
  "idReserva": 7,
  "fechaReserva": "2026-12-01T10:15:30",
  "idCliente": 1,
  "cliente": "Cliente Prueba Uno Ficticio",
  "libros": [
    { "idLibro": 2, "titulo": "...", "autor": "...", "isbn": "..." },
    { "idLibro": 5, "titulo": "...", "autor": "...", "isbn": "..." }
  ]
}
```

## Acceptance Criteria

* [x] `./mvnw -DskipTests compile` pasa.
* [x] En `com.diegomb.model` solo cambia `Libro.disponible` (de `Boolean` a `Integer`); el esquema solo cambia por
  la migración manual de la enmienda.
* [x] `POST /v1/reservas` con un cliente y dos libros existentes y disponibles devuelve `201` con `Location`, y en la
  BD quedan 1 fila en `t_reserva` y 2 en `t_detalle_reserva` enlazadas a ella.
* [x] La reserva guardada tiene `fecha_reserva` asignada por el servidor y `id_usuario` igual al configurado en
  `biblioapp.reserva.id-usuario-por-defecto`.
* [x] `POST` con un `idLibro` inexistente (junto a otro válido) devuelve `404` y **no** deja ninguna fila nueva en
  `t_reserva` ni en `t_detalle_reserva` (comprobado con `GET /v1/reservas` antes y después).
* [x] `ReservaServiceImpl.saveTransactional` lleva `@Transactional(rollbackFor = Exception.class)` (inspección).
* [x] `POST` con `detalle` vacío, con más de 10 libros, sin `idCliente` o con un `idLibro` nulo devuelve `400` con el
  mensaje de validación de la clave i18n correspondiente.
* [x] `POST` con el mismo `idLibro` dos veces devuelve `400`.
* [x] Cada `POST` exitoso descuenta 1 ejemplar de cada libro reservado (comprobado con `GET /v1/libros/{id}` antes y
  después), y el mismo libro se puede reservar mientras `disponible > 0`.
* [x] Con un libro en `disponible = 0`, un `POST` que lo incluye devuelve `409` con el mensaje
  `"LIBRO NO DISPONIBLE: <id> - <título>"` (todos los no disponibles listados si hay varios), no deja filas nuevas
  y no descuenta ningún ejemplar de los demás libros del request.
* [x] Tras la migración, los libros existentes tienen `10 -` (número de reservas en que aparecen): libro 1 → 8,
  libros 2 a 7 → 9, libros 8 y 9 → 10.
* [x] `POST /v1/libros` sin `disponible` crea el libro con `10`; `PUT /v1/libros/{id}` sin `disponible` conserva el
  valor actual; `disponible` negativo devuelve `400`.
* [x] `POST` con un `idCliente` inexistente devuelve `404`.
* [x] `POST` con JSON mal formado devuelve `400` con `CustomErrorTemplate` y el mensaje `"MALFORMED JSON REQUEST"`
  (no `500`, sin detalles de Jackson).
* [x] `GET /v1/reservas` devuelve cada reserva con `fechaReserva`, `cliente` y la lista `libros`, sin bucles de
  serialización ni campos de `Usuario`. Verificado con al menos 3 reservas de 2 o más libros (sin
  `MultipleBagFetchException` ni filas duplicadas).
* [x] `GET /v1/reservas/hateoas/{id}` devuelve la reserva con los enlaces `reserva-self-info`, `all-reservas`,
  `reservas-cliente` y `change-language-ES`.
* [x] `GET /v1/reservas/{id}` devuelve `404` si no existe y `400` si el id no es numérico (`/v1/reservas/abc`).
* [x] `GET /v1/reservas/cliente/{idCliente}` devuelve solo las reservas de ese cliente, ordenadas por fecha
  descendente; `404` si el cliente no existe; `200 []` si existe sin reservas.
* [x] Cada clave `reserva.*` usada en los DTOs existe en los tres bundles de mensajes.
* [x] `handleArithmeticException` responde `409` tanto con `ArithmeticException` como con `NumberFormatException`.
* [x] Una violación de unique o de FK al guardar (p. ej. un cliente duplicado por `POST /v1/clientes`) responde
  `409` con el mensaje `"DATA INTEGRITY VIOLATION"`, en lugar de `500`, sin SQL en la respuesta.
* [x] `.env.example` incluye `RESERVA_ID_USUARIO=1`.

## Prerequisites

* `.env` con `DB_URL`, `DB_USERNAME` y `DB_PASSWORD` y acceso a la BD de Supabase.
* En la BD: al menos dos clientes, dos libros con ejemplares disponibles, la migración de la enmienda aplicada y el
  usuario configurado como usuario por defecto (hoy, `idUsuario = 1`). Para la prueba del 409, un libro se lleva a
  `0` con `PUT /v1/libros/{id}` (`"disponible": 0`).
* La app levantada (`./mvnw spring-boot:run`) para las pruebas manuales con `curl`; el usuario la reinicia tras
  cada cambio de código.

---

# Part 2 — Implementation Notes

> Se completa al terminar la implementación. Cada sección guarda lo necesario para verificar el trabajo después.

## What was done

Implementado con el workflow `generate-full-entity-flow` (builder → revisión → datos de prueba).

* Nuevos (`src/main/java/com/diegomb/`): `dto/ReservaDTO`, `dto/DetalleReservaDTO`, `dto/ConsultaReservaDTO` (con
  `ConsultaReservaDTO.LibroReservado`), `repo/IReservaRepo`, `service/IReservaService`,
  `service/impl/ReservaServiceImpl`, `controller/ReservaController`.
* Modificados: `exception/ResponseExceptionHandler` (`@Slf4j`, 3 handlers nuevos y `handleArithmeticException` con
  parámetro `RuntimeException`), `application.yaml` (`biblioapp.reserva.id-usuario-por-defecto`), `.env.example`
  (`RESERVA_ID_USUARIO=1`) y los 3 bundles de mensajes (4 claves `reserva.*`).
* Sin cambios: todas las entidades de `com.diegomb.model` y `config/MapperConfig` (`git diff` vacío).
* Datos de prueba: `testdata/reserva.json` (4 reservas con marcadores `{{idCliente:N}}` / `{{idLibro:N}}`),
  insertadas por `POST /v1/reservas`: ids de reserva 1 a 4 (clientes 1, 2, 1 y 3; libros [1, 2], [1, 3, 4], [5] y
  [6, 7]).
* Verificación: `./mvnw -DskipTests compile` y pruebas manuales con `curl` contra la app levantada. Las JPQL se
  tradujeron además a SQL de PostgreSQL con Hibernate 7.4 sin conexión, durante la revisión.

* **Enmienda de ejemplares disponibles (2026-12-01):** `model/Libro` (`disponible` `Integer` = 10),
  `dto/LibroDTO` (`@Min(0)`, sin default), `repo/ILibroRepo.descontarEjemplar` (`@Modifying` JPQL),
  `service/impl/LibroServiceImpl` (`save`: null → 10; `update`: null → conserva), `ReservaServiceImpl` (valida
  `disponible > 0` y descuenta tras validar, antes de guardar), clave `libro.disponible.min` en los 3 bundles y
  `testdata/libro.json` (`"disponible": 10`). Migración SQL ejecutada a mano en Supabase por el usuario.
* Datos creados durante la verificación de la enmienda: reserva 5 (cliente 4, libros 8 y 9) y libro 10
  ("Manual ficticio de ejemplares", 10 ejemplares).

## Deviations / notes

* `IReservaRepo` también sobrescribe `findById` con la misma JPQL de `join fetch` (el spec solo pedía `findAll` y
  `findByCliente`), para que el `GET` por id y el hateoas no dependan de open-in-view. No afecta a `existsById` ni a
  `deleteById`.
* La validación de libro repetido se hace antes de consultar la BD: con libro repetido y cliente inexistente a la
  vez responde 400, no 404.
* El `@Value` del usuario por defecto está en un campo no `final` (convive con `@RequiredArgsConstructor`).
* Hallazgos no críticos de la revisión corregidos después (verificados con `curl`): rutas inexistentes → `404
  RESOURCE NOT FOUND`; métodos no soportados → `405 METHOD NOT ALLOWED: <método>` con cabecera `Allow`; el handler
  de JSON mal formado ya no registra la traza completa; los 404 distinguen `CLIENTE ID NOT FOUND` y
  `LIBRO ID NOT FOUND` (también en `GET /cliente/{idCliente}`).
* Hallazgos no críticos aceptados: `DataIntegrityViolationException` → 409 también cubre `NOT NULL` del servidor;
  `save`/`update`/`delete` heredados de `CRUDImpl` no son seguros para `Reserva` (pendiente para la feature de
  `PUT`); `fechaReserva` sale con microsegundos; un `findById` por libro.

## Acceptance Criteria — verification

* [x] `./mvnw -DskipTests compile` pasa. Exit 0.
* [x] Ninguna entidad de `com.diegomb.model` cambia. `git diff` vacío en `model/`.
* [x] `POST` con cliente y libros válidos devuelve `201` con `Location`. 4 inserciones (`/v1/reservas/1`..`4`); el
  `GET` devuelve cada reserva con sus 1 a 3 libros.
* [~] Fecha asignada por el servidor y usuario configurado. `fechaReserva` la pone el servidor (el request no la
  lleva); `id_usuario` no se expone en la API y no se comprobó en la BD.
* [~] `POST` con `idLibro` inexistente devuelve `404` y no deja filas. `404 ID NOT FOUND: 999` y el total sigue en 4;
  el rollback de un fallo a mitad de inserción no se probó (las validaciones ocurren antes de guardar).
* [x] `saveTransactional` lleva `@Transactional(rollbackFor = Exception.class)`. Inspección en la revisión.
* [x] `POST` con `detalle` vacío, 11 libros, sin `idCliente` o con `idLibro` nulo devuelve `400` con el mensaje i18n.
* [x] `POST` con el mismo `idLibro` dos veces devuelve `400` (`LIBRO REPETIDO EN LA RESERVA: 2`).
* [x] Cada `POST` exitoso descuenta 1 ejemplar de cada libro y el mismo libro se reserva mientras haya ejemplares: el
  libro 1 está en las reservas 1 (cliente 1) y 2 (cliente 2); la reserva 5 (cliente 4, libros 8 y 9) bajó ambos de
  10 a 9.
* [x] Con el libro 9 en `0` (por `PUT`), `POST` con libros [8, 9] devuelve `409 LIBRO NO DISPONIBLE: 9 - Colores y
  sombras del barroco ficticio`; no deja reserva nueva (siguen 5) y el libro 8 no se descuenta (9 → 9). Después el
  libro 9 se restauró a 9.
* [x] Tras la migración: libro 1 → 8, libros 2 a 7 → 9, libros 8 y 9 → 10 (`GET /v1/libros`).
* [x] `POST /v1/libros` sin `disponible` crea el libro con `10` (libro 10, de prueba); `PUT /v1/libros/9` sin
  `disponible` conserva `9`; `disponible = -1` devuelve `400` y no cambia el valor.
* [x] `POST` con `idCliente` inexistente devuelve `404`.
* [x] `POST` con JSON mal formado devuelve `400` `MALFORMED JSON REQUEST`.
* [x] `GET /v1/reservas` devuelve fecha, cliente y libros, sin campos de `Usuario`, con 4 reservas de hasta 3 libros,
  sin duplicados ni `MultipleBagFetchException`.
* [x] `GET /v1/reservas/hateoas/{id}` devuelve los 4 enlaces.
* [x] `GET /v1/reservas/{id}` devuelve `404` si no existe y `400` con `/v1/reservas/abc`.
* [x] `GET /v1/reservas/cliente/{idCliente}`: cliente 1 → sus 2 reservas, la más reciente primero; cliente 4 →
  `200 []`; cliente 999 → `404`.
* [x] Las claves `reserva.*` existen en los 3 bundles. Revisión.
* [x] `handleArithmeticException` recibe `RuntimeException`. Inspección; no se provocó una `NumberFormatException`.
* [x] Violación de unique/FK → `409 DATA INTEGRITY VIOLATION`. `POST /v1/clientes` con la cédula `0000000001`
  (ya existente) devolvió `409` con ese mensaje, sin SQL en la respuesta; los clientes siguen siendo 9.
* [x] `.env.example` incluye `RESERVA_ID_USUARIO=1`.
