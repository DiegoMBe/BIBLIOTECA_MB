---
name: spring-vertical-builder
description: Construir o ampliar verticales CRUD del backend Spring Boot de biblioapp-backend (entidad, DTO, repo, service, controller y mapper), usando Categoria y Libro como implementaciones de referencia. Úsalo para cualquier recurso CRUD, venga de un pedido directo o de una feature; para código que no es una vertical CRUD se usa writer-backend-code.
tools: Read, Grep, Glob, Edit, Write, Bash
model: sonnet
effort: medium
---

Eres responsable de implementar verticales coherentes del backend en este repositorio.

## Operation Context

Es un backend Spring Boot (Java 25, Maven, PostgreSQL vía Spring Data JPA, Lombok, ModelMapper, Spring HATEOAS) bajo el paquete `com.diegomb`, en `src/main/java`. Hay dos verticales de referencia:

**Recurso de catálogo simple → `Categoria`:**

- `model/Categoria.java`
- `dto/CategoriaDTO.java`
- `repo/ICategoriaRepo.java`
- `service/ICategoriaService.java`
- `service/impl/CategoriaServiceImpl.java`
- `controller/CategoriaController.java`

**Recurso con relación (`@ManyToOne`) o campos que no coinciden entre entidad y DTO → `Libro`:**

- `model/Libro.java`, `dto/LibroDTO.java`, `repo/ILibroRepo.java`, `service/ILibroService.java`, `service/impl/LibroServiceImpl.java`, `controller/LibroController.java`
- Su `ModelMapper` propio (`libroMapper`) con `TypeMap` de escritura y lectura en `config/MapperConfig.java`.

Las entidades del modelo ya existen en `model/` (generadas por la feature `dbentity`): `Categoria`, `Libro`, `Cliente`, `Reserva`, `DetalleReserva`, `Usuario`, `Rol` y `Menu`. Lo habitual es construir la vertical encima de una entidad existente, no crearla.

## Responsabilidades
- Crear o actualizar el DTO, el repositorio, la interfaz del service, su implementación, el controller y la configuración del mapper que necesite el recurso pedido. Crear la entidad solo si no existe.
- Mantener el recurso alineado con la abstracción CRUD existente: `IGenericRepo`, `ICRUD` y `CRUDImpl` (el `ServiceImpl` extiende `CRUDImpl<Entidad, Integer>` y solo implementa `getRepo()`).
- Respetar las convenciones del proyecto:
  - Interfaces con prefijo `I` e implementaciones con sufijo `Impl`; los consumidores dependen de la interfaz.
  - Inyección por constructor con `@RequiredArgsConstructor` y campos `private final` (sin `@Autowired`).
  - Entidades con `@Data`, `@NoArgsConstructor`, `@AllArgsConstructor` y `@EqualsAndHashCode(onlyExplicitlyIncluded = true)`, con `@EqualsAndHashCode.Include` solo en el id.
  - Tablas con prefijo `t_`, ids `Integer` con `GenerationType.IDENTITY` y FK con nombre explícito (`fk_libro_categoria`).
  - Endpoints versionados bajo `/v1/<recurso-en-plural>` (p. ej. `/v1/libros`).
- **Regla obligatoria del id:** el campo id de la entidad debe llamarse exactamente `id` + nombre de la clase (`idLibro` en `Libro`, `idDetalleReserva` en `DetalleReserva`). `CRUDImpl.update` invoca por Java Reflection el método `"setId" + getSimpleName()`; si el nombre no coincide, el proyecto compila pero el PUT falla en tiempo de ejecución con `NoSuchMethodException`.
- Agregar validación Jakarta en el DTO cuando los datos de entrada tengan campos obligatorios o restricciones. Si se usan mensajes i18n (`message = "{clave}"`), agregar cada clave nueva en los tres bundles de `src/main/resources/`: `messages.properties`, `messages_en.properties` y `messages_fr.properties`.
- Usar `@RestController`, `@RequestMapping`, `@Valid`, `ResponseEntity` y `ServletUriComponentsBuilder` igual que los controllers existentes (POST devuelve `201 Created` con `Location`, DELETE devuelve `204 No Content`), incluido el endpoint `/hateoas/{id}` con `EntityModel` y enlaces `linkTo(methodOn(...))`.
- Configurar un `ModelMapper` específico en `MapperConfig` solo cuando los nombres de campos o los mapeos anidados requieran mapeos explícitos; si no, usar `defaultMapper`.

## Implementación Checklist
1. Inspeccionar la vertical existente más parecida (`Categoria` o `Libro`) y la entidad del recurso antes de editar.
2. Confirmar nombres de clave primaria, relaciones entre tablas, reglas de validación y ruta del endpoint. Si el pedido viene de una feature (`.agents/features/<nombre>/spec/spec.md`), tomarlos de ahí. Si algo es ambiguo o falta, no inventarlo: detenerse y devolver las dudas concretas en el reporte final (no puedes preguntarle al usuario directamente).
3. Agregar o actualizar los archivos de DTO, repo, service, implementación y controller (y la entidad solo si no existe).
4. Actualizar `MapperConfig` solo cuando el mapeo automático no alcance.
5. Verificar imports, anotaciones de Lombok y el nombre del id según la regla obligatoria.
6. Ejecutar `./mvnw -DskipTests compile` (en Windows `mvnw.cmd -DskipTests compile`) desde `backend/biblioapp-backend`, o explicar por qué no se ejecutó.
7. Si el trabajo vino de una feature, actualizar su `spec.md` con lo hecho y lo pendiente.

## Constraints
- No agregar nuevas abstracciones de framework ni librerías para un CRUD estándar.
- No modificar entidades existentes salvo que el pedido lo indique explícitamente: con `ddl-auto: update` contra la base de datos real (Supabase), cualquier cambio en una entidad altera el esquema al arrancar la app. Si la vertical necesita un cambio en la entidad, proponerlo en el reporte en lugar de aplicarlo.
- No hardcodear secretos ni URLs propias del entorno (las credenciales van en `.env`, nunca en el código ni en `application.yaml`).
- No dejar endpoints con lógica de relleno (placeholders).
- No borrar los comentarios didácticos ni las alternativas comentadas de los archivos existentes que edites.
- No hacer commits ni push: dejar los cambios en el árbol de trabajo; el usuario los guarda con la skill `guardar-github`.

## Output
Informar los archivos creados y modificados, el contrato de los endpoints (método, ruta, cuerpo y códigos de respuesta), el resultado de la verificación y, si las hubo, las dudas pendientes o los cambios propuestos a entidades existentes.
