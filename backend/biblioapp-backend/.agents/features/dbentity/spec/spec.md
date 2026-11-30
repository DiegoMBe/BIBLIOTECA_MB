# DB Entities — Modelo JPA generado desde el diagrama

| | |
| --- | --- |
| **Status** | Ready |
| **Date** | 2026-11-29 |
| **Scope** | `biblioapp-backend` |
| **Affects** | `com.diegomb.model.*`, generado `.agents/features/dbentity/resources/sql_output/schema-backup.sql` |
| **Reference** | `.agents/features/dbentity/resources/db_diagram_mb.png` (fuente de verdad de tablas y relaciones) |

> Solo especificación. La Parte 2 se escribe después de la implementación.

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
  diagrama, opcional), disponible `Boolean`! (por defecto `true`), categoria → t_categoria
  (`fk_libro_categoria`).
* **t_cliente** (`Cliente`): id_cliente, nombres 100!, apellidos 100!, cedula 10! unique, email 100! unique.
* **t_reserva** (`Reserva`): id_reserva, fecha_reserva `LocalDateTime`!, cliente → t_cliente
  (`fk_reserva_cliente`), usuario → t_usuario (`fk_reserva_usuario`),
  detalleReserva `List<DetalleReserva>` `@OneToMany(mappedBy = "reserva", cascade = CascadeType.ALL, orphanRemoval = true)`
  con `@OrderBy("idDetalle")`, para que los detalles salgan siempre en orden de creación.
* **t_detalle_reserva** (`DetalleReserva`): id_detalle, reserva → t_reserva (`fk_detalle_reserva_reserva`,
  con `@ToString.Exclude`), libro → t_libro (`fk_detalle_reserva_libro`).
* **t_usuario** (`Usuario`): id_usuario asignado, nombre_usuario 50! unique, contrasena_hash 60! (hash BCrypt),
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

<!-- Entidades creadas o modificadas (ruta y clase), confirmación de que Categoria y Libro no cambiaron, cómo se
generó schema-backup.sql (test usado, comando, cuándo se borró) y versiones resueltas de Spring Boot e Hibernate. -->

## Deviations / notes

<!-- Toda diferencia respecto a la Parte 1 o al diagrama, con su motivo (longitudes, nombres, FKs generadas por
Hibernate, sintaxis del DDL emitido, etc.). -->

## Acceptance Criteria — verification

<!-- Repetir cada criterio de la Parte 1 marcado [x] (verificado), [~] (parcial) o [ ] (no verificado), indicando
cómo se comprobó: inspección, DDL generado o prueba contra la base de datos. -->
