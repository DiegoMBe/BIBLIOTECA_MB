# BIBLIOTECA_MB

Sistema de reserva de libros para una biblioteca: categorías, libros, clientes y reservas de uno o más libros.
Proyecto final del curso **Java AI Full Stack** de MitoCode.

| Capa | Tecnología | Carpeta |
| --- | --- | --- |
| Backend | API REST con Spring Boot 4.1.3 y Java 25 | [`backend/biblioapp-backend/`](backend/biblioapp-backend/README.md) |
| Frontend | SPA con Angular 22 y Angular Material | [`frontend/biblioapp-frontend/`](frontend/biblioapp-frontend/README.md) |
| Base de datos | PostgreSQL en Supabase | — |

El frontend consume la API con JSON en `http://localhost:9696` y se sirve en `http://localhost:4200`, el único
origen que permite el CORS del backend.

## Evaluación final

Están implementados todos los requisitos del enunciado del trabajo final que no están marcados como opcionales. El
único opcional, **Spring Security**, no se implementó.

En [`.agents/evaluacion_final/evaluacion_final.md`](.agents/evaluacion_final/evaluacion_final.md) está cada requisito
con el lugar del código donde se cumple: entidades, endpoints, pantallas, specs, agentes y entrega.

## Requisitos

- **JDK 25**. Maven no hace falta: el backend trae el wrapper (`mvnw` / `mvnw.cmd`).
- **Node.js 22** y **npm** (probado con Node 22.23 y npm 10).
- Una base **PostgreSQL**. El proyecto usa Supabase; una PostgreSQL local también sirve.

## Puesta en marcha

> [!IMPORTANT]
> **Para desplegar correctamente, sigue paso a paso el README de cada subproyecto, en este orden:**
>
> 1. [**README del backend**](backend/biblioapp-backend/README.md): `.env`, conexión a Supabase, bucket `photos`
>    para las portadas, usuario de Supabase Auth y carga de datos de prueba.
> 2. [**README del frontend**](frontend/biblioapp-frontend/README.md): URL de la API, puerto `4200` (CORS) y
>    ejecución.
>
> Lo que sigue es solo un resumen y no reemplaza esos README. Si te saltas alguno de sus pasos, el backend puede no
> arrancar, la subida de portadas falla o no se pueden registrar reservas.

### 1. Base de datos

1. Crea un proyecto en [Supabase](https://supabase.com) (o una base PostgreSQL local).
2. Obtén la URL JDBC, el usuario y la contraseña. En Supabase: **Connect → JDBC → Session pooler**. El detalle está
   en el [README del backend](backend/biblioapp-backend/README.md#datos-de-conexión-de-supabase).
3. No hace falta crear tablas a mano: al arrancar, el backend las crea a partir de las entidades
   (`ddl-auto: update`).

### 2. Backend

**Sigue el [README del backend](backend/biblioapp-backend/README.md).** Resumen:

```bash
cd backend/biblioapp-backend
cp .env.example .env          # completar DB_URL, DB_USERNAME, DB_PASSWORD y el resto
./mvnw spring-boot:run        # Windows: mvnw.cmd spring-boot:run
```

- Ejecutar siempre desde `backend/biblioapp-backend`: el `.env` se lee del directorio de arranque.
- La API queda en `http://localhost:9696`. Para comprobarla: `curl http://localhost:9696/v1/categorias`.
- **Todas las variables del `.env` tienen que existir**, también las `SUPABASE_*`: `application.yaml` no tiene
  valores por defecto y, si falta alguna, el backend no arranca. Las `SUPABASE_*` solo las usa la subida de portadas
  (Supabase Storage): pueden quedar vacías si no vas a subir portadas, y entonces solo la subida responde `500`.
- Para registrar reservas tienen que existir antes una categoría, libros, un cliente y el usuario de
  `RESERVA_ID_USUARIO`. `testdata/` trae datos de ejemplo y el orden para cargarlos:
  [Poblar datos](backend/biblioapp-backend/README.md#poblar-datos-antes-de-usar-las-reservas).

### 3. Frontend

**Sigue el [README del frontend](frontend/biblioapp-frontend/README.md).** Resumen, con el backend en marcha y en
otra terminal:

```bash
cd frontend/biblioapp-frontend
npm install
npm start                     # ng serve
```

Abrir `http://localhost:4200`. El menú lateral lleva a cada pantalla:

| Opción | Qué hace |
| --- | --- |
| Categoria | Listar, registrar, editar y eliminar categorías |
| Libro | Listar, registrar, editar y eliminar libros (con portada opcional) |
| Cliente | Listar, registrar, editar y eliminar clientes |
| Registrar Reserva W. | Asistente de 3 pasos: cliente, uno o más libros y confirmación |
| Search | Consultar reservas por número, cliente, fechas o libro, con su detalle |

## Endpoints principales

Todos bajo `/v1`. La lista completa está en el [README del backend](backend/biblioapp-backend/README.md#endpoints).

| Recurso | Endpoints |
| --- | --- |
| Categorías, libros, clientes | `GET`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` en `/v1/categorias`, `/v1/libros`, `/v1/clientes` |
| Reservas | `POST /v1/reservas` (registrar), `GET /v1/reservas` (listar con fecha, cliente y libros), `GET /v1/reservas/cliente/{idCliente}` (reservas de un cliente) |

## Trabajo asistido por IA

Las specs, subagentes, skills y workflows usados para desarrollar el proyecto son parte del repositorio:

| Qué | Dónde |
| --- | --- |
| Instrucciones para los agentes | `AGENTS.md` de la raíz, del backend y del frontend (`CLAUDE.md` los importa) |
| Specs de features (escritas antes de implementar) | `.agents/features/<nombre>/spec/spec.md`, también dentro de `.agents/` en el backend y el frontend |
| Subagentes (desarrollo backend, frontend y revisión) | `.agents/subagents/`, `backend/biblioapp-backend/.agents/subagents/`, `frontend/biblioapp-frontend/.agents/subagents/` |
| Skills | `.agents/skills/` de la raíz, del backend y del frontend |
| Workflow (orquesta subagentes) | `backend/biblioapp-backend/.agents/workflows/generate-full-entity-flow.md` |

## Seguridad

Las credenciales van solo en `backend/biblioapp-backend/.env`, que está en el `.gitignore`. Al repositorio se sube
únicamente `.env.example`, con valores ficticios.
