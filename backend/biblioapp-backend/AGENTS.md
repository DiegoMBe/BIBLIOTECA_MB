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

- `src/main/resources/application.yaml` importa `.env` (`spring.config.import: optional:file:.env[.properties]`) y lee de ahí `DB_URL`, `DB_USERNAME` y `DB_PASSWORD`. El `.env` tiene que estar en el directorio desde donde se arranca la app (este mismo directorio). La plantilla es `.env.example`, que solo debe tener valores ficticios.
- La base de datos es PostgreSQL (Supabase). Con `ddl-auto: update`, Hibernate crea las tablas y columnas que falten a partir de las entidades. Si no hay `.env` o la BD no es accesible, la app no arranca y el test `contextLoads` (`@SpringBootTest`) falla.

## Arquitectura (`com.diegomb`)

Capas: `controller` → `service` → `repo`, con `model` para las entidades JPA. Convenciones:

- Las interfaces llevan el prefijo `I` (`ICategoriaService`, `ICategoriaRepo`) y las implementaciones el sufijo `Impl`. Los consumidores dependen siempre de la interfaz.
- La inyección se hace por constructor con Lombok `@RequiredArgsConstructor` y campos `private final` (sin `@Autowired`).
- Las entidades usan `@Data`, `@NoArgsConstructor`, `@AllArgsConstructor` y `@EqualsAndHashCode(onlyExplicitlyIncluded = true)`, con `@EqualsAndHashCode.Include` solo en el id. Las tablas llevan el prefijo `t_` (`t_categoria`, `t_libro`), los ids son `Integer` con `GenerationType.IDENTITY` y las FK tienen nombre explícito (`fk_libro_categoria`).
- Los endpoints se versionan bajo `/v1/...` (por ejemplo `/v1/categorias`).

Estado actual:

- `CategoriaRepoImpl` es un stub en memoria (devuelve una `Categoria` fija) y todavía no extiende `JpaRepository`.
- `Libro` (`@ManyToOne` a `Categoria`) solo existe como entidad: aún no tiene repo, service ni controller.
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
