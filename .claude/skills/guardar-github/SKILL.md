---
name: guardar-github
description: Guarda los avances del proyecto BIBLIOTECA_MB en GitHub de forma segura. Audita datos sensibles y los .gitignore (global, backend, frontend), consulta antes de cambiar cualquier .gitignore, propone un mensaje de commit convencional (feat/fix/chore...) y solo hace commit + push tras la aprobación del usuario. Úsala cuando el usuario escriba /guardar-github [comentario opcional] o pida subir/guardar cambios en GitHub.
argument-hint: "[comentario opcional sobre los cambios]"
---

# /guardar-github — Guardar avances en GitHub de forma segura

Argumento recibido (comentario del usuario): `$ARGUMENTS`

## Contexto del proyecto

- Repo: `E:\WORKSPACES_IA\BIBLIOTECA_MB`, rama `main`, remoto `origin`.
- Hay **3 .gitignore** con roles distintos:
  1. **Global** `/.gitignore` → se usa cuando se trabaja back + front juntos. Debe cubrir por sí solo lo sensible de ambos.
  2. **Backend** `/backend/biblioapp-backend/.gitignore` → para trabajar solo el back (Spring Boot / Maven).
  3. **Frontend** `/frontend/<app>/.gitignore` → para trabajar solo el front (puede no existir aún).
- **No crear archivos nuevos** (incluidos .gitignore) salvo que sea realmente necesario; si lo es, preguntar antes.
- `_apuntes/` está ignorada en el global (notas personales, contenía una contraseña). Nunca subirla.
- Credenciales del back: viven en `backend/biblioapp-backend/.env` (nunca se sube). `.env.example` sí se sube, solo con valores ficticios.

## Flujo (seguir en orden, sin saltarse consultas)

### 1. Diagnóstico
- `git status --short`, `git ls-files -co --exclude-standard` (lo que entraría en el commit) y `git diff --cached --name-status` (lo que ya está en el índice).
- Ojo con archivos **ya staged** (estado `A`/`AD`): un `.gitignore` NO los saca del índice; hay que `git rm --cached <ruta>`.
- Verificar reglas con `git check-ignore -v <ruta>` para `.env`, `target/`, `.idea/`, logs, `node_modules/`, etc.

### 2. Auditoría de datos sensibles
Revisar todo lo que entraría al commit (incluido lo ya staged):
- Archivos: `.env*` (excepto `.env.example`), `*.pem`, `*.key`, `*.p12`, `*.jks`, `credentials*`, `secrets*`, `application-*.yml/yaml/properties` con valores reales, dumps `*.sql`, comprimidos `*.rar/*.zip`, notas `.txt`.
- Contenido: buscar `password`, `secret`, `token`, `api_key`, `jdbc:postgresql://` con host real, `supabase.co`, JWT (`eyJ`), `sk_`, cadenas aleatorias sueltas en archivos de notas.
- Imágenes/capturas en carpetas de apuntes: abrirlas y verificar que no muestren claves, connection strings o paneles con secretos.
- Material de terceros (PDF de cursos, etc.): señalarlo, puede no ser apto para un repo público.
- Confirmar que `.env.example` y `application.yaml` usen solo placeholders / `${VARIABLES}`.

### 3. Decisión
- **Si hay algo sensible o en riesgo** → presentar hallazgos y proponer los ajustes concretos a cada .gitignore (global/back/front) y los `git rm --cached` necesarios. **Consultar con AskUserQuestion antes de aplicar.**
- **Si no hay nada sensible** → continuar.
- En ambos casos, **preguntar siempre**: "¿Además de lo sensible, deseas agregar algún archivo o carpeta al .gitignore?" (sugerir candidatos vistos: carpetas de apuntes, comprimidos, archivos de IA/agents, etc.).

### 4. Mensaje de commit
- Formato Conventional Commits:
  ```
  <tipo>(<alcance opcional>): <título corto en imperativo, ≤72 caracteres>

  - descripción corta del cambio 1
  - descripción corta del cambio 2
  ```
- Tipos: `feat` (funcionalidad), `fix` (corrección), `chore` (mantenimiento/config/.gitignore), `refactor`, `docs`, `style`, `test`, `build` (pom/dependencias), `ci`.
- Si los cambios son de naturaleza muy distinta, proponer **varios commits** agrupados por tipo.
- Si `$ARGUMENTS` trae un comentario, incorporarlo a la descripción.
- Si `$ARGUMENTS` está vacío, **recordar al usuario**: "¿Quieres añadir algún comentario particular complementario al mensaje que te sugiero?"
- **No incluir** líneas de atribución/co-autoría (`Co-Authored-By: Claude ...` u otras) en el mensaje de commit: el usuario no las quiere.

### 5. Confirmación previa (obligatoria)
Mostrar al usuario, antes de ejecutar nada irreversible:
- **Junto al mensaje de commit, la lista de archivos que se modifican**, con su estado: `A` (nuevo), `M` (modificado), `D` (eliminado), `R` (renombrado). Si hay varios commits, la lista va bajo cada mensaje.
- Los archivos que se excluyen y por qué.
- Cambios aplicados a los .gitignore.
- El/los mensaje(s) de commit propuestos.
Esperar aprobación explícita.

### 6. Subida
- `git add` de las rutas aprobadas (preferir rutas explícitas o `git add -A` solo si la auditoría lo validó).
- Re-verificar `git diff --cached --name-only` que no haya nada sensible.
- `git commit` (mensaje vía heredoc) y `git push origin main`.
- Nunca usar `--no-verify`, `--force` ni reescribir historial sin pedirlo el usuario.
- Reportar el hash del commit y el resultado del push.

### Si un secreto ya llegó a GitHub
Avisar de inmediato: quitarlo del repo no basta, hay que **rotar la credencial** (p. ej. cambiar la contraseña de la BD en Supabase) y, si el usuario lo pide, limpiar el historial.
