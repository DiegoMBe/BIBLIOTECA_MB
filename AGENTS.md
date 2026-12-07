# AGENTS.md — BIBLIOTECA_MB (raíz del monorepo)

Instrucciones para agentes de IA (Claude Code, Codex, Cursor, Gemini, etc.). Este archivo es la visión **general** del proyecto; los detalles técnicos de cada subproyecto viven solo en su propio `AGENTS.md`, para que la información no se duplique ni se desfase.

## Qué es

App de biblioteca, proyecto del curso Java AI Full Stack de MitoCode. Monorepo git con un subproyecto por capa.

## Mapa

| Ruta | Contenido | Detalle |
|------|-----------|---------|
| `backend/biblioapp-backend/` | API REST Spring Boot + PostgreSQL (Supabase) | [`backend/biblioapp-backend/AGENTS.md`](backend/biblioapp-backend/AGENTS.md) |
| `frontend/biblioapp-frontend/` | SPA Angular + Angular Material | [`frontend/biblioapp-frontend/AGENTS.md`](frontend/biblioapp-frontend/AGENTS.md) |
| `_apuntes/` | Notas personales, ignoradas por git. Pueden contener credenciales: nunca agregarlas a un commit. | — |
| `.agents/skills/` | Skills del monorepo (ver sección Skills). | — |

## Skills

Aquí solo se registran las **rutas base** de skills. Qué skills existen, para qué sirven y cómo se comportan se lee siempre del disco, nunca de este archivo.

### Rutas base

| Alcance | Ruta base |
|---------|-----------|
| raíz | `.agents/skills/` |
| backend | `backend/biblioapp-backend/.agents/skills/` |
| frontend | `frontend/biblioapp-frontend/.agents/skills/` |
| global (usuario) | `~/.agents/skills/` — aplica en todos los alcances (raíz, backend y frontend) |

### Cómo funcionan

- Cada skill es `<ruta base>/<nombre>/SKILL.md`. El nombre de la skill es el de su carpeta.
- El frontmatter `description` dice para qué sirve y cuándo usarla. El cuerpo del `SKILL.md` define su comportamiento.
- **Descubrir:** para saber qué skills hay, listar `*/SKILL.md` en las rutas base del alcance actual y leer su `description`.
- **Invocar:** cuando el usuario pida una skill por nombre ("usa la skill X", "use X skills", "/X") o su pedido encaje con la `description` de una skill, leer el `SKILL.md` completo y seguir sus instrucciones.
- No se usa `.claude/` para skills.

### Regla de alcance

- **Directorio de trabajo = raíz del monorepo** → aplican todas las rutas base.
- **Directorio de trabajo = un subproyecto** (`backend/...` o `frontend/...`) → aplica **solo** la ruta base de ese subproyecto, más las globales de `~/.agents/skills/`. Si el usuario pide una skill de otro alcance, avisarle que no pertenece a ese subproyecto antes de hacer nada.

Este archivo se carga también cuando se abre un subproyecto (las herramientas leen los archivos de instrucciones de los directorios padre); por eso la regla anterior es obligatoria.

### Subagentes

Se tratan igual que las skills, con la misma regla de alcance. Cada subagente es `<ruta base>/<nombre>.md` (frontmatter `name` y `description`; el cuerpo es su prompt de rol). Rutas base: `.agents/subagents/` (raíz), `backend/biblioapp-backend/.agents/subagents/` (backend), `frontend/biblioapp-frontend/.agents/subagents/` (frontend) y `~/.agents/subagents/` (global). El detalle de cómo invocarlos está en el `AGENTS.md` de cada subproyecto. No se usa `.claude/agents/`.

### Features

Especificaciones de trabajo que las skills y los subagentes consumen para implementar código (no son skills ni subagentes). Misma regla de alcance. Cada feature es `<ruta base>/<nombre>/` con `spec/spec.md` (la especificación, fuente de verdad) y `resources/` (diagramas, SQL y demás material de apoyo). Rutas base: `.agents/features/` (raíz), `backend/biblioapp-backend/.agents/features/` (backend), `frontend/biblioapp-frontend/.agents/features/` (frontend). El detalle de cómo usarlas está en el `AGENTS.md` de cada subproyecto.

### Mantenimiento

Crear, renombrar, borrar o modificar una skill, un subagente o una feature **no** requiere tocar este archivo. Solo se actualiza al crear un subproyecto nuevo: agregar su ruta base y su fila en el mapa.

## Git

- Rama `main`, remoto `origin`.
- Commits con Conventional Commits en español (`feat(backend): ...`, `chore(config): ...`). Sin líneas `Co-Authored-By` ni ninguna otra atribución.
- Para guardar avances en GitHub usar la skill global `guardar-github`: desde la raíz guarda todo lo pendiente; desde un subproyecto, solo ese subproyecto.
- Carpetas sensibles que nunca se suben: `_apuntes/`.
- Hay tres `.gitignore` con roles distintos: el global en la raíz (debe cubrir por sí solo lo sensible de back y front), el del backend y el del frontend.
- Credenciales: en un `.env` por subproyecto (nunca se sube); `.env.example` se sube solo con valores ficticios.
- Privacidad: en archivos versionados no escribir rutas absolutas de la máquina (`<unidad>:\…`, `C:\Users\<usuario>\…`, `/home/<usuario>/…`). Usar rutas relativas a la raíz del repo o `~`. Los logs de depuración (`*.log`, `.pnpm-debug.log`, etc.) nunca se suben.
