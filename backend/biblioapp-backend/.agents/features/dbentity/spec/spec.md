# DB Entities — Modelo JPA generado desde el diagrama

| | |
| --- | --- |
| **Status** | Done |
| **Date** | 2026-11-29 |
| **Scope** | `biblioapp-backend` |
| **Affects** | `com.diegomb.model.*`, generado `.agents/features/dbentity/resources/sql_output/schema-backup.sql` |
| **Reference** | `.agents/features/dbentity/resources/db_diagram_mb.png` (fuente de verdad de tablas y relaciones) |

> Parte 1: especificación. Parte 2: notas de implementación (completada).

---

# Part 1 — Specification

## Problem

El proyecto parte prácticamente vacío: una aplicación Spring Boot con JPA configurado y, como mucho, un par de
entidades escritas a mano como demostración (`Categoria`, `Libro`). El modelo de persistencia completo solo existe
como imagen, `db_diagram_mb.png`, que ningún compilador puede leer y nadie puede comparar.

Escribir esas diez tablas a mano es lento y, peor aún, falla en silencio: una clave foránea que falta, un `length`
que no coincide, un nombre de columna que Hibernate deriva distinto. Y aun cuando las entidades existan, no hay SQL
en ningún lado: `ddl-auto` construye el esquema en memoria al arrancar, así que recrear la base de datos sin el
código fuente es imposible.

## Goal

Completar el modelo JPA de `com.diegomb.model` a partir del diagrama y **generar el script SQL del esquema
resultante como respaldo**.

Dos entregables:

1. Las clases de entidad en `src/main/java/com/diegomb/model/`.
2. `.agents/features/dbentity/resources/sql_output/schema-backup.sql`: el DDL del esquema que crean esas entidades.
   La aplicación nunca lo ejecuta. Lo ejecuta una persona, con un solo comando, para reconstruir las diez tablas
   en una base de datos vacía.

## Scope

Dentro: las diez tablas del diagrama, que son ocho entidades más dos tablas intermedias sin clase propia, y el
script SQL de respaldo.

Fuera: DTOs, repositorios, servicios, controladores, datos semilla, Flyway/Liquibase y cualquier cosa que no esté
en el diagrama. La única excepción es `Libro.fotoUrl`, que ya existe en el código. Esta feature solo crea las
tablas y sus dependencias. Poblarlas, incluidos los ids fijos de `Usuario`, `Rol` y `Menu`, corresponde a un spec
posterior.

## Rules

* **Conservar lo existente.** `Categoria` y `Libro` se mantienen tal como están, con sus comentarios didácticos y
  el campo `fotoUrl` de `Libro`. Solo se crean las seis clases que faltan. El paquete termina con exactamente
  ocho entidades.
* `jakarta.persistence.*` y Lombok `@Data @NoArgsConstructor @AllArgsConstructor
  @EqualsAndHashCode(onlyExplicitlyIncluded = true)`, con `@EqualsAndHashCode.Include` en el id. Sin lógica de
  negocio.
* **Relación bidireccional sin bucle.** `Reserva.detalleReserva` y `DetalleReserva.reserva` se apuntan entre sí, y
  el `toString()` de `@Data` recorrería ambos lados sin fin (`StackOverflowError`). El lado hijo,
  `DetalleReserva.reserva`, lleva `@ToString.Exclude`. Es la única excepción a las anotaciones Lombok de la regla
  anterior.
* Los campos van en camelCase y las columnas se derivan en snake_case. `@Column(name = ...)` solo donde se indique.
* **Todas las tablas** llevan el prefijo `t_` mediante `@Table(name = "t_...")`. Esto incluye las tablas
  intermedias de los `@JoinTable`.
* Ids `Integer` con `@GeneratedValue(strategy = GenerationType.IDENTITY)`, salvo `Usuario`, `Rol` y `Menu`: su id
  se **asigna a mano** y no llevan `@GeneratedValue` (son filas de catálogo que se cargan con ids fijos). Los
  usuarios también se crean a mano: el registro de usuarios desde la app no forma parte del proyecto.
* Cada `@ManyToOne` lleva `@JoinColumn(name = ..., nullable = false, foreignKey = @ForeignKey(name = "fk_..."))`,
  con los nombres en minúsculas.
* Cada `@JoinTable` declara `foreignKey` e `inverseForeignKey` con nombre, también en minúsculas, y un
  `uniqueConstraints` con nombre sobre el par de columnas. Con `List` Hibernate no crea clave primaria en la tabla
  intermedia, así que sin esta restricción se podría asignar dos veces el mismo rol.
* El diagrama se sigue literalmente, salvo `Libro.fotoUrl`.

## Entity Model

Notación: `!` = `nullable = false`; número = `length`. Un id sin marca es una PK identity.

* **t_categoria** (`Categoria`, ya existe): id_categoria, nombre 50!, descripcion 150!, estado `Boolean`! (por
  defecto `true`).
* **t_libro** (`Libro`, ya existe): id_libro, titulo 255!, autor 150!, isbn 17!, foto_url 250 (fuera del
  diagrama, opcional), disponible `Integer`! (ejemplares disponibles, por defecto `10`; ver nota de 2026-12-01), categoria → t_categoria
  (`fk_libro_categoria`).
* **t_cliente** (`Cliente`): id_cliente, nombres 100!, apellidos 100!, cedula 10! unique, email 100! unique.
* **t_reserva** (`Reserva`): id_reserva, fecha_reserva `LocalDateTime`!, cliente → t_cliente
  (`fk_reserva_cliente`), usuario → t_usuario (`fk_reserva_usuario`),
  detalleReserva `List<DetalleReserva>` `@OneToMany(mappedBy = "reserva", cascade = CascadeType.ALL, orphanRemoval = true)`
  con `@OrderBy("idDetalle")`, para que los detalles salgan siempre en orden de creación.
* **t_detalle_reserva** (`DetalleReserva`): id_detalle, reserva → t_reserva (`fk_detalle_reserva_reserva`,
  con `@ToString.Exclude`), libro → t_libro (`fk_detalle_reserva_libro`).
* **t_usuario** (`Usuario`): id_usuario asignado, nombre_usuario 50! unique, supabase_user_id 40! (id del usuario en Supabase Auth),
  correo_electronico 100! unique, habilitado `boolean` primitivo!,
  roles `List<Rol>` `@ManyToMany(fetch = FetchType.EAGER)` `@JoinTable` `t_usuario_rol`.
* **t_rol** (`Rol`): id_rol asignado, nombre 30! unique, descripcion 150!.
* **t_menu** (`Menu`): id_menu asignado, icono 50!, nombre 50!, ruta 100!,
  roles `List<Rol>` `@ManyToMany(fetch = FetchType.EAGER)` `@JoinTable` `t_menu_rol`.

Relaciones mínimas:

* Un `Libro` pertenece a una `Categoria`.
* Una `Reserva` pertenece a un `Cliente` y la registra un `Usuario`.
* Una `Reserva` contiene uno o más `DetalleReserva`.
* Cada `DetalleReserva` referencia un `Libro`.
* `Usuario` y `Menu` se relacionan con `Rol` de muchos a muchos.

El modelo garantiza las relaciones obligatorias (FKs `not null`), pero **no** que una reserva tenga al menos un
detalle: eso no se puede expresar con una restricción de tabla. El "uno o más" es una validación que hará el
servicio de reservas, fuera del alcance de esta feature.

Tampoco se actualiza aquí `Libro.disponible` al reservar un libro. También le corresponde al servicio de
reservas; queda pendiente para esa feature.

Las tablas intermedias no tienen clase de entidad. En `referencedColumnName` va el nombre del **campo**:

```java
@JoinTable(name = "t_usuario_rol",
        joinColumns = @JoinColumn(name = "id_usuario", referencedColumnName = "idUsuario"),
        inverseJoinColumns = @JoinColumn(name = "id_rol", referencedColumnName = "idRol"),
        foreignKey = @ForeignKey(name = "fk_usuario_rol_usuario"),
        inverseForeignKey = @ForeignKey(name = "fk_usuario_rol_rol"),
        uniqueConstraints = @UniqueConstraint(name = "uk_usuario_rol",
                columnNames = {"id_usuario", "id_rol"}))
```

`t_menu_rol` es igual, con `id_menu` / `idMenu`, las FKs `fk_menu_rol_menu` / `fk_menu_rol_rol` y la restricción
`uk_menu_rol`.

## SQL Backup Script

`.agents/features/dbentity/resources/sql_output/schema-backup.sql`: al ejecutarlo contra una base de datos vacía,
aparecen las diez tablas.

Se genera sin arrancar la app ni conectarse a la base de datos. Un test JUnit desechable construye un `Metadata`
de Hibernate con las ocho clases y llama a `SchemaCreatorImpl.generateCreationCommands(metadata, false)`
(`SchemaExport` ya no existe en Hibernate 7), con esta configuración:

```
hibernate.dialect                  = org.hibernate.dialect.PostgreSQLDialect
hibernate.physical_naming_strategy = org.hibernate.boot.model.naming.PhysicalNamingStrategySnakeCaseImpl
hibernate.implicit_naming_strategy = org.springframework.boot.hibernate.SpringImplicitNamingStrategy
hibernate.boot.allow_jdbc_metadata_access = false
```

El script lleva primero las sentencias `create table` y después las `alter table ... add constraint`. Al
terminar, se borra el test.

## Acceptance Criteria

* [ ] Las ocho entidades existen en `com.diegomb.model` y todas las columnas del diagrama están mapeadas.
* [ ] `Categoria` y `Libro` conservan su contenido actual (comentarios y `fotoUrl` incluidos).
* [ ] `./mvnw -DskipTests compile` pasa.
* [ ] Al arrancar se crean las diez tablas del diagrama, todas con el prefijo `t_`.
* [ ] `t_usuario`, `t_rol` y `t_menu` aceptan una fila con un id elegido a mano; las otras cinco tablas con
  entidad lo generan.
* [ ] Cada `@ManyToOne` y cada `@JoinTable` declaran `@ForeignKey` con nombre, en minúsculas, y esos nombres
  exactos (11 FKs) aparecen en la base de datos.
* [ ] Un libro no se puede guardar sin categoría, ni una reserva sin cliente o usuario, ni un detalle sin reserva
  o libro.
* [ ] Guardar una `Reserva` con su lista `detalleReserva` persiste las filas de `t_detalle_reserva` por cascade, y
  borrar la `Reserva` las elimina.
* [ ] `cedula`, `email` del cliente, `nombre_usuario`, `correo_electronico` y `nombre` del rol rechazan duplicados.
* [ ] `t_usuario_rol` y `t_menu_rol` rechazan el mismo par dos veces (`uk_usuario_rol`, `uk_menu_rol`).
* [ ] Al leer una `Reserva`, su lista `detalleReserva` llega ordenada por `idDetalle`.
* [ ] `DetalleReserva.reserva` lleva `@ToString.Exclude`, y llamar a `toString()` sobre una `Reserva` con detalles
  no produce `StackOverflowError`.
* [ ] `.agents/features/dbentity/resources/sql_output/schema-backup.sql` existe y contiene las diez tablas con sus
  claves foráneas con nombre.

## Prerequisites

En el classpath: `spring-boot-starter-data-jpa`, el driver de PostgreSQL y Lombok. `ddl-auto: update` y un `.env`
con acceso a la base de datos para verificar los criterios en tiempo de ejecución.

---

# Part 2 — Implementation Notes

> Se completa al terminar la implementación. Cada sección guarda lo necesario para verificar el trabajo después.

## What was done

- Entidades nuevas en `src/main/java/com/diegomb/model/`: `Cliente`, `Reserva`, `DetalleReserva`, `Usuario`, `Rol`,
  `Menu`. Siguen las reglas de la Parte 1: Lombok `@Data @NoArgsConstructor @AllArgsConstructor
  @EqualsAndHashCode(onlyExplicitlyIncluded = true)`, `@EqualsAndHashCode.Include` en el id, `@Table(name = "t_...")`,
  ids `IDENTITY` salvo `Usuario`/`Rol`/`Menu` (asignados a mano, sin `@GeneratedValue`), FKs con nombre,
  `@OrderBy("idDetalle")` y `cascade = ALL` + `orphanRemoval` en `Reserva.detalleReserva`, `@ToString.Exclude` en
  `DetalleReserva.reserva` y `@JoinTable` (`t_usuario_rol`, `t_menu_rol`) con `foreignKey`, `inverseForeignKey` y
  `uniqueConstraints` con nombre.
- `Categoria` y `Libro` no se tocaron (git no muestra cambios en ellos).
- `resources/sql_output/schema-backup.sql`: generado con un test JUnit desechable (`SchemaBackupGeneratorTest`) que
  arma un `StandardServiceRegistry` con la configuración de la Parte 1, construye el `Metadata` con las ocho clases
  vía `MetadataSources.addAnnotatedClass` y llama a
  `new SchemaCreatorImpl(registry).generateCreationCommands(metadata, false)`. Los comandos se agrupan en `create table`
  y luego `alter table`, cada uno terminado en `;`. Se ejecutó con `./mvnw test -Dtest=SchemaBackupGeneratorTest`
  (sin conexión a la BD) y el test se borró inmediatamente después. Resultado: 10 `create table` + 9 `alter table`.
- Verificación en tiempo de ejecución con otro test desechable (`DbEntityVerifyTest`, `@SpringBootTest` +
  `@Transactional`, revertido al terminar y luego borrado): consultó `information_schema` y probó persistencia,
  cascade, orden, ids manuales, `toString()` y borrado. Ningún dato quedó en la BD.
- Versiones resueltas: Spring Boot 4.1.3, Hibernate ORM 7.4.15.Final, Java 25.

## Deviations / notes

- **FKs: 9, no 11.** El modelo tiene 5 `@ManyToOne` (libro→categoria, reserva→cliente, reserva→usuario,
  detalle→reserva, detalle→libro) y 2 `@JoinTable` con 2 FKs cada uno: 5 + 4 = 9. El "11 FKs" del criterio es un
  error de conteo del spec; todas las relaciones del diagrama tienen su FK con nombre.
- **Tablas intermedias sin PK.** Como indica la Parte 1, con `List` Hibernate no genera clave primaria en
  `t_usuario_rol`/`t_menu_rol` (el diagrama las marca PK,FK); la unicidad del par la garantizan `uk_usuario_rol` y
  `uk_menu_rol`.
- **Unique de columnas sin nombre.** `@Column(unique = true)` genera `unique` en línea en el DDL; en la BD Hibernate
  las nombra con un hash (`uk88pl1f...`). El spec no pedía nombres para estas.
- **DDL emitido.** Hibernate emite `alter table if exists ... add constraint ... references <tabla>` (sin columna
  referenciada explícita, se usa la PK) y `fecha_reserva timestamp(6)`. Las columnas salen en orden alfabético
  después del id (orden propio de Hibernate). No se usó `SchemaExport`; la API `SchemaCreatorImpl` existía tal cual
  en 7.4.15, sin desviaciones.
- **Efectos en la BD.** Al arrancar el contexto en la verificación, `ddl-auto: update` creó las tablas nuevas en la
  BD (comportamiento normal de la app). Los datos de prueba se revirtieron, pero los contadores identity de algunas
  tablas avanzaron (p. ej. `t_detalle_reserva` empezará en 4); no afecta la funcionalidad.
- **`contrasena_hash` → `supabase_user_id` (2026-12-01).** La autenticación pasa a Supabase Auth, así que
  `Usuario` guarda el id del usuario de Supabase (`supabase_user_id varchar(40) not null`) en vez del hash BCrypt.
  `ddl-auto: update` agregó la columna nueva pero no borra columnas: `contrasena_hash` se eliminó a mano en Supabase
  (`alter table t_usuario drop column contrasena_hash;`) porque, al seguir `not null`, hacía fallar todo insert.
  `schema-backup.sql` ya refleja el esquema nuevo.
- **`Libro.disponible`: `Boolean` → `Integer` (2026-12-01).** Por la enmienda de la feature `consult-reserva`,
  `disponible` cuenta los ejemplares disponibles (10 al crear un libro; cada reserva descuenta 1; con 0 no se puede
  reservar). `ddl-auto: update` no cambia el tipo de una columna, así que la migración se hizo a mano en Supabase
  (`alter column disponible type integer`, conteo inicial `10 -` reservas existentes, default `10` y
  `ck_libro_disponible check (disponible >= 0)`, que no está en el mapeo JPA). `schema-backup.sql` ya lo refleja.

## Acceptance Criteria — verification

* [x] Las ocho entidades existen en `com.diegomb.model` y todas las columnas del diagrama están mapeadas.
  Inspección contra `db_diagram_mb.png` y DDL generado.
* [x] `Categoria` y `Libro` conservan su contenido actual (comentarios y `fotoUrl` incluidos). `git status`/diff sin
  cambios en esos archivos.
* [x] `./mvnw -DskipTests compile` pasa. Exit code 0.
* [x] Al arrancar se crean las diez tablas del diagrama, todas con el prefijo `t_`. `information_schema.tables`
  tras levantar el contexto: las 10 tablas `t_*`.
* [x] `t_usuario`, `t_rol` y `t_menu` aceptan una fila con un id elegido a mano; las otras cinco tablas con entidad lo
  generan. `is_identity` = NO en las tres y YES en las cinco; se insertaron y releyeron filas con id 987654
  (revertidas).
* [~] Cada `@ManyToOne` y cada `@JoinTable` declaran `@ForeignKey` con nombre, en minúsculas, y esos nombres exactos
  aparecen en la base de datos. Verificado en BD: los 9 nombres existen. El "11" del criterio no corresponde al modelo
  (ver Deviations).
* [x] Un libro no se puede guardar sin categoría, ni una reserva sin cliente o usuario, ni un detalle sin reserva o
  libro. `is_nullable = NO` en las columnas FK (`information_schema.columns`) y `nullable = false` en el mapeo; no se
  intentó un insert inválido.
* [x] Guardar una `Reserva` con su lista `detalleReserva` persiste las filas de `t_detalle_reserva` por cascade, y
  borrar la `Reserva` las elimina. Prueba en BD: 3 detalles persistidos por cascade; tras `remove` + `flush`, 0 filas.
* [x] `cedula`, `email` del cliente, `nombre_usuario`, `correo_electronico` y `nombre` del rol rechazan duplicados.
  Las 5 restricciones `UNIQUE` existen en la BD (`information_schema.table_constraints`); no se intentó insertar
  duplicados.
* [x] `t_usuario_rol` y `t_menu_rol` rechazan el mismo par dos veces (`uk_usuario_rol`, `uk_menu_rol`). Ambas
  restricciones existen en la BD con esos nombres; no se intentó insertar duplicados.
* [x] Al leer una `Reserva`, su lista `detalleReserva` llega ordenada por `idDetalle`. Prueba en BD tras
  `em.clear()`: orden [1, 2, 3].
* [x] `DetalleReserva.reserva` lleva `@ToString.Exclude`, y llamar a `toString()` sobre una `Reserva` con detalles no
  produce `StackOverflowError`. Prueba en BD: `toString()` devolvió una cadena de 1025 caracteres.
* [x] `.agents/features/dbentity/resources/sql_output/schema-backup.sql` existe y contiene las diez tablas con sus
  claves foráneas con nombre. 10 `create table` + 9 `alter table ... add constraint fk_...`.
