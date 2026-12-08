# AGENTS.md — biblioapp-backend

Instrucciones para agentes de IA (Claude Code, Codex, Cursor, Gemini, etc.) al trabajar en el backend.

## Contexto

Backend de una app de biblioteca (proyecto del curso Java AI Full Stack de MitoCode): API REST con Spring Boot 4.1.3, Java 25, Maven (wrapper incluido), PostgreSQL vía Spring Data JPA y Lombok.

Este directorio está dentro del monorepo `BIBLIOTECA_MB` (la raíz de git es `../../`). En la raíz también está `_apuntes/` (notas personales ignoradas por git que pueden contener credenciales; nunca agregarlas al commit).

## Comandos (desde este directorio)

```bash
./mvnw spring-boot:run                          # levanta la API en http://localhost:9696
./mvnw clean package                            # compila y empaqueta (ejecuta los tests)
./mvnw test                                     # todos los tests
./mvnw test -Dtest=BiblioappBackendApplicationTests#contextLoads   # un solo test
```

En Windows se usa `mvnw.cmd`. No hay linter configurado.

## Configuración y credenciales

- `src/main/resources/application.yaml` importa `.env` (`spring.config.import: optional:file:.env[.properties]`) y lee de ahí `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `RESERVA_ID_USUARIO`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y `SUPABASE_BUCKET`. Por decisión del usuario, esas variables se manejan solo en el `.env`: el yaml no lleva valores por defecto. El `.env` tiene que estar en el directorio desde donde se arranca la app (este mismo directorio). La plantilla es `.env.example`, que solo debe tener valores ficticios.
- La base de datos es PostgreSQL (Supabase). Con `ddl-auto: update`, Hibernate crea las tablas y columnas que falten a partir de las entidades. Si no hay `.env` o la BD no es accesible, la app no arranca y el test `contextLoads` (`@SpringBootTest`) falla.

## Arquitectura (`com.diegomb`)

Capas: `controller` → `service` → `repo`, con `model` para las entidades JPA. Convenciones:

- Las interfaces llevan el prefijo `I` (`ICategoriaService`, `ICategoriaRepo`) y las implementaciones el sufijo `Impl`. Los consumidores dependen siempre de la interfaz.
- La inyección se hace por constructor con Lombok `@RequiredArgsConstructor` y campos `private final` (sin `@Autowired`).
- Las entidades usan `@Data`, `@NoArgsConstructor`, `@AllArgsConstructor` y `@EqualsAndHashCode(onlyExplicitlyIncluded = true)`, con `@EqualsAndHashCode.Include` solo en el id. Las tablas llevan el prefijo `t_` (`t_categoria`, `t_libro`), los ids son `Integer` con `GenerationType.IDENTITY` y las FK tienen nombre explícito (`fk_libro_categoria`).
- Los endpoints se versionan bajo `/v1/...` (por ejemplo `/v1/categorias`).

Estado actual:

- `Categoria`, `Cliente`, `Libro`, `Reserva` y `Usuario` tienen repo, service y controller. Los repos extienden `IGenericRepo` (sobre `JpaRepository`).
- `CategoriaRepoImpl` quedó como apunte del curso: no es un bean y su contenido está comentado.
- `LibroServiceImpl` rechaza con `409` un ISBN repetido (se compara sin guiones). La unicidad la controla solo el service, no la base de datos.
- `POST /v1/libros` y `PUT /v1/libros/{id}` aceptan `application/json` y `multipart/form-data` (partes `libro` y `file`). La portada se sube desde `LibroServiceImpl` a un bucket público de Supabase Storage (variables `SUPABASE_*` del `.env`; detalle en el `README.md`). Las fotos reemplazadas no se borran.
- `spring.servlet.multipart.resolve-lazily: true` es necesario para que el `400` por tamaño lleve cabeceras CORS: no quitarlo.
- El código tiene muchos comentarios didácticos en español y alternativas comentadas (formas de inyección, otros estereotipos), que son apuntes del curso. No hay que borrarlos al editar esos archivos salvo que el usuario lo pida.

## Git

- Commits con Conventional Commits (`feat(backend): ...`, `build(backend): ...`), en español.
- No incluir líneas `Co-Authored-By` ni ninguna otra atribución en los commits.
- El `.gitignore` de este directorio es el del backend (Spring Boot / Maven); el monorepo tiene además un `.gitignore` global en la raíz.

## Skills

Ruta base de skills del backend: `.agents/skills/`. Al trabajar desde este directorio solo aplica esta ruta, más las skills globales del usuario en `~/.agents/skills/` (p. ej. `guardar-github`, que desde aquí guarda solo los cambios del backend); las skills de la raíz del monorepo no aplican aquí.

- Cada skill es `.agents/skills/<nombre>/SKILL.md`. El nombre es el de su carpeta, el frontmatter `description` dice para qué sirve y el cuerpo define su comportamiento.
- **Descubrir:** listar `.agents/skills/*/SKILL.md` y leer su `description`.
- **Invocar:** cuando el usuario pida una skill por nombre o su pedido encaje con una `description`, leer el `SKILL.md` completo y seguirlo. No se usa `.claude/`.
- Crear, renombrar o modificar skills no requiere tocar este archivo.

## Subagentes

Ruta base de subagentes del backend: `.agents/subagents/`. Misma regla de alcance que las skills: desde este directorio solo aplica esta ruta, más los globales del usuario en `~/.agents/subagents/` si existen.

- Cada subagente es `.agents/subagents/<nombre>.md`. El frontmatter lleva `name` (igual al nombre del archivo) y `description` (para qué sirve y cuándo usarlo); el cuerpo es el prompt de sistema del subagente.
- **Descubrir:** listar `.agents/subagents/*.md` y leer su `description`.
- **Invocar:** cuando el usuario pida un subagente por nombre ("usa el subagente X", "@X") o su pedido encaje con una `description`, leer el archivo completo y:
  - si la herramienta permite lanzar subagentes (p. ej. Claude Code con la herramienta Agent), lanzar uno de tipo general con el cuerpo del archivo como instrucciones de rol, seguido de la tarea concreta y el contexto que necesite (rutas, archivos), y devolver al usuario su resultado. Si el frontmatter define `model` o `effort`, pasarlos al lanzarlo (en Claude Code, los parámetros `model` y `effort` de la herramienta Agent);
  - si no los permite, adoptar ese rol en la sesión actual solo para esa tarea.
- No se usa `.claude/agents/`. Crear, renombrar o modificar subagentes no requiere tocar este archivo.

## Features

Ruta base de features del backend: `.agents/features/`. Misma regla de alcance que las skills y los subagentes. Una feature es la especificación de una unidad de trabajo que hay que implementar en el código; no es una skill ni un subagente, sino el insumo que estos consumen.

- Cada feature es una carpeta `.agents/features/<nombre>/` con:
  - `spec/spec.md`: la especificación (qué construir, criterios de aceptación y estado de avance). Es la fuente de verdad de la feature.
  - `resources/`: material de apoyo opcional (diagramas, imágenes, SQL de referencia, ejemplos) y salidas generadas (p. ej. `resources/sql_output/`). Leerlo cuando el `spec.md` lo mencione o cuando ayude a entenderlo.
- **Descubrir:** listar `.agents/features/*/spec/spec.md` y leer su encabezado.
- **Invocar:** cuando el usuario pida trabajar en una feature por nombre ("implementa la feature X", "usa la feature X") o su pedido encaje con un `spec.md`:
  1. leer el `spec.md` completo y los recursos relevantes;
  2. implementarla siguiendo la arquitectura y convenciones de este archivo; si el usuario lo pide o encaja con su `description`, delegar pasándole la ruta de la feature: en `spring-vertical-builder` si son verticales CRUD (entidad, DTO, repo, service, controller) y en `writer-backend-code` para el resto;
  3. al terminar, actualizar el `spec.md` con lo hecho y lo pendiente.
- Si el `spec.md` está vacío o es ambiguo, preguntar al usuario antes de escribir código.
- Crear, renombrar o modificar features no requiere tocar este archivo.

## Workflows

Ruta base de workflows del backend: `.agents/workflows/`. Misma regla de alcance que las skills, los subagentes y las features. Un workflow es un procedimiento de varios pasos que orquesta subagentes en un orden fijo, con condiciones que bloquean el paso siguiente (p. ej. construir, revisar y luego poblar datos).

- Cada workflow es `.agents/workflows/<nombre>.md`, con un título, una descripción breve y las secciones `Assigned Agents` (subagentes que usa y en qué orden), `Required Input`, `Workflow` (pasos numerados) y `Acceptance Criteria`.
- **Descubrir:** listar `.agents/workflows/*.md` y leer su título y descripción.
- **Invocar:** cuando el usuario pida un workflow por nombre ("ejecuta el workflow X") o su pedido encaje con su descripción, leer el archivo completo y seguir sus pasos en orden: delegar en cada subagente como se indica en "Subagentes", respetar las condiciones de bloqueo y pedir confirmación al usuario en los pasos que lo indiquen.
- Crear, renombrar o modificar workflows no requiere tocar este archivo.
