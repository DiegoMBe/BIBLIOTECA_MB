# Evaluación final — dónde está cada requisito

Trabajo final del curso **Java AI Full Stack** de MitoCode: sistema de reserva de libros para una biblioteca. Este
documento lista los requisitos del enunciado y, para cada uno, el lugar del código donde se cumple. No incluye los
puntos opcionales (Spring Security, que no se implementó).

Rutas relativas a la raíz del repositorio. Abreviaturas:

- `back/` = `backend/biblioapp-backend/src/main/java/com/diegomb/`
- `front/` = `frontend/biblioapp-frontend/src/app/`

## 1. Objetivo

| Requisito | Dónde se cumple |
| --- | --- |
| Aplicación full stack para gestionar reservas de libros | Backend en [`backend/biblioapp-backend/`](../../backend/biblioapp-backend/), frontend en [`frontend/biblioapp-frontend/`](../../frontend/biblioapp-frontend/) |
| Backend con Spring Boot 4.x | [`pom.xml`](../../backend/biblioapp-backend/pom.xml): `spring-boot-starter-parent` 4.1.3, Java 25 |
| Frontend con Angular 22 | [`package.json`](../../frontend/biblioapp-frontend/package.json): `@angular/core` ^22.3.0 |
| Comunicación REST con JSON | Controllers `@RestController` en `back/controller/`; servicios con `HttpClient` en `front/services/` |
| Flujo de trabajo con IA (specs y agentes) | Ver sección 6 |

## 2. Escenario

| Requisito | Dónde se cumple |
| --- | --- |
| Registrar libros y clientes | CRUD de libros y clientes (secciones 4 y 5) |
| Clasificar los libros por categoría | `Libro.categoria` (`@ManyToOne`) y CRUD de categorías |
| Reservar uno o más libros | `POST /v1/reservas` y el asistente Registrar Reserva W. |
| Alcance simple (sin préstamos, devoluciones, multas, pagos ni notificaciones) | No se implementó nada de eso. `Libro.disponible` es solo un contador de ejemplares que cada reserva descuenta |

## 3. Entidades mínimas

Todas en `back/model/`, mapeadas con JPA. Las tablas llevan el prefijo `t_`.

| Entidad | Campos pedidos | Dónde |
| --- | --- | --- |
| Categoría | id, nombre, descripción, estado | [`Categoria.java`](../../backend/biblioapp-backend/src/main/java/com/diegomb/model/Categoria.java): `idCategoria`, `nombre`, `descripcion`, `estado` |
| Libro | id, título, autor, isbn, disponible, categoría | [`Libro.java`](../../backend/biblioapp-backend/src/main/java/com/diegomb/model/Libro.java): `idLibro`, `titulo`, `autor`, `isbn`, `disponible`, `categoria` (más `fotoUrl`, opcional) |
| Cliente | id, nombres, apellidos, cédula, email | [`Cliente.java`](../../backend/biblioapp-backend/src/main/java/com/diegomb/model/Cliente.java): `idCliente`, `nombres`, `apellidos`, `cedula`, `email` |
| Reserva | id, fechaReserva, cliente, detalleReserva | [`Reserva.java`](../../backend/biblioapp-backend/src/main/java/com/diegomb/model/Reserva.java): `idReserva`, `fechaReserva`, `cliente`, `detalleReserva` (más `usuario`) |
| DetalleReserva | id, reserva, libro | [`DetalleReserva.java`](../../backend/biblioapp-backend/src/main/java/com/diegomb/model/DetalleReserva.java): `idDetalle`, `reserva`, `libro` |

| Relación pedida | Dónde |
| --- | --- |
| Un Libro pertenece a una Categoría | `Libro.categoria`: `@ManyToOne` + `@JoinColumn(name = "id_categoria", nullable = false)` |
| Una Reserva pertenece a un Cliente | `Reserva.cliente`: `@ManyToOne` + `@JoinColumn(name = "id_cliente", nullable = false)` |
| Una Reserva contiene uno o más DetalleReserva | `Reserva.detalleReserva`: `@OneToMany(mappedBy = "reserva", cascade = ALL, orphanRemoval = true)`. El mínimo de uno lo valida `ReservaDTO` (`@NotEmpty`) |
| Cada DetalleReserva referencia un Libro | `DetalleReserva.libro`: `@ManyToOne` + `@JoinColumn(name = "id_libro", nullable = false)` |

Las entidades `Usuario`, `Rol` y `Menu` vienen del diagrama de la base de datos del curso. Para el examen solo
importa `Usuario`: es quien registra cada reserva, configurado en `.env` con `RESERVA_ID_USUARIO`.

## 4. Backend

Capas: `controller` → `service` (`service/impl/`, con el CRUD genérico en `CRUDImpl`) → `repo` (Spring Data JPA). La
API recibe y devuelve DTOs (`back/dto/`), convertidos con ModelMapper (`back/config/MapperConfig.java`).

| Requisito | Dónde se cumple |
| --- | --- |
| Backend REST con Spring Boot 4.x | `back/controller/`; todos los endpoints bajo `/v1/...` |
| CRUD de Libro | [`LibroController.java`](../../backend/biblioapp-backend/src/main/java/com/diegomb/controller/LibroController.java) (`/v1/libros`): `findAll`, `findById`, `save`, `update`, `delete` (además, `saveWithPhoto` y `updateWithPhoto` para la portada) → `LibroServiceImpl` → `ILibroRepo` |
| CRUD de Cliente | [`ClienteController.java`](../../backend/biblioapp-backend/src/main/java/com/diegomb/controller/ClienteController.java) (`/v1/clientes`): `findAll`, `findById`, `save`, `update`, `delete` → `ClienteServiceImpl` → `IClienteRepo` |
| CRUD de Categoría | [`CategoriaController.java`](../../backend/biblioapp-backend/src/main/java/com/diegomb/controller/CategoriaController.java) (`/v1/categorias`): `findAll`, `findById`, `save`, `update`, `delete` → `CategoriaServiceImpl` → `ICategoriaRepo` |
| Registrar una Reserva con uno o más libros (DetalleReserva) | [`ReservaController.save`](../../backend/biblioapp-backend/src/main/java/com/diegomb/controller/ReservaController.java) (`POST /v1/reservas`, cuerpo `ReservaDTO` con `idCliente` y la lista `detalle`) → [`ReservaServiceImpl.saveTransactional`](../../backend/biblioapp-backend/src/main/java/com/diegomb/service/impl/ReservaServiceImpl.java): `@Transactional`, valida cliente, libros y ejemplares disponibles, y guarda la reserva con sus detalles por cascade |
| Listar reservas con fecha, cliente y libros | `ReservaController.findAll` (`GET /v1/reservas`) → `IReservaRepo.findAll` (JPQL con `join fetch`, de la más reciente a la más antigua). Responde [`ConsultaReservaDTO`](../../backend/biblioapp-backend/src/main/java/com/diegomb/dto/ConsultaReservaDTO.java): `fechaReserva`, `cliente` y la lista `libros` |
| Consultar las reservas de un cliente | `ReservaController.findByCliente` (`GET /v1/reservas/cliente/{idCliente}`) → `ReservaServiceImpl.findByCliente` (404 si el cliente no existe) → `IReservaRepo.findByCliente` |
| Validar los requests con `@Valid` | `@Valid` en los `save` y `update` de los controllers. Las reglas están en los DTOs (`@NotNull`, `@NotBlank`, `@Size`, `@Email`, `@Pattern`…): `CategoriaDTO`, `LibroDTO`, `ClienteDTO`, `ReservaDTO`, `DetalleReservaDTO`. Los mensajes se traducen con `back/config/MessageConfig.java` y `src/main/resources/messages*.properties` |
| Control global de excepciones | [`ResponseExceptionHandler.java`](../../backend/biblioapp-backend/src/main/java/com/diegomb/exception/ResponseExceptionHandler.java) (`@RestControllerAdvice`): 404 (`ModelNotFoundException`, recurso inexistente), 409 (`ModelConflictException`, como un libro sin ejemplares, y `DataIntegrityViolationException`, como un dato único repetido), 400 (`MethodArgumentNotValidException`, `ModelValidationException`, JSON mal formado, tipo o parámetro inválido) y 500 genérico. Todas las respuestas usan `CustomErrorTemplate` |
| Persistir en PostgreSQL o Supabase | Driver `postgresql` en `pom.xml`. [`application.yaml`](../../backend/biblioapp-backend/src/main/resources/application.yaml): `spring.datasource.url: ${DB_URL}`, leído del `.env` (`spring.config.import`), y `ddl-auto: update`. Base en Supabase |

## 5. Frontend

Capas: pantallas en `front/pages/`, acceso a la API en `front/services/` (los CRUD extienden `GenericService<T>`),
lecturas con `httpResource` en `front/store/`, formularios con Signal Forms en `front/pages/forms/` y modelos en
`front/model/`. Las rutas están en [`app.routes.ts`](../../frontend/biblioapp-frontend/src/app/app.routes.ts) y el menú
lateral en `front/pages/layout/`.

| Requisito | Dónde se cumple |
| --- | --- |
| Frontend con Angular 22 | `package.json`; componentes standalone, signals y Angular Material |
| Consumir los servicios REST con JSON | [`generic.service.ts`](../../frontend/biblioapp-frontend/src/app/services/generic.service.ts) (`findAll`, `findById`, `save`, `update`, `delete` con `HttpClient`), extendido por `categoria.service.ts`, `libro.service.ts`, `cliente.service.ts` y `reserva.service.ts`. La URL de la API está en `src/environments/` |
| Pantalla para listar, registrar, editar y eliminar libros | Menú **Libro** → `pages/libro`: tabla en [`front/pages/libro/`](../../frontend/biblioapp-frontend/src/app/pages/libro/), alta y edición en el diálogo `libro-edit/` (formulario `pages/forms/libro.form.ts`, con portada opcional) y borrado con confirmación (`shared/components/confirm-dialog/`) |
| Pantalla para listar, registrar, editar y eliminar clientes | Menú **Cliente** → `pages/cliente`: tabla en [`front/pages/cliente/`](../../frontend/biblioapp-frontend/src/app/pages/cliente/), diálogo `cliente-edit/` (`pages/forms/cliente.form.ts`) y borrado con confirmación |
| Pantalla para administrar categorías | Menú **Categoria** → `pages/categoria`: tabla en [`front/pages/categoria/`](../../frontend/biblioapp-frontend/src/app/pages/categoria/), diálogo `categoria-edit/` (`pages/forms/categoria.form.ts`) y borrado con confirmación |
| Pantalla para registrar una reserva (un cliente y uno o más libros) | Menú **Registrar Reserva W.** → `pages/reserva-wizard`: [`front/pages/reserva-wizard/`](../../frontend/biblioapp-frontend/src/app/pages/reserva-wizard/), un `mat-stepper` de 3 pasos (elegir cliente, elegir libros y confirmar) que envía un solo `POST /v1/reservas` |
| Pantalla para listar las reservas realizadas | Menú **Search** → `pages/search`, pestaña **Todas**: [`front/pages/search/`](../../frontend/biblioapp-frontend/src/app/pages/search/) lista todas las reservas (`GET /v1/reservas`) con número, fecha, cliente y cantidad de libros, y el diálogo `search-dialog/` muestra los libros de cada una. Las otras pestañas filtran por número, cliente, fechas o libro |
| Aplicación clara, funcional e integrada con el backend | Avisos de éxito y error con `NotificationService` y `MatSnackBar`. Pruebas con Vitest en `search.component.spec.ts`, `reserva-wizard.component.spec.ts` y `search-dialog.component.spec.ts` |

## 6. Specs y agentes de IA

Instrucciones generales para cualquier agente: [`AGENTS.md`](../../AGENTS.md) de la raíz,
[`backend/biblioapp-backend/AGENTS.md`](../../backend/biblioapp-backend/AGENTS.md) y
[`frontend/biblioapp-frontend/AGENTS.md`](../../frontend/biblioapp-frontend/AGENTS.md). Los `CLAUDE.md` solo los
importan.

| Requisito | Dónde se cumple |
| --- | --- |
| Al menos una spec escrita antes de implementar | Cada spec es `.agents/features/<nombre>/spec/spec.md`, con su objetivo, reglas, criterios de aceptación y el avance de la implementación. **Raíz** ([`.agents/features/`](../features/)): `libro-crud`, `cliente-crud`, `libro-photo-upload`, `mat-dialog-ins-upt`, `wizard-reserva-libro` (registro de reserva) y `search-reserva` (consulta de reservas). **Backend**: `dbentity` (modelo JPA) y `consult-reserva` (registro y consulta de reservas). **Frontend**: `confirm-dialog`. Correcciones: [`.agents/fixes/mantenimiento/`](../fixes/mantenimiento/spec/spec.md) |
| Al menos un agente orientado al desarrollo | Subagentes (`.agents/subagents/<nombre>.md`, con `name`, `description` y el prompt del rol). **Raíz**: [`writer-full-stack-code`](../subagents/writer-full-stack-code.md) (backend y frontend coordinados). **Backend** ([`backend/biblioapp-backend/.agents/subagents/`](../../backend/biblioapp-backend/.agents/subagents/)): `spring-vertical-builder` (verticales CRUD), `writer-backend-code`, `spring-api-reviewer` (revisión de código) y `spring-test-data-generator` (datos de prueba). **Frontend**: [`writer-frontend-code`](../../frontend/biblioapp-frontend/.agents/subagents/writer-frontend-code.md) |
| Specs e instrucciones de los agentes en el repositorio | Todo `.agents/` (raíz, backend y frontend) está versionado. También el workflow [`generate-full-entity-flow`](../../backend/biblioapp-backend/.agents/workflows/generate-full-entity-flow.md), que orquesta subagentes, y las skills de cada nivel (`.agents/skills/`: `dr-jskill`, `java-code-review`, `java-testing`, `angular-developer`…) |
| Instrucciones claras y relacionadas con la solución | Los `AGENTS.md` describen la arquitectura, los comandos y las convenciones reales de cada subproyecto. Cada spec nombra los archivos que cambia y tiene su verificación (Vitest, `curl` o prueba en el navegador) |

## 7. Consideraciones técnicas

| Requisito | Dónde se cumple |
| --- | --- |
| Spring Boot 4.x | `pom.xml`: 4.1.3 |
| Angular 22 | `package.json`: ^22.3.0 |
| REST y JSON | Secciones 4 y 5 |
| PostgreSQL o Supabase | PostgreSQL en Supabase (`application.yaml` + `.env`) |
| Separación de responsabilidades | Backend: `controller`, `service`, `repo`, `model`, `dto`, `exception`, `config`. Frontend: `pages`, `services`, `store`, `pages/forms`, `model`, `shared` |
| DTOs (recomendado) | `back/dto/`: `CategoriaDTO`, `LibroDTO`, `ClienteDTO`, `ReservaDTO`, `DetalleReservaDTO` y `ConsultaReservaDTO` (respuesta de las consultas de reservas) |
| Librerías adicionales sin reemplazar lo pedido | Backend: ModelMapper, Lombok y Spring HATEOAS. Frontend: Angular Material. Además, Supabase Storage para las portadas de los libros |

## 8. Entrega

| Requisito | Dónde se cumple |
| --- | --- |
| Código en un repositorio público | https://github.com/DiegoMBe/BIBLIOTECA_MB |
| README para ejecutar el backend y el frontend y configurar la base | [`README.md`](../../README.md) de la raíz (puesta en marcha completa), [`backend/biblioapp-backend/README.md`](../../backend/biblioapp-backend/README.md) (`.env`, conexión a Supabase, ejecución, endpoints y datos de prueba) y [`frontend/biblioapp-frontend/README.md`](../../frontend/biblioapp-frontend/README.md) |
| `.gitignore` correcto, sin credenciales ni archivos innecesarios | [`.gitignore`](../../.gitignore) de la raíz (`.env`, logs, `_apuntes/`, configuración de los IDE), el del backend (`target/`…) y el del frontend (`node_modules/`, `dist/`…). Las credenciales solo van en `backend/biblioapp-backend/.env`; se sube únicamente [`.env.example`](../../backend/biblioapp-backend/.env.example), con valores ficticios |
| Specs e instrucciones de los agentes incluidas | Sección 6 |
