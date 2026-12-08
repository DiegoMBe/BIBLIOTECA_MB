# biblioapp-backend

API REST de una biblioteca: categorías, libros, clientes, usuarios y reservas. Está hecha con Spring Boot 4.1.3 y
Java 25, y guarda los datos en PostgreSQL (Supabase).

## Requisitos

- **JDK 25** (`java -version` debe mostrar 25). No hace falta instalar Maven: el proyecto incluye el wrapper
  (`mvnw` / `mvnw.cmd`).
- Una base de datos **PostgreSQL** accesible (el proyecto usa Supabase).
- Para subir portadas de libros, un bucket público en **Supabase Storage** (ver "Portadas de los libros").

## Configuración

1. Copia la plantilla de variables de entorno en este mismo directorio:

   ```bash
   cp .env.example .env
   ```

2. Completa `.env`. Todas las variables son obligatorias: `application.yaml` no tiene valores por defecto, así que
   si falta alguna la app no arranca.

   | Variable | Descripción | Ejemplo |
   | --- | --- | --- |
   | `DB_URL` | URL JDBC de PostgreSQL | `jdbc:postgresql://host:5432/postgres` |
   | `DB_USERNAME` | Usuario de la BD | `usuario` |
   | `DB_PASSWORD` | Contraseña de la BD | `password` |
   | `RESERVA_ID_USUARIO` | Id del usuario que registra las reservas | `1` |
   | `SUPABASE_URL` | URL del proyecto de Supabase (solo para subir portadas) | `https://tu-proyecto.supabase.co` |
   | `SUPABASE_SERVICE_ROLE_KEY` | Clave `service_role` del proyecto (solo para subir portadas) | `clave-service-role-ficticia` |
   | `SUPABASE_BUCKET` | Bucket de las portadas | `photos` |

   `.env` está en el `.gitignore`: nunca lo subas al repositorio.

> **Esquema de la BD:** la app arranca con `ddl-auto: update`, así que Hibernate crea las tablas y columnas que
> falten a partir de las entidades. **No borra columnas ni cambia tipos**: esos cambios se hacen a mano en la BD.

### Datos de conexión de Supabase

En el panel de tu proyecto de Supabase, pulsa **Connect** (barra superior) y elige el tipo **JDBC**. Hay tres
formas de conexión:

| Modo | Host y puerto | Usuario | Cuándo usarlo |
| --- | --- | --- | --- |
| Direct connection | `db.<project-ref>.supabase.co:5432` | `postgres` | Solo si tu red tiene IPv6 (o el proyecto tiene el add-on de IPv4) |
| **Session pooler** | `aws-0-<region>.pooler.supabase.com:5432` | `postgres.<project-ref>` | **Recomendado** para desarrollo local: funciona con IPv4 |
| Transaction pooler | `aws-0-<region>.pooler.supabase.com:6543` | `postgres.<project-ref>` | No recomendado aquí: no admite bien las sentencias preparadas de JDBC/Hibernate |

Con el Session pooler, el `.env` queda así (sustituye los valores entre `< >`):

```properties
DB_URL=jdbc:postgresql://aws-0-<region>.pooler.supabase.com:5432/postgres
DB_USERNAME=postgres.<project-ref>
DB_PASSWORD=<contraseña de la base de datos>
```

- Copia la URL **sin** el usuario ni la contraseña: van en `DB_USERNAME` y `DB_PASSWORD`. Si Supabase te muestra la
  URL con `user=...&password=...`, quita esos parámetros.
- `DB_PASSWORD` es la contraseña de la **base de datos** que pusiste al crear el proyecto, no la de tu cuenta de
  Supabase. Si no la recuerdas, se cambia en **Project Settings → Database → Reset database password**.

### Cómo se usan las variables

`src/main/resources/application.yaml` importa el `.env` (`spring.config.import: optional:file:.env[.properties]`) y
lo mapea así:

| Variable del `.env` | Propiedad de Spring |
| --- | --- |
| `DB_URL` | `spring.datasource.url` |
| `DB_USERNAME` | `spring.datasource.username` |
| `DB_PASSWORD` | `spring.datasource.password` |
| `RESERVA_ID_USUARIO` | `biblioapp.reserva.id-usuario-por-defecto` |
| `SUPABASE_URL` | `supabase.url` |
| `SUPABASE_SERVICE_ROLE_KEY` | `supabase.key` |
| `SUPABASE_BUCKET` | `supabase.bucket` |

El `.env` se busca en el **directorio desde donde se arranca la app**, así que hay que ejecutar `mvnw` desde
`backend/biblioapp-backend`. Como el import es `optional`, si no se encuentra el `.env` no da un error claro: la app
falla después, al no poder resolver `${DB_URL}`. En ese caso, comprueba el directorio de trabajo o define las
variables en el entorno del sistema, que también funcionan.

## Ejecutar

Desde este directorio (`backend/biblioapp-backend`):

```bash
./mvnw spring-boot:run        # Linux / macOS / Git Bash
mvnw.cmd spring-boot:run      # Windows (CMD / PowerShell)
```

La API queda en **http://localhost:9696**. Para comprobar que responde:

```bash
curl http://localhost:9696/v1/categorias
```

> **Puerto y CORS.** El puerto `9696` está fijo en `src/main/resources/application.yaml` (`server.port`); no se
> configura en el `.env`. Si lo cambias, actualiza también `HOST` en `src/environments/` del frontend, o sus
> pantallas no cargarán datos. Además, el backend solo acepta peticiones (CORS) desde `http://localhost:4200`, el
> puerto del frontend (`src/main/java/com/diegomb/util/CORS.java`).

Otros comandos:

```bash
./mvnw -DskipTests compile    # solo compilar
./mvnw clean package          # compilar y empaquetar (ejecuta los tests)
./mvnw test                   # tests
```

Los tests (`@SpringBootTest`) levantan el contexto completo, así que también necesitan `.env` y acceso a la BD.

## Endpoints

Todos están versionados bajo `/v1`:

| Recurso | Ruta | Operaciones |
| --- | --- | --- |
| Categorías | `/v1/categorias` | CRUD + `/hateoas/{id}` |
| Libros | `/v1/libros` | CRUD + `/hateoas/{id}`; `POST` y `PUT` admiten también `multipart/form-data` para subir la portada |
| Clientes | `/v1/clientes` | CRUD + `/hateoas/{id}` |
| Usuarios | `/v1/usuarios` | CRUD + `/hateoas/{id}` (el `idUsuario` se envía en el `POST`) |
| Reservas | `/v1/reservas` | `POST`, `GET`, `GET /{id}`, `GET /cliente/{idCliente}`, `GET /hateoas/{id}` |
| Idioma | `/v1/languages/change/{ES\|EN\|FR}` | Cambia el idioma de los mensajes de validación |

Ejemplo de registro de una reserva (descuenta 1 ejemplar de cada libro):

```bash
curl -X POST http://localhost:9696/v1/reservas \
  -H "Content-Type: application/json" \
  -d '{ "idCliente": 1, "detalle": [ { "idLibro": 2 }, { "idLibro": 3 } ] }'
```

Responde `201 Created` con la cabecera `Location` hacia la reserva nueva. Los errores devuelven un JSON con
`datetime`, `message` y `details`.

## Portadas de los libros

`POST /v1/libros` y `PUT /v1/libros/{id}` aceptan dos formatos, con las mismas respuestas:

- `application/json`: el libro en el cuerpo. La portada es la URL que venga en `foto`.
- `multipart/form-data`: permite subir el archivo. El backend lo guarda en Supabase Storage y deja su URL pública
  en `foto`.

| Parte | Tipo | Obligatoria | Descripción |
| --- | --- | --- | --- |
| `libro` | `application/json` | sí | El mismo JSON del libro. Sin ese content type responde `415` |
| `file` | JPEG, PNG o WebP, máximo 2 MB | no | Foto de portada. El tipo se detecta por el contenido, no por el nombre |

### Preparar Supabase Storage (una sola vez)

1. En el panel del proyecto: **Storage → New bucket**, nombre `photos`, con **Public bucket** activado.
2. En **Project Settings → API Keys**, copia la clave `service_role`. Es secreta: va solo en el `.env`, nunca en
   git ni en el frontend.
3. Completa en el `.env` `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`, y reinicia la app.

Las variables `SUPABASE_*` deben existir para que la app arranque. Si `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY`
están vacías, se pueden guardar libros sin archivo y solo la subida responde `500`.

### Ejemplo

Con el libro guardado en un archivo `mi-libro.json` (en PowerShell usa `curl.exe`):

```json
{
  "idCategoria": 1,
  "tituloLibro": "Cien años de soledad",
  "nombreCompletoAutor": "Gabriel García Márquez",
  "isbnLibro": "978-0-30-747472-8",
  "disponible": 10
}
```

```bash
# Alta con portada
curl -i -X POST http://localhost:9696/v1/libros \
  -F "libro=@mi-libro.json;type=application/json" \
  -F "file=@portada.jpg"

# Reemplazar la portada del libro 1
curl -i -X PUT http://localhost:9696/v1/libros/1 \
  -F "libro=@mi-libro.json;type=application/json" \
  -F "file=@portada-nueva.png"
```

- Un `PUT` sin `file` y sin el campo `foto` **borra la portada**: para conservarla, reenvía en `foto` la URL que
  devuelve el `GET`.
- Las fotos reemplazadas y las de libros eliminados se quedan en el bucket.

| Respuesta | Caso |
| --- | --- |
| `400` | Archivo de formato no admitido o mayor de 2 MB, falta la parte `libro` o el libro no es válido |
| `404` | El libro del `PUT` no existe |
| `409` | ISBN repetido o categoría inexistente (no se sube nada) |
| `415` | Content type no soportado |
| `500` | Supabase falla o tarda demasiado, o falta configurarlo |

## Poblar datos antes de usar las reservas

Una reserva necesita que ya existan **un cliente**, **libros con ejemplares disponibles** (que a su vez necesitan
una **categoría**) y **el usuario por defecto** (`RESERVA_ID_USUARIO` del `.env`). Si falta alguno, el
`POST /v1/reservas` responde `404` (cliente o libro) o `500` (usuario por defecto). Y si no hay reservas, las
consultas devuelven una lista vacía.

`testdata/` tiene un archivo JSON por recurso: cada uno es un arreglo con un payload por `POST`. Se cargan **contra
la app en ejecución, en este orden**, enviando cada elemento del arreglo por separado:

| Paso | Archivo | Endpoint | Depende de |
| --- | --- | --- | --- |
| 1 | `testdata/categoria.json` | `POST /v1/categorias` | — |
| 2 | `testdata/libro.json` | `POST /v1/libros` | categorías (`{{idCategoria:N}}`) |
| 3 | `testdata/cliente.json` | `POST /v1/clientes` | — |
| 4 | `testdata/usuario.json` | `POST /v1/usuarios` | un usuario creado antes en Supabase Auth (ver abajo) |
| 5 | `testdata/reserva.json` | `POST /v1/reservas` | clientes, libros y usuario (`{{idCliente:N}}`, `{{idLibro:N}}`) |

**Usuario (paso 4): primero se crea en Supabase.** La autenticación la maneja Supabase Auth, y la tabla
`t_usuario` solo guarda la referencia a ese usuario (no guarda contraseñas):

1. En el panel de tu proyecto de Supabase, ve a **Authentication → Users → Add user → Create new user**, con tu
   correo y una contraseña. **La contraseña la elige cada uno**: no se guarda en este proyecto ni va en ningún
   archivo del repositorio.
2. Abre el usuario creado y copia su **User UID** y su **Email**.
3. Pasa esos valores al payload de `testdata/usuario.json` (los que trae son de ejemplo y hay que reemplazarlos) y
   envíalo con `POST /v1/usuarios`:

   ```json
   {
     "idUsuario": 1,
     "nombreUsuario": "Tu nombre",
     "supabase_user_id": "<User UID copiado de Supabase>",
     "correoElectronico": "<Email del usuario en Supabase>",
     "habilitado": true
   }
   ```

   `idUsuario` se asigna a mano (no lo genera la BD) y debe coincidir con `RESERVA_ID_USUARIO` del `.env`
   (`1` en `.env.example`), porque las reservas se registran a nombre de ese usuario.

**Marcadores de FK:** los ids que genera la BD no se conocen de antemano, así que los archivos los referencian por
posición. `"{{idCategoria:2}}"` es el id del **2.º elemento** de `categoria.json` una vez insertado. Antes de enviar
un payload, reemplaza el marcador (con comillas incluidas) por el id numérico real, que devuelve la cabecera
`Location` del `POST` o el `GET` del recurso:

```jsonc
// en testdata/libro.json
"idCategoria": "{{idCategoria:2}}"   // →   "idCategoria": 2
```

Ejemplo de los primeros pasos con `curl` (en PowerShell usa `curl.exe`):

```bash
# 1. Una categoría por cada elemento de categoria.json; el id sale en la cabecera Location
curl -i -X POST http://localhost:9696/v1/categorias -H "Content-Type: application/json" \
  -d '<elemento de categoria.json>'

# 2. Un libro, con el marcador ya reemplazado por el id real
curl -i -X POST http://localhost:9696/v1/libros -H "Content-Type: application/json" \
  -d '<elemento de libro.json con "idCategoria": 1>'

# ... clientes y usuario igual ...

# 5. Una reserva
curl -i -X POST http://localhost:9696/v1/reservas -H "Content-Type: application/json" \
  -d '{ "idCliente": 1, "detalle": [ { "idLibro": 1 }, { "idLibro": 2 } ] }'

# Comprobar
curl http://localhost:9696/v1/reservas
curl http://localhost:9696/v1/reservas/cliente/1
```

Tenlo en cuenta:

- **Si la BD ya tiene datos, no vuelvas a insertar lo existente.** Los campos `unique` (cédula y email de cliente,
  `nombreUsuario` y `correoElectronico` de usuario) responden `409 DATA INTEGRITY VIOLATION`, y `idUsuario` repetido
  responde `409`. Consulta primero el `GET` de cada recurso.
- **Cada reserva descuenta 1 ejemplar** de cada libro (`disponible`, 10 al crear el libro). Con `0` el libro no se
  puede reservar (`409 LIBRO NO DISPONIBLE`). Para reponer ejemplares, haz un `PUT /v1/libros/{id}` con el JSON
  completo y el nuevo `"disponible"`. Reenvía también `foto` con la URL que devuelve el `GET`: si falta, se borra
  la portada.
- **Las reservas no se pueden borrar ni editar por la API** (`405`): quedaron fuera de la feature `consult-reserva`.
  Para limpiar datos de prueba hay que hacerlo en la BD.
- También puedes pedirle a un agente de IA que ejecute el workflow `generate-full-entity-flow` (ver abajo), que
  resuelve los marcadores y hace los `POST` en orden. Por regla carga categorías, libros y clientes; `Usuario` y
  `Reserva` están excluidos del workflow y solo se cargan si se le pide explícitamente.

### Catálogo de portadas de libros

`testdata/photo_libros/` tiene 10 portadas de ejemplo en PNG. Se suben **después** de cargar los libros: `N.png` va
al libro con `idLibro` `N`.

| Archivo | Título en la portada | Archivo | Título en la portada |
| --- | --- | --- | --- |
| `1.png` | El último dragón | `6.png` | Contigo siempre |
| `2.png` | Colonia orbital | `7.png` | Inteligencia artificial |
| `3.png` | El bosque silencioso | `8.png` | Cocina saludable |
| `4.png` | Pequeños hábitos, grandes cambios | `9.png` | El viaje del héroe |
| `5.png` | El secreto de Machu Picchu | `10.png` | Filosofía para todos |

Los títulos y autores de las portadas **no coinciden** con los de `libro.json`: son imágenes de relleno y subirlas
no cambia los datos del libro. Además, `libro.json` trae 9 libros, así que para usar `10.png` hace falta crear uno
más.

**Pasos para subirlas con ayuda de una IA:**

1. Completa la configuración de "Preparar Supabase Storage" y arranca el backend.
2. Comprueba que los libros ya existen (`GET /v1/libros`).
3. Abre el proyecto con tu agente de IA y pídele, por ejemplo:

   > Sube las portadas de `backend/biblioapp-backend/testdata/photo_libros` a los libros: `N.png` al libro con
   > `idLibro` `N`. Haz un `PUT` multipart por libro reenviando sus datos actuales sin cambiarlos, y al final
   > comprueba que cada URL de `foto` abre la imagen y que los demás campos siguen igual.

4. Antes de ejecutar, revisa la correspondencia que proponga. Si tus ids no van del 1 al 10, indícale qué imagen va
   en cada libro.
5. Recarga el listado de libros en el frontend para verlas.

Repetir la carga sube archivos nuevos: las portadas anteriores se quedan en el bucket sin usarse.

## Trabajo con IA (`.agents/`)

El proyecto sigue un esquema compartido por varias herramientas de IA (Claude Code, Codex, Cursor, Gemini…). Las
instrucciones generales están en `AGENTS.md` (y `CLAUDE.md` solo lo importa). Todo lo demás vive en `.agents/`;
no se usa `.claude/`.

### Skills (`.agents/skills/<nombre>/SKILL.md`)

Instrucciones empaquetadas que el agente carga cuando el pedido encaja con su `description`:

| Skill | Para qué sirve |
| --- | --- |
| `java-code-review` | Checklist de revisión de código Java (null safety, excepciones, concurrencia, rendimiento) |
| `java-testing` | Tests con JUnit 5, Mockito, tests de integración y TDD |
| `dr-jskill` | Crear proyectos Java + Spring Boot (web, full stack, PostgreSQL, REST, Docker) |
| `hola-backend` | Skill de ejemplo que solo saluda |

Además hay skills globales del usuario en `~/.agents/skills/` (p. ej. `guardar-github` para commit + push seguro y
`crear-features` para redactar specs).

### Subagentes (`.agents/subagents/<nombre>.md`)

Roles especializados a los que el agente principal delega una tarea:

| Subagente | Para qué sirve |
| --- | --- |
| `spring-vertical-builder` | Construye verticales CRUD (DTO, repo, service, controller, mapper) a partir de una entidad o una feature |
| `spring-api-reviewer` | Revisa correctitud, persistencia, contrato de la API y tests faltantes |
| `spring-test-data-generator` | Genera los JSON de `testdata/` con marcadores de FK |
| `writer-backend-code` | Escribe el código backend que no es una vertical CRUD (configuración, seguridad, excepciones…) |

### Workflows (`.agents/workflows/<nombre>.md`)

Procedimientos de varios pasos que orquestan subagentes en orden, con condiciones de bloqueo:

- **`generate-full-entity-flow`**: construye la vertical (`spring-vertical-builder`), la revisa
  (`spring-api-reviewer`) y, solo si no quedan hallazgos críticos, genera los datos
  (`spring-test-data-generator`) y los inserta por `POST` en orden de dependencias. No puebla `Usuario`, `Rol`,
  `Menu`, `Reserva` ni `DetalleReserva` salvo pedido explícito. Ejemplo de pedido: *"ejecuta el workflow
  generate-full-entity-flow para Libro"*.

### Features (`.agents/features/<nombre>/`)

Especificación de una unidad de trabajo: `spec/spec.md` (Parte 1: qué construir y criterios de aceptación;
Parte 2: notas de implementación y verificación) y `resources/` (diagramas, SQL de referencia, salidas generadas).

| Feature | Estado | Qué cubre |
| --- | --- | --- |
| `dbentity` | Done | Modelo JPA de las 10 tablas desde el diagrama y respaldo `resources/sql_output/schema-backup.sql` |
| `consult-reserva` | Done | Registro transaccional de `Reserva` + `DetalleReserva`, consultas de reservas, ejemplares disponibles en `Libro` y control global de excepciones |
