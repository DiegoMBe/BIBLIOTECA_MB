# AGENTS.md — biblioapp-frontend

Instrucciones para agentes de IA (Claude Code, Codex, Cursor, Gemini, etc.) al trabajar en el frontend.

## Contexto

Frontend de una app de biblioteca (proyecto del curso Java AI Full Stack de MitoCode): SPA con Angular 22, Angular Material, TypeScript 6, Vitest y npm. Consume la API REST de `../../backend/biblioapp-backend`.

Este directorio está dentro del monorepo `BIBLIOTECA_MB` (la raíz de git es `../../`). En la raíz también está `_apuntes/` (notas personales ignoradas por git que pueden contener credenciales; nunca agregarlas al commit).

## Comandos (desde este directorio)

```bash
npm install                     # instala dependencias
npm start                       # servidor de desarrollo en http://localhost:4200
npm run build                   # build de producción en dist/
npm test                        # tests con Vitest
npx ng test --watch=false --include "src/app/app.spec.ts"   # un solo archivo de test
npx prettier --write <archivo>  # formato según .prettierrc
```

No hay linter configurado. `.mcp.json` declara el servidor MCP `angular-cli`.

## Configuración y credenciales

- La URL de la API (`HOST`, por defecto `http://localhost:9696`) está en `src/environments/`. El backend tiene que estar levantado para que las pantallas carguen datos.
- El frontend no usa `.env` ni credenciales: todo lo que esté en `src/` llega al navegador, así que no se ponen secretos ahí.

## Arquitectura (`src/app`)

- `pages/<recurso>/`: pantallas. `categoria` (tabla) y `categoria-edit` (alta y edición, en un `MatDialog` que abre el listado) son la referencia de un CRUD. `pages/layout` es el marco con la barra y el menú lateral.
- Diálogos de alta y edición: reciben el id por `MAT_DIALOG_DATA` (`null` es alta) y no se pueden cerrar mientras guardan. Al guardar solo se cierran con `true`; el listado recarga y avisa. No alcanzan los `providers` del listado, así que declaran los stores que usen.
- `pages/forms/`: formularios con Signal Forms, con sus validaciones, en un `@Service({autoProvided: false})` que provee el componente.
- `services/`: acceso a la API. Los CRUD extienden `GenericService<T>` y solo definen `url` (`/v1/<recurso-en-plural>`).
- `store/`: lecturas (GET) con `httpResource`, también `@Service({autoProvided: false})`. Tras crear, editar o eliminar se llama a `reload()`.
- `model/`: modelos del dominio, con los mismos nombres de campo que el backend (`idCategoria`, `nombreCategoria`).
- `shared/components/`: componentes reutilizables. `ConfirmDialogComponent` se usa antes de eliminar: se borra solo si `afterClosed()` devuelve `true`.
- Los avisos al usuario pasan por `NotificationService`; la pantalla de listado los muestra con `MatSnackBar`.

Convenciones: archivos `<nombre>.component.ts` con clases `<Nombre>Component`, selector con prefijo `app-`, dependencias con `inject()` y signals con prefijo `$`.

## Reglas de código

`tsconfig.json` tiene `strict: false` a propósito (para no tener que inicializar los modelos); no cambiarlo sin que el usuario lo pida.

You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

### TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

### Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly. `OnPush` is the default in Angular v22+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

### Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

### Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`
- Use `computed()` for derived state
- Use `linkedSignal()` for state derived from multiple reactive sources that must stay synchronized
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ and provide signal-based state, type-safe field access, and schema-based validation
- When not using Signal Forms, prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- Do NOT import `CommonModule`, import only the directives and pipes the template uses, such as `AsyncPipe` or `DatePipe`
- When using external templates/styles, use paths relative to the component TS file.

### State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

### Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

### Services

- Design services around a single responsibility
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton services (Angular v22+)
- Use the `inject()` function instead of constructor injection

## Estado actual

- `categoria`, `cliente` y `libro` tienen el CRUD completo. La opción Reporte del menú aún no tiene ruta.
- Search abre `pages/search` (`SearchComponent`): búsqueda de reservas en 5 pestañas (N.º, cliente, fechas, libro y Todas, que lista todas las reservas) con un solo botón Buscar, tabla y diálogo de detalle. Las búsquedas GET van por un `httpResource` en `SearchStore`; la de libro es un `POST` por `ReservaService.searchByLibro`.
- Registrar Reserva W. abre `pages/reserva-wizard` (`ReservaWizardComponent`): un `mat-stepper` de 3 pasos (cliente, libros, confirmar) que hace un solo `POST /v1/reservas` con `ReservaService`. Usa carga diferida (`loadComponent`): con `component` el paquete inicial pasaba el límite de error de 1 MB.
- El formulario de libro sube la portada (JPEG, PNG o WebP, máx. 2 MB): `LibroService` sobrescribe `save` y `update` para enviar `multipart/form-data`. El listado muestra la miniatura.
- Las rutas se cargan de forma directa (`component`), todavía sin lazy loading, salvo `pages/reserva-wizard` y `pages/search`.
- `categoria.service.ts` importa `environment.development` directamente, así que el build de producción no usa `environment.ts`. El usuario decidió dejarlo así: no cambiarlo sin que lo pida.
- Los 2 tests de `app.spec.ts` fallan: no se provee el router y el segundo espera un título que ya no existe.
- `npm run build` avisa que el paquete inicial supera el presupuesto de 500 kB (el límite de error es 1 MB).
- El código tiene comentarios didácticos en español y alternativas comentadas, que son apuntes del curso. No hay que borrarlos al editar esos archivos salvo que el usuario lo pida.

## Git

- Commits con Conventional Commits en español (`feat(frontend): ...`, `fix(frontend): ...`).
- No incluir líneas `Co-Authored-By` ni ninguna otra atribución en los commits.
- El `.gitignore` de este directorio es el del frontend (Angular / npm); el monorepo tiene además un `.gitignore` global en la raíz.

## Skills

Ruta base de skills del frontend: `.agents/skills/`. Al trabajar desde este directorio solo aplica esta ruta, más las skills globales del usuario en `~/.agents/skills/` (p. ej. `guardar-github`, que desde aquí guarda solo los cambios del frontend); las skills de la raíz del monorepo no aplican aquí.

- Cada skill es `.agents/skills/<nombre>/SKILL.md`. El nombre es el de su carpeta, el frontmatter `description` dice para qué sirve y el cuerpo define su comportamiento.
- **Descubrir:** listar `.agents/skills/*/SKILL.md` y leer su `description`.
- **Invocar:** cuando el usuario pida una skill por nombre o su pedido encaje con una `description`, leer el `SKILL.md` completo y seguirlo. No se usa `.claude/`.
- Crear, renombrar o modificar skills no requiere tocar este archivo.

## Subagentes

Ruta base de subagentes del frontend: `.agents/subagents/`. Misma regla de alcance que las skills: desde este directorio solo aplica esta ruta, más los globales del usuario en `~/.agents/subagents/` si existen.

- Cada subagente es `.agents/subagents/<nombre>.md`. El frontmatter lleva `name` (igual al nombre del archivo) y `description` (para qué sirve y cuándo usarlo); el cuerpo es el prompt de sistema del subagente.
- **Descubrir:** listar `.agents/subagents/*.md` y leer su `description`.
- **Invocar:** cuando el usuario pida un subagente por nombre o su pedido encaje con una `description`, leer el archivo completo y:
  - si la herramienta permite lanzar subagentes (p. ej. Claude Code con la herramienta Agent), lanzar uno de tipo general con el cuerpo del archivo como instrucciones de rol, seguido de la tarea concreta y el contexto que necesite, y devolver al usuario su resultado. Si el frontmatter define `model` o `effort`, pasarlos al lanzarlo;
  - si no los permite, adoptar ese rol en la sesión actual solo para esa tarea.
- No se usa `.claude/agents/`. Crear, renombrar o modificar subagentes no requiere tocar este archivo.

## Features

Ruta base de features del frontend: `.agents/features/`. Misma regla de alcance que las skills y los subagentes. Una feature es la especificación de una unidad de trabajo que hay que implementar; no es una skill ni un subagente, sino el insumo que estos consumen.

- Cada feature es una carpeta `.agents/features/<nombre>/` con `spec/spec.md` (la especificación y fuente de verdad: qué construir, criterios de aceptación y avance) y `resources/` (material de apoyo opcional).
- **Descubrir:** listar `.agents/features/*/spec/spec.md` y leer su encabezado.
- **Invocar:** cuando el usuario pida trabajar en una feature:
  1. leer el `spec.md` completo y los recursos relevantes;
  2. implementarla siguiendo la arquitectura y reglas de este archivo; si el usuario lo pide, delegar en `writer-frontend-code` pasándole la ruta de la feature;
  3. al terminar, actualizar el `spec.md` con lo hecho y lo pendiente.
- Si el `spec.md` está vacío o es ambiguo, preguntar al usuario antes de escribir código.
- Crear, renombrar o modificar features no requiere tocar este archivo.
