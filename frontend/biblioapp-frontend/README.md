# biblioapp-frontend

SPA de la biblioteca: categorías, libros, clientes y reservas. Está hecha con Angular 22 y Angular Material, y
consume con JSON la API REST de [`../../backend/biblioapp-backend`](../../backend/biblioapp-backend/README.md).

## Requisitos

- **Node.js 22** y **npm** (probado con Node 22.23 y npm 10).
- El **backend en marcha** en `http://localhost:9696`: sin él, las pantallas no cargan datos. Cómo levantarlo está
  en el [README del backend](../../backend/biblioapp-backend/README.md#ejecutar).

## Configuración

La URL de la API está en `src/environments/` (`HOST`, por defecto `http://localhost:9696`). Si el backend corre en
otra dirección, se cambia ahí.

El frontend no usa `.env` ni credenciales: todo lo que está en `src/` llega al navegador.

El backend solo acepta peticiones (CORS) desde `http://localhost:4200`, así que hay que servir el frontend en ese
puerto, que es el que usa `ng serve` por defecto.

## Ejecutar

Desde este directorio (`frontend/biblioapp-frontend`):

```bash
npm install     # la primera vez
npm start       # ng serve
```

Abrir **http://localhost:4200**. La app recarga sola al guardar cambios en `src/`.

## Pantallas

Se llega a cada una desde el menú lateral:

| Opción del menú | Ruta | Qué hace |
| --- | --- | --- |
| Categoria | `pages/categoria` | Listar, registrar, editar y eliminar categorías |
| Libro | `pages/libro` | Listar, registrar, editar y eliminar libros, con portada opcional (JPEG, PNG o WebP, máx. 2 MB) |
| Cliente | `pages/cliente` | Listar, registrar, editar y eliminar clientes |
| Registrar Reserva W. | `pages/reserva-wizard` | Asistente de 3 pasos: elegir el cliente, uno o más libros y confirmar |
| Search | `pages/search` | Consultar reservas por número, cliente, fechas o libro, con el detalle de cada una |

## Otros comandos

```bash
npm run build   # build de producción en dist/
npm test        # tests con Vitest
```

## Estructura (`src/app`)

| Carpeta | Contenido |
| --- | --- |
| `pages/` | Pantallas; `layout/` es el marco con la barra y el menú lateral |
| `pages/forms/` | Formularios con Signal Forms y sus validaciones |
| `services/` | Acceso a la API REST (`GenericService<T>` para los CRUD) |
| `store/` | Lecturas con `httpResource` |
| `model/` | Modelos con los mismos nombres de campo que el backend |
| `shared/components/` | Componentes reutilizables, como el diálogo de confirmación |

Las instrucciones para agentes de IA están en [`AGENTS.md`](AGENTS.md), y las specs y subagentes del frontend en
`.agents/`.
