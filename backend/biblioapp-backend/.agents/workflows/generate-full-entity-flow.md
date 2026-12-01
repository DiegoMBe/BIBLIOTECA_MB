# Generate Full Entity Flow

Construye la vertical del backend para una o más entidades, la revisa y, solo si la revisión no deja hallazgos críticos, la puebla con datos de prueba a través de los endpoints REST de creación.

## Assigned Agents

Tres subagentes (en `.agents/subagents/`) se ejecutan en orden y cada uno condiciona al siguiente:

1. `spring-vertical-builder`: implementa la vertical (entidad en `model`, DTO, repo, service, service impl, controller y configuración del mapper en `MapperConfig`).
2. `spring-api-reviewer`: revisa lo construido. El subagente tiene su propio checklist (incluida la skill `java-code-review`); este workflow solo decide si los hallazgos bloquean.
3. `spring-test-data-generator`: escribe los payloads de seed en `testdata/<entidad>.json` (p. ej. `testdata/categoria.json`).

Este workflow define la secuencia, la decisión de bloqueo y ejecuta las llamadas curl: `spring-test-data-generator` solo escribe los archivos JSON, no ejecuta peticiones (y como aquí la inserción ya forma parte del flujo, no hace falta la confirmación con la que ese subagente cierra su reporte). Todos los datos se insertan a través de los propios controllers de la aplicación, nunca por SQL ni escribiendo directamente con los repositorios.

## Required Input

* Objetivo: una sola entidad (p. ej. `Libro`), un grupo de entidades o un paquete completo (p. ej. `com.diegomb.model`, es decir, todas las clases de entidad que contiene, excluyendo `Usuario`, `Rol`, `Menu`, `Reserva` y `DetalleReserva`).

## Workflow

1. Resolver el objetivo a una lista concreta de entidades y, para cada una, comprobar si su vertical ya existe o hay que crearla.
2. Determinar el orden de dependencias (qué entidades referencian a otra por id, como `idCategoria` en `LibroDTO`, o por DTO anidado) y dejarlo explícito. Ese orden guía tanto la construcción del paso 4 como la inserción del paso 10.
3. Si el objetivo era un paquete completo, informar la lista resuelta y el orden de dependencias, y confirmarlos con el usuario antes de crear nada.
4. Delegar en `spring-vertical-builder`, una entidad a la vez y en orden de dependencias, para que las verticales referenciadas existan antes que las que las referencian.
5. Confirmar que el proyecto compila antes de seguir (`./mvnw -DskipTests compile`, en Windows `mvnw.cmd -DskipTests compile`); si el subagente informa problemas de compilación o de implementación, pedirle que los resuelva primero.
6. Delegar la revisión en `spring-api-reviewer`, pasándole todas las capas producidas en el paso 4 (model, dto, repo, service, service.impl, controller y cualquier cambio en `MapperConfig`).
7. Clasificar los hallazgos. Un hallazgo es crítico cuando puede causar un fallo en tiempo de ejecución, pérdida o corrupción de datos (ojo: con `ddl-auto: update` cualquier cambio de entidad altera el esquema de la BD real en Supabase) o un contrato de API roto; todo lo demás (nombres, comentarios, duplicación menor, estilo, cobertura de tests opcional) es no crítico y no bloquea.
8. Si algún hallazgo es crítico, devolverlo a `spring-vertical-builder` y repetir el paso 6. Como máximo dos veces; si sigue quedando un hallazgo crítico, detenerse e informarlo sin cargar ningún dato.
9. Cuando no quede ningún hallazgo crítico abierto, consultar el estado actual de la BD y luego generar los datos:

    * Comprobar que la app responde (p. ej. `curl.exe -s {baseUrl}/v1/categorias`, con `{baseUrl}` por defecto `http://localhost:9696`). Si no responde, detenerse y pedir al usuario que la levante con `./mvnw spring-boot:run` (en Windows `mvnw.cmd spring-boot:run`); no arrancarla por cuenta propia.
    * Consultar el `GET {baseUrl}/v1/<recurso-en-plural>` de cada entidad y anotar cuántos registros tiene (`K`) y sus ids, en el orden del `GET`.
    * Delegar en `spring-test-data-generator` la producción de `testdata/<entidad>.json` para cada entidad que exponga un endpoint de creación (`POST`) y para cualquier dependencia que todavía necesite datos de seed. Pasarle los registros existentes de cada entidad para que aplique su regla de "Tablas con datos existentes": si la tabla ya tiene datos, genera registros nuevos (3 por defecto) al final del archivo, sin repetir los existentes, y puede apuntar los marcadores de las entidades dependientes tanto a registros existentes como a nuevos.
10. En el orden de dependencias del paso 2, insertar cada entidad contra la aplicación en ejecución con `curl -X POST {baseUrl}/v1/<recurso-en-plural>` (p. ej. `/v1/categorias`), usando `Content-Type: application/json`. En PowerShell usar `curl.exe` (no el alias `curl`).

    * Cada `testdata/<entidad>.json` es un arreglo cuyas primeras `K` posiciones son los registros que ya existían (en el orden del `GET`). Esas posiciones **no se vuelven a insertar**: su id es el que devolvió el `GET` para la misma posición.
    * Enviar un `POST` solo por cada elemento nuevo (posiciones `K+1..N`), en orden, y guardar el id que devuelve cada uno (en el cuerpo o en la cabecera `Location`) según su posición.
    * Justo antes de insertar, volver a consultar el `GET`. Si `K` cambió desde el paso 9, detenerse y regenerar, porque las posiciones ya no coincidirían.
    * Reemplazar cada marcador entre comillas (`"{{idCategoria:1}}"`) por el id numérico real, sin comillas: `"idCategoria": 5`. El número del marcador es la posición del registro en el archivo de la entidad referenciada. Si la posición es `≤ K`, se usa el id del registro existente; si es mayor, el id creado en este mismo flujo.
11. Confirmar que cada llamada devolvió `201 Created` o `200 OK` antes de pasar a la siguiente entidad dependiente; si una falla, detenerse e informarlo.
12. Devolver un resumen final que incluya:

    * La lista de entidades resuelta y el orden de dependencias usado
    * Archivos modificados por entidad, contrato de los endpoints, reglas de validación y resultado de la compilación
    * Hallazgos ordenados por severidad con referencias de archivo/línea, cuáles fueron críticos, qué se corrigió y se volvió a revisar, y qué hallazgos no críticos se aceptaron
    * Entidades pobladas, cuántos registros recibió cada una y los ids resueltos que se usaron para satisfacer las dependencias
    * Cualquier entidad omitida y por qué (sin endpoint de creación, fuera de alcance o una dependencia que falló)

## Acceptance Criteria

- La lista de entidades resuelta coincide con el objetivo pedido, sea una entidad, un grupo o un paquete.
- El proyecto compila antes de que se ejecute el paso de revisión.
- No se generan ni insertan datos de prueba mientras haya un hallazgo crítico abierto.
- Los hallazgos no críticos no bloquean la carga de datos, pero todos aparecen en el resumen final.
- Los datos se insertan solo a través de los endpoints REST de creación, nunca por SQL ni escribiendo directamente con los repositorios.
- `Usuario`, `Rol`, `Menu`, `Reserva` y `DetalleReserva` nunca se pueblan con este workflow.
- Las entidades solo se insertan después de que existan sus dependencias.
- Si una entidad ya tiene registros, esos registros no se vuelven a insertar, pero se le agregan registros nuevos que no los repiten. Sus ids existentes se pueden reutilizar en las FK de las entidades dependientes.
- El resumen final lista todos los ids creados, para poder rastrear o limpiar los datos más tarde.
