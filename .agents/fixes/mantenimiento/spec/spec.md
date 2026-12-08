# Fix — Mantenimiento

| | |
| --- | --- |
| **Fecha** | 2026-12-07 |
| **Alcance** | `backend/biblioapp-backend` y `frontend/biblioapp-frontend` |

| Apartado | Estado |
| --- | --- |
| [1. El registro editado se va al final del listado](#apartado-1--el-registro-editado-se-va-al-final-del-listado) | Implementado, pendiente de probar contra el backend real |
| [2. Íconos del menú lateral](#apartado-2--íconos-del-menú-lateral) | Implementado y revisado por el usuario |
| [3. Bordes del menú y la cabecera, y margen del contenido](#apartado-3--bordes-del-menú-y-la-cabecera-y-margen-del-contenido) | Implementado y revisado por el usuario |

> En cada apartado, la Parte 1 es la especificación y la Parte 2 se completa al implementar.

---

# Apartado 1 — El registro editado se va al final del listado

| | |
| --- | --- |
| **Estado** | Implementado, pendiente de probar contra el backend real |
| **Alcance** | `backend/biblioapp-backend` |
| **Afecta** | `repo/I{Categoria,Cliente,Libro,Usuario}Repo` y `service/impl/{Categoria,Cliente,Libro,Usuario}ServiceImpl` |
| **Referencia** | Query methods derivados del nombre (Spring Data JPA) y `repo/IReservaRepo.java` |

## Parte 1 — Especificación

### Problema

En los listados de categorías, clientes y libros, después de editar un registro y guardar, ese registro aparece al final de la tabla en vez de quedarse en su lugar.

### Causa

**El backend no pide ningún orden.** `GET /v1/<recurso>` termina en `CRUDImpl.findAll()`, que llama a `JpaRepository.findAll()`. Ese método genera un `select ... from t_<tabla>` **sin `ORDER BY`**.

**Sin `ORDER BY`, SQL no garantiza ningún orden.** PostgreSQL devuelve las filas en el orden físico en que están guardadas en la tabla.

**En PostgreSQL un `UPDATE` no modifica la fila en su sitio** (MVCC): marca la versión vieja como obsoleta y escribe una versión nueva, normalmente al final de la tabla. Por eso la siguiente lectura sin orden devuelve la fila editada al final. Los registros recién creados también van al final, así que el orden "parece" por id hasta que se edita algo.

**El frontend no reordena.** Las tablas tienen `matSort`, pero sin `matSortActive`: mientras el usuario no hace clic en una cabecera, muestran las filas tal como llegan. Tras guardar, el diálogo cierra con `true`, el listado llama a `reload()` y pinta el nuevo orden que devolvió la API.

Las reservas no tienen el problema: `IReservaRepo` sobrescribe `findAll()` con `order by r.fechaReserva desc, r.idReserva desc`.

### Objetivo

Que `GET` de categorías, clientes, libros y usuarios devuelva siempre las filas ordenadas por id ascendente, de modo que editar un registro no cambie su posición.

### Alcance

Dentro:

* Un query method derivado `findAllByOrderById<Entidad>Asc()` en `ICategoriaRepo`, `IClienteRepo`, `ILibroRepo` e `IUsuarioRepo`.
* Un override de `findAll()` en cada servicio correspondiente que llama a ese método.

Fuera:

* `CRUDImpl` y `ReservaServiceImpl`: sin cambios (las reservas ya ordenan con la `@Query` de `IReservaRepo`).
* Repositorios: sin `@Query` nuevas.
* Frontend: sin cambios. El orden por columna con `matSort` sigue igual.
* Paginación u orden configurable desde la API.

### Reglas

**Sin `@Query`: Spring Data arma la consulta a partir del nombre del método.** `findAllByOrderByIdUsuarioAsc` genera `select ... order by idUsuario asc`.

**El método derivado no reemplaza a `findAll()`**, así que cada servicio sobrescribe `findAll()` para llamarlo. El controller y `CRUDImpl` no cambian.

**Orden: id ascendente.** Es el orden que el usuario ve hoy antes de editar (los nuevos al final), así que el listado no cambia de aspecto.

**Se conservan los comentarios didácticos y el código comentado.**

### Cambios

Rutas relativas a `backend/biblioapp-backend/src/main/java/com/diegomb/`.

| Repo (`repo/`) | Método | Servicio (`service/impl/`) |
| --- | --- | --- |
| `ICategoriaRepo` | `findAllByOrderByIdCategoriaAsc()` | `CategoriaServiceImpl` |
| `IClienteRepo` | `findAllByOrderByIdClienteAsc()` | `ClienteServiceImpl` |
| `ILibroRepo` | `findAllByOrderByIdLibroAsc()` | `LibroServiceImpl` |
| `IUsuarioRepo` | `findAllByOrderByIdUsuarioAsc()` | `UsuarioServiceImpl` |

Ejemplo:

```java
// IUsuarioRepo
List<Usuario> findAllByOrderByIdUsuarioAsc();

// UsuarioServiceImpl
@Override
public List<Usuario> findAll() throws Exception {
    return repo.findAllByOrderByIdUsuarioAsc();
}
```

### Criterios de aceptación

* [ ] En categorías, clientes y libros, editar un registro y guardar lo deja en la misma posición de la tabla.
* [ ] `GET /v1/categorias`, `/v1/clientes`, `/v1/libros` y `/v1/usuarios` devuelven las filas ordenadas por id ascendente, también después de un `PUT`.
* [ ] Crear un registro lo sigue mostrando al final.
* [ ] El orden por columna (clic en la cabecera) sigue funcionando.
* [ ] `GET /v1/reservas` mantiene su orden (fecha descendente) y sigue trayendo los detalles.
* [ ] El backend compila con JDK 25 y arranca.

### Requisitos previos

* Para probar: backend en el puerto 9696 con el `.env` configurado y frontend en `npm start`.

### Limitaciones conocidas

* Una entidad nueva sale sin orden hasta que se le agregue su método derivado y el override en su servicio.
* Con `matSort` activo en una columna, el orden lo decide esa columna, no el id.

## Parte 2 — Implementación

### Archivos

Rutas relativas a `backend/biblioapp-backend/src/main/java/com/diegomb/`.

| Archivo | Cambio |
| --- | --- |
| `repo/I{Categoria,Cliente,Libro,Usuario}Repo.java` | Método `findAllByOrderById<Entidad>Asc()`. |
| `service/impl/{Categoria,Cliente,Libro,Usuario}ServiceImpl.java` | Override de `findAll()` que llama a ese método. |

### Desviaciones

Antes de la definitiva se aplicaron (solo compiladas, sin probar) otras dos formas, que el usuario descartó:

1. `@Override` + `@Query("... order by ... asc")` sobre `findAll()` en los 4 repos.
2. Orden genérico en `CRUDImpl.findAll()` con `findAll(Sort)` y el nombre del id por convención (con un override en `ReservaServiceImpl` para conservar su consulta).

Ambas se revirtieron; `CRUDImpl` y `ReservaServiceImpl` quedaron como estaban.

### Verificación

**Compilado**

* `mvnw.cmd compile` con JDK 25: sin errores.

**Probado contra el backend real**

* Pendiente. Spring Data valida los nombres de los métodos derivados al arrancar la app.

**Sin probar**

* Todos los criterios de aceptación.

---

# Apartado 2 — Íconos del menú lateral

| | |
| --- | --- |
| **Estado** | Implementado y revisado por el usuario |
| **Alcance** | `frontend/biblioapp-frontend` |
| **Afecta** | `src/app/pages/layout/layout.component.html` |
| **Referencia** | Fuente `Material Symbols Outlined` cargada en `src/index.html` |

## Parte 1 — Especificación

### Problema

Varios íconos del menú lateral no representan su opción: un libro se muestra con una estrella (`star_rate`), los clientes con el símbolo de accesibilidad (`accessibility`), las categorías con un portapapeles (`assignment`) y el wizard de reserva con un carrusel (`view_carousel`).

### Objetivo

Que cada opción del menú tenga un ícono que se entienda sin leer la etiqueta.

### Alcance

Dentro:

* Cambiar el nombre del ícono (`<mat-icon>...</mat-icon>`) de las opciones del menú lateral.
* Opcional: los 2 íconos del menú de la barra superior (cuenta y salir).

Fuera:

* Textos de las opciones, rutas, orden del menú y estilos.
* Íconos de los listados y diálogos (editar, eliminar, botón flotante).

### Propuesta

Menú lateral:

| Opción | Ícono actual | Ícono propuesto | Por qué |
| --- | --- | --- | --- |
| Search | `search` | `search` (sin cambio) | Ya es el estándar para buscar. |
| Registrar Reserva W. | `view_carousel` | `bookmark_add` | "Apartar" un libro; el carrusel no dice nada de reservas. Alternativa: `event_available`. |
| Categoria | `assignment` | `category` | Ícono propio de Material para categorías. |
| Libro | `star_rate` | `menu_book` | Un libro abierto; la estrella sugiere favoritos o calificación. |
| Cliente | `accessibility` | `group` | Personas; el actual es el símbolo de accesibilidad. Alternativa: `person`. |
| Reporte | `assessment` | `assessment` (sin cambio) | Ya representa un reporte con gráfico. |

Barra superior (opcional):

| Opción | Ícono actual | Ícono propuesto |
| --- | --- | --- |
| My account | `account_box` | `account_circle` |
| Logout | `exit_to_app` | `logout` |

### Reglas

**Solo nombres que existan en `Material Symbols Outlined`**, la fuente que carga `index.html`. Todos los propuestos existen ahí.

**Accesibilidad:** las opciones tienen texto visible, así que el ícono es decorativo; `mat-icon` ya lo marca con `aria-hidden="true"`. No hace falta agregar `aria-label`.

### Criterios de aceptación

* [x] Cada opción del menú lateral muestra el ícono aprobado (ninguno aparece como texto o cuadro vacío). — _revisado por el usuario._
* [ ] Las opciones siguen navegando a su ruta y marcando la activa.
* [x] `npm run build` termina sin errores nuevos. — _con el aviso de presupuesto que ya existía._

## Parte 2 — Implementación

### Archivos

| Archivo | Cambio |
| --- | --- |
| `frontend/biblioapp-frontend/src/app/pages/layout/layout.component.html` | Menú lateral: `bookmark_add`, `category`, `menu_book` y `group`. Barra superior: `account_circle` y `logout`. |

### Desviaciones

* Se aplicaron también los 2 íconos opcionales de la barra superior, aprobados por el usuario junto con la propuesta.

### Verificación

**Compilado**

* `npm run build`: sin errores. Sigue el aviso del presupuesto de 500 kB (paquete inicial: 935,70 kB).

**Probado por el usuario**

* El usuario revisó los íconos en el navegador y confirmó que se ven bien.

---

# Apartado 3 — Bordes del menú y la cabecera, y margen del contenido

| | |
| --- | --- |
| **Estado** | Implementado y revisado por el usuario |
| **Alcance** | `frontend/biblioapp-frontend` |
| **Afecta** | `src/app/pages/layout/layout.component.{html,css}` |
| **Referencia** | Variables de sistema de Material 3 (`--mat-sys-*`) definidas por `src/material-theme.scss` |

## Parte 1 — Especificación

### Problema

La cabecera, el menú lateral y el contenido no tienen separación visual: el menú se confunde con el contenido al abrirse y los listados (filtro y tabla) quedan pegados a los bordes de la ventana.

### Objetivo

Mejorar un poco la presentación con un estilo sobrio: separar la cabecera y el menú con un borde fino y darle margen interno al contenido.

### Alcance

Dentro:

* Cabecera (`mat-toolbar`): borde inferior fino y sombra suave.
* Menú lateral (`mat-sidenav`): borde derecho fino, sin las esquinas redondeadas que Material 3 pone a la derecha.
* Logo del menú: centrado.
* Contenido (`mat-sidenav-content`): margen interno.

Fuera:

* Colores del tema, tipografía, íconos y textos.
* Estilos de cada pantalla (listados, diálogos, wizard).
* El estilo `.active` y `.myButton` del menú.

### Reglas

**Nada elaborado:** 1 px de borde, una sombra de nivel 1 y sin colores nuevos.

**Colores del tema, no fijos:** el borde usa `var(--mat-sys-outline-variant)` y la sombra `var(--mat-sys-level1)`, para que siga al tema (claro u oscuro).

**La cabecera queda encima del menú** (`position: relative; z-index: 2`), para que su sombra no quede tapada al abrirlo.

**El radio se quita con el token de Material** (`--mat-sidenav-container-shape`), no sobrescribiendo `border-radius`: es la forma prevista por Material y no depende de la especificidad de sus selectores.

**Las clases siguen el prefijo `example-` que ya usa el layout** (`example-toolbar` ya estaba en el HTML sin estilo).

### Cambios

| Elemento | Clase | Estilo |
| --- | --- | --- |
| `mat-toolbar` | `example-toolbar` (ya existía) | `border-bottom: 1px solid var(--mat-sys-outline-variant)`, `box-shadow: var(--mat-sys-level1)` |
| `mat-sidenav` | `example-sidenav` (nueva) | `--mat-sidenav-container-shape: 0` (sin radio) y `border-right: 1px solid var(--mat-sys-outline-variant)` |
| `img` del logo | `example-logo` (nueva, reemplaza `style="margin-left: 20px"`) | `display: block; margin: 16px auto`. Se agrega `alt="BiblioApp"`. |
| `mat-sidenav-content` | `example-content` (nueva) | `padding: 16px 24px` |

### Criterios de aceptación

* [x] La cabecera muestra una línea fina y una sombra suave en su borde inferior. — _revisado por el usuario._
* [x] Al abrir el menú, se ve una línea fina que lo separa del contenido y sus esquinas derechas son rectas. — _revisado por el usuario._
* [x] El logo queda centrado en el menú. — _revisado por el usuario._
* [x] El filtro y la tabla de los listados ya no quedan pegados a los bordes. — _revisado por el usuario._
* [x] El wizard de reserva no queda con un margen excesivo. — _revisado por el usuario; se deja el `padding` propio del wizard._
* [x] `npm run build` termina sin errores nuevos. — _con el aviso de presupuesto que ya existía._

### Limitaciones conocidas

* El wizard de reserva ya tenía `padding: 16px` en su `:host`; con el margen del contenido queda con 32 px arriba y abajo y 40 px a los lados. Si se ve excesivo, quitar ese `padding` del wizard.

## Parte 2 — Implementación

### Archivos

| Archivo | Cambio |
| --- | --- |
| `frontend/biblioapp-frontend/src/app/pages/layout/layout.component.html` | Clases `example-sidenav` en `mat-sidenav`, `example-content` en `mat-sidenav-content` y `example-logo` (más `alt`) en el logo. |
| `frontend/biblioapp-frontend/src/app/pages/layout/layout.component.css` | Estilos de `.example-toolbar`, `.example-sidenav`, `.example-logo` y `.example-content`. |

### Desviaciones

* A pedido del usuario, tras la primera versión: se quitó el radio de las esquinas derechas del menú y se centró el logo.
* Se agregó `alt="BiblioApp"` al logo: AXE exige texto alternativo en las imágenes.

### Verificación

**Compilado**

* `npm run build`: sin errores. Sigue el aviso del presupuesto de 500 kB (paquete inicial: 936,16 kB).

**Probado por el usuario**

* El usuario revisó en el navegador la cabecera, el menú (esquinas y logo) y los márgenes, y confirmó que se ven bien.

**Sin probar**

* Revisión de accesibilidad con AXE.
