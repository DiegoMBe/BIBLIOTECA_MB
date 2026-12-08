# Subida de la foto de portada del libro

| | |
| --- | --- |
| **Estado** | Implementado; subida y actualización de fotos probadas con Supabase real. Faltan otros criterios (ver "Avance") |
| **Fecha** | 2026-12-07 |
| **Alcance** | `backend/biblioapp-backend` + `frontend/biblioapp-frontend` |
| **Afecta** | `LibroController`, `ILibroService`, `LibroServiceImpl`, `ResponseExceptionHandler`, `application.yaml`, `.env.example`, servicio y pantallas de libro del frontend, `README.md` del backend y los `AGENTS.md` |

---

# Parte 1 — Especificación

## Problema

La portada del libro se guarda como URL en `Libro.fotoUrl` (campo `foto` en `LibroDTO`) y hoy se escribe a mano en el formulario. El usuario necesita subir un archivo de imagen desde la pantalla de alta y edición de libros.

## Objetivo

Enviar la foto junto con los datos del libro en una sola petición. El backend recibe el archivo, lo sube a un bucket público de Supabase Storage y guarda la URL pública resultante en `fotoUrl`.

## Alcance

Incluye:

* Subida al crear y al actualizar un libro.
* Almacenamiento en un bucket público de Supabase llamado `photos`.
* Validación en el servidor: solo JPEG, PNG o WebP, máximo 2 MB.
* Vista previa en el formulario y miniatura de la portada en el listado.

No incluye:

* Borrar del bucket las fotos reemplazadas o las de libros eliminados.
* Quitar la foto desde la pantalla (solo se puede reemplazar).
* Cambios en la entidad `Libro`, en `LibroDTO` o en la base de datos.

## Decisiones

**El archivo pasa por el backend, no va directo del navegador a Supabase.**
La clave secreta se queda en el servidor y no hacen falta políticas RLS ni CORS en el bucket.

**La subida es parte de `POST /v1/libros` y `PUT /v1/libros/{id}`, no un endpoint aparte.**
Una petición por acción del usuario, sin estados a medio guardar.

**Las peticiones `application/json` se mantienen junto a las `multipart/form-data`.**
El `README.md`, los datos de prueba (`testdata/libro.json`) y la reposición de ejemplares siguen funcionando. El costo son dos métodos más en el controller.

**Solo se aceptan JPEG, PNG y WebP.**
Se excluye SVG, que puede contener scripts.

**El tipo se determina por el contenido del archivo, no por lo que declara el cliente.**
Se leen los primeros bytes (firma). De ese tipo salen la extensión y el `Content-Type` de la subida; el nombre original del archivo no se usa.

| Tipo | Firma | Extensión |
| --- | --- | --- |
| `image/jpeg` | `FF D8 FF` | `jpg` |
| `image/png` | `89 50 4E 47 0D 0A 1A 0A` | `png` |
| `image/webp` | `RIFF` (bytes 0-3) y `WEBP` (bytes 8-11) | `webp` |

**La llamada a Supabase vive en `LibroServiceImpl`, sin capa de abstracción de almacenamiento.**
Elegido por simplicidad.

**El objeto se llama `libros/{uuid}.{ext}` y no incluye `idLibro`.**
Permite subir antes de persistir, así el alta sigue siendo un solo insert.

**Primero se valida el libro y después se sube el archivo.**
Id existente (en actualización), ISBN no repetido y categoría existente se comprueban antes de llamar a Supabase, para no dejar archivos huérfanos cuando la respuesta es `404` o `409`.

**Las fotos reemplazadas se quedan en el bucket.**
Elegido por simplicidad.

**El nombre del bucket no va escrito en el código.**
Es una propiedad de configuración en `application.yaml`.

## Contrato

```
POST /v1/libros        -> 201 Created + cabecera Location
PUT  /v1/libros/{id}   -> 200 OK + LibroDTO
```

Ambos endpoints aceptan dos formatos, con las mismas respuestas:

* `application/json`: el `LibroDTO` en el cuerpo, como hoy. No permite subir archivos.
* `multipart/form-data`: con estas dos partes.

| Parte | Tipo | Obligatoria | Descripción |
| --- | --- | --- | --- |
| `libro` | `application/json` | sí | `LibroDTO`, con las mismas validaciones de hoy |
| `file` | `image/jpeg`, `image/png` o `image/webp` | no | Foto de portada |

Ejemplo del `LibroDTO`:

```json
{
  "idCategoria": 1,
  "tituloLibro": "Cien años de soledad",
  "nombreCompletoAutor": "Gabriel García Márquez",
  "isbnLibro": "978-0-30-747472-8",
  "foto": "",
  "disponible": 10
}
```

La parte `libro` debe llevar el content type `application/json`; si llega como texto plano se rechaza con `415`.

Si no llega `file` (o llega vacío), no se sube nada: `fotoUrl` toma el valor de `LibroDTO.foto`.

Si llega `file`, la URL nueva reemplaza lo que venga en `foto`.

**Atención:** un `PUT` (JSON o multipart) sin `file` y sin el campo `foto` borra la portada. Es el comportamiento actual y no cambia: para conservarla hay que reenviar en `foto` la URL que devuelve el `GET`.

Errores (todos con `CustomErrorTemplate`):

| Caso | Respuesta |
| --- | --- |
| Archivo de un formato no admitido o mayor de 2 MB | `400` |
| Falta la parte `libro` o el DTO no es válido | `400` |
| Content type de la petición no soportado | `415` |
| Libro inexistente en `PUT` | `404` |
| ISBN repetido o categoría inexistente | `409` |
| Fallo o demora de Supabase, o falta de configuración | `500` |

## Criterios de aceptación

* [x] Crear un libro con archivo guarda el objeto en el bucket y persiste su URL pública en `fotoUrl`.
* [x] La URL pública responde con el `Content-Type` de la imagen y se ve en el navegador.
* [ ] Crear un libro sin archivo funciona y deja `fotoUrl` vacío.
* [ ] Actualizar un libro sin archivo, reenviando `foto`, conserva la portada.
* [x] Actualizar un libro con archivo reemplaza la URL guardada.
* [ ] `POST` y `PUT` con `application/json` siguen funcionando como antes.
* [x] Un SVG, un GIF o un archivo de texto renombrado a `.jpg` se rechazan con `400`.
* [ ] Un archivo mayor de 2 MB se rechaza con `400`, y el navegador recibe ese código (no un error de red).
* [x] Un `409` (ISBN repetido o categoría inexistente) no sube nada al bucket.
* [ ] Pulsar OK o Enter varias veces mientras se guarda envía una sola petición.
* [ ] Ante un `400`, `500` o error de red, la pantalla muestra un aviso y se queda en el formulario.
* [ ] El listado muestra la portada, o un icono cuando el libro no tiene.
* [ ] Se mantienen las reglas actuales de `disponible` (alta: 10 por defecto; edición: conserva el valor).
* [ ] Backend (`./mvnw clean package`) y frontend (`npm run build`) compilan.
* [x] La documentación queda actualizada (ver "Documentación").

---

# Parte 2 — Implementación

## Backend (`backend/biblioapp-backend`, paquete `com.diegomb`)

| Archivo | Cambio |
| --- | --- |
| `controller/LibroController.java` | Los `POST` y `PUT /{id}` actuales se quedan, con `consumes = application/json`. Se agregan dos métodos con `consumes = multipart/form-data`, con `@Valid @RequestPart("libro") LibroDTO` y `@RequestPart(value = "file", required = false) MultipartFile`. |
| `service/ILibroService.java` | Agrega `saveWithPhoto(Libro, MultipartFile)` y `updateWithPhoto(Integer, Libro, MultipartFile)`. `ICRUD` y `CRUDImpl` no se tocan. |
| `service/impl/LibroServiceImpl.java` | Implementa los dos métodos (detalle abajo). Reutiliza las reglas actuales de `save`/`update` (ignorar el id en el alta, ISBN, categoría, `disponible`). |
| `exception/ResponseExceptionHandler.java` | Nuevos manejadores: `MaxUploadSizeExceededException` -> `400`, `MissingServletRequestPartException` -> `400`, `HttpMediaTypeNotSupportedException` -> `415`. Sin ellos, el manejador genérico de `Exception` respondería `500`. |
| `resources/application.yaml` | Límites multipart y configuración de Supabase (abajo). |
| `.env.example` | Agrega `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y `SUPABASE_BUCKET` con valores ficticios. |

Para los archivos inválidos se reutiliza `ModelValidationException`, que ya responde `400`.

`config/MapperConfig.java` no cambia: `libroMapper` ya convierte `foto` <-> `fotoUrl`.

### Flujo en `LibroServiceImpl`

1. Si hay archivo, comprobar que no supere `biblioapp.libro.foto.max-size` y detectar su tipo por la firma. Si no es JPEG, PNG ni WebP, rechazar.
2. Validar el libro (id en actualización, ISBN, categoría). En el alta hay que agregar la comprobación de categoría, que hoy la resuelve la FK al insertar.
3. Subir con `RestClient` de Spring (sin dependencias nuevas) a `POST {supabase.url}/storage/v1/object/{bucket}/libros/{uuid}.{ext}`:
   * cabeceras `Authorization: Bearer <clave>`, `apikey`, `x-upsert: false`;
   * **`Content-Type` con el tipo detectado**; sin él la imagen se enviaría como `application/octet-stream`;
   * tiempos límite: 5 s para conectar y 30 s para la respuesta.
4. Asignar a `fotoUrl` el valor `{supabase.url}/storage/v1/object/public/{bucket}/libros/{uuid}.{ext}`.
5. Delegar en `save` / `update`.

Si hay archivo y falta `supabase.url` o `supabase.key`, lanzar `IllegalStateException` con un mensaje claro (`500`) sin llamar a Supabase.

Se respetan los comentarios didácticos existentes.

### Propiedades de configuración

```yaml
spring:
  servlet:
    multipart:
      max-file-size: 2MB
      max-request-size: 3MB
      resolve-lazily: true              # para que el 400 por tamaño lleve cabeceras CORS

supabase:
  url: ${SUPABASE_URL}                  # https://<ref-del-proyecto>.supabase.co
  key: ${SUPABASE_SERVICE_ROLE_KEY}     # solo en .env, nunca en git
  bucket: ${SUPABASE_BUCKET}

biblioapp:                              # se agrega dentro del bloque que ya existe
  libro:
    foto:
      max-size: 2MB
```

Las variables se manejan solo en el `.env`, sin valores por defecto en el yaml: si falta alguna, la app no arranca. Con `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY` vacías, se pueden guardar libros sin foto y solo la subida responde `500`.

## Frontend (`frontend/biblioapp-frontend`, `src/app`)

| Archivo | Cambio |
| --- | --- |
| `services/libro.service.ts` | Sobrescribe `save(libro, file?)` y `update(id, libro, file?)` para enviar `FormData`: `libro` como `Blob` de tipo `application/json`, más `file` si existe. `GenericService` no se toca. |
| `pages/libro/libro-edit/libro-edit.component.{ts,html,css}` | Cambios del formulario (detalle abajo). |
| `pages/libro/libro.component.{ts,html,css}` | Nueva columna `foto` ("Portada") con miniatura vertical, o el icono `menu_book` si no hay foto. Ajustar el `colspan` de la fila sin datos (7 -> 8). El filtro no cambia. |
| `pages/forms/libro.form.ts` | `foto` se queda en el modelo para devolver la URL actual al actualizar; `maxLength(path.foto, 250)` se mantiene. |

### Formulario de libro

* El campo de texto "URL DE LA FOTO" se reemplaza por un `<input type="file" accept="image/jpeg,image/png,image/webp">` oculto que abre un botón.
* Muestra vista previa de la portada, aviso "JPEG, PNG o WebP, máx. 2 MB", nombre del archivo elegido y errores de tipo y tamaño (OK deshabilitado mientras haya error).
* El archivo se guarda en el signal `$file` y se pasa al servicio.
* Un signal `$guardando` deshabilita OK mientras la petición está en curso, y `operate()` no hace nada si ya se está guardando (cubre el envío con Enter). Vuelve a `false` al terminar, con éxito o error. Evita libros duplicados: la unicidad del ISBN solo la controla el service.
* Errores: se mantiene el aviso del `409`; se agregan avisos para el `400` (archivo o datos no válidos) y para el `500` o error de red (no se pudo guardar). En todos los casos se queda en el formulario.

El botón y la vista previa deben cumplir las reglas de accesibilidad del `AGENTS.md` del frontend (texto alternativo en las imágenes, botón operable con teclado, errores legibles).

## Documentación

* `backend/biblioapp-backend/README.md`: documentar la variante multipart con un ejemplo de `curl`, las variables de Supabase y la creación del bucket. En el ejemplo de reposición de ejemplares por `PUT`, indicar que hay que reenviar `foto`.
* "Estado actual" de los `AGENTS.md` de backend y frontend.
* Este spec: estado y criterios de aceptación.

## Requisitos previos

* Crear en Supabase el bucket `photos` y marcarlo como público.
* Poner `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en el `.env` del backend.

## Puntos a verificar al implementar

* **`400` por tamaño y CORS:** Spring puede rechazar el archivo antes de agregar las cabeceras CORS, y Angular vería un error de red. Si ocurre, probar `spring.servlet.multipart.resolve-lazily: true`.
* Con archivos muy grandes, Tomcat puede cortar la conexión antes de responder. Si ocurre, ajustar `server.tomcat.max-swallow-size`.
* Las URL externas que ya estén guardadas en `fotoUrl` deben seguir mostrándose.

---

# Avance (2026-12-07)

## Hecho

Backend y frontend implementados según la Parte 2. Documentación actualizada.

## Cómo se comprobó

* Backend: `./mvnw -DskipTests clean package` con JDK 25. **No se ejecutaron los tests** (`contextLoads` arranca contra la base real).
* API: arnés temporal con el controller, el service y los manejadores reales, **repositorios falsos y Storage simulado** en localhost. Se comprobaron los códigos del contrato, la ruta, las cabeceras y el `Content-Type` de la subida, `disponible`, la conservación y el reemplazo de `foto` y el JSON de siempre. Los criterios marcados `[x]` de rechazo (`400`) y `409` sin subida se comprobaron así.
* Frontend: `npm run build` y un spec temporal de Vitest (jsdom, HTTP simulado): una sola petición al repetir OK o Enter, avisos ante `400`, `409`, `500` y error de red, validación de tipo y tamaño, y portada o icono en el listado.

* Con Supabase y la base reales: el usuario probó la subida y la actualización de fotos. Además se subieron las 10 portadas de `testdata/photo_libros` con `PUT` multipart: cada URL pública devolvió el mismo archivo como `image/png` y los demás datos no cambiaron.

## Pendiente

* Probar los criterios sin marcar con la API real, la base de datos y el navegador.
* Ejecutar `./mvnw clean package` con tests.

## Ajustes respecto a lo especificado

* Se agregó `resolve-lazily: true`: sin él, el `400` por tamaño salía sin cabeceras CORS.
* Con `resolve-lazily`, Spring lanza `MultipartException` y no `MaxUploadSizeExceededException` (su subclase). El manejador captura la clase padre; así un cuerpo multipart mal formado también responde `400`.
* No hizo falta ajustar `server.tomcat.max-swallow-size`: hasta 20 MB se recibió el `400`.
* Si falla la llamada a Supabase, el cliente recibe `500` con un mensaje genérico y el detalle queda en el log.
* El formulario descarta el archivo elegido al pasar a editar otro libro (Angular reutiliza el componente).
* Un `415` por el content type de la petición sale sin cabeceras CORS; el frontend no envía ese caso.
