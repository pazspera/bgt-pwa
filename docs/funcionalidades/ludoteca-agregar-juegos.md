# Ludoteca: buscar y agregar juegos del catálogo

| | |
|---|---|
| Estado | Propuesta (2026-12-17) |
| Repos | `bgt-pwa` (este) y `bgt-api` |
| Se prueba en | Chrome de Android, con la app instalada como PWA |

## 1. Problema

Un usuario nuevo entra a bgt y la pantalla **Ludoteca** muestra:

> ¡Oh, no! Ocurrió un error — Error 404: No se pudo obtener la ludoteca

No es un error: el usuario todavía no tiene ludoteca. La API (`GET /collections/primary/games`) contesta 404 cuando no
existe, y la app lo muestra como falla. Aunque lo mostrara bien, el usuario no tiene cómo agregar juegos: el texto de
"sin juegos" dice "Todavía no se pueden agregar juegos". El catálogo ya está cargado (184 mil juegos de BoardGameGeek,
con imagen y detalle), pero no hay forma de llegar a él desde la app.

Además, al abrir la app aparece siempre el aviso "Conectado a la base de datos", que no le sirve al usuario.

## 2. Objetivo

Que un usuario, desde el celular, pueda armar su ludoteca buscando juegos del catálogo por nombre, con la misma
forma de trabajo que ya conoce de **Jugadores** y **Partidas**.

### Historias de usuario

1. Como usuario nuevo, quiero ver una ludoteca vacía con una invitación a agregar juegos, y no un error.
2. Como usuario, quiero buscar un juego por nombre y agregarlo a mi ludoteca con un toque.
3. Como usuario, quiero ver la miniatura de cada juego, en la búsqueda y en mi ludoteca, para reconocerlo rápido.
4. Como usuario, quiero abrir un juego de mi ludoteca y ver su detalle (imagen, descripción, jugadores, duración,
   complejidad, edad, con cuántos se juega mejor).
5. Como usuario, no quiero ver avisos técnicos al abrir la app.

### Fuera de alcance

- Crear juegos que no están en el catálogo (cargarlos a mano).
- Varias ludotecas por usuario: se trabaja siempre con la principal.
- Buscar por nombres alternativos o en español: el catálogo guarda el nombre principal de BGG (en general, en inglés).
- Buscar sin conexión.
- Editar datos de un juego del catálogo (lo hace solo un admin; ver `bgt-api/docs/pendientes.md`).

## 3. Experiencia

Todo pensado primero para el celular (pantalla de 360 px de ancho, uso con el pulgar).

### Ludoteca vacía

- Título "Ludoteca", un texto corto ("Todavía no agregaste juegos") y un botón principal **Agregar juego**.
- Es el mismo botón que en Jugadores, y queda visible también cuando la ludoteca tiene juegos.

### Buscador

- Se abre en una **hoja inferior** (`v-bottom-sheet`), como Agregar jugador, a pantalla casi completa en el celular.
- Arriba, un campo de búsqueda con el foco puesto: el teclado de Android se abre solo. El campo usa
  `type="search"`, `inputmode="search"`, `enterkeyhint="search"`, `autocomplete="off"` y un botón para borrarlo.
- Busca **desde 2 letras** (hay juegos como *Ra* o *Go*), con una pausa de 300 ms desde la última tecla (sin botón "Buscar"). Si llega una
  respuesta vieja después de una nueva, se descarta (`AbortController`).
- Cada resultado es una fila de al menos 56 px de alto con:
  - la miniatura (56×56, recortada sin deformar), o un ícono si no tiene;
  - el nombre y el año (`Catan · 1995`) y, si es una expansión, la marca "Expansión";
  - a la derecha, un botón **Agregar**, o la marca **En tu ludoteca** si ya está.
- Al agregar: el botón muestra que está cargando y queda deshabilitado (para no agregarlo dos veces). Si sale bien,
  pasa a "En tu ludoteca" y aparece el aviso "Catan se agregó a tu ludoteca". La hoja sigue abierta para seguir
  agregando.
- Estados: "Escribí al menos 2 letras", buscando (filas de carga), "No encontramos juegos con «…»", sin conexión
  ("Necesitás conexión para buscar") y error del servidor.
- Se cierra deslizando hacia abajo, con el botón cerrar o con el botón **atrás** de Android. Al cerrarla, la ludoteca
  se actualiza.

### Ludoteca con juegos

- Las tarjetas actuales (`BoardgameCard`) suman la **miniatura** arriba.
- Tocar la tarjeta abre el detalle. El botón de "registrar partida" de la tarjeta sigue igual.

### Detalle del juego

- Ruta nueva `/ludoteca/:id` (atrás vuelve a la ludoteca, y se puede compartir o recargar).
- Imagen grande arriba (`image_url`, con la miniatura de respaldo), nombre, año, y una fila de datos:
  jugadores, duración, complejidad, edad mínima, "mejor con N", "recomendado con…".
- Descripción completa como texto (saltos de línea respetados).
- Botones: **Registrar partida** (abre el diálogo actual) y **Quitar de mi ludoteca**, con confirmación.
- Si el juego todavía no tiene detalle cargado (el catálogo se completa de a poco), se muestra lo que haya sin
  huecos raros.

## 4. Criterios de aceptación

| # | Dado | Cuando | Entonces |
|---|---|---|---|
| 1 | un usuario sin ludoteca | entra a Ludoteca | ve el estado vacío con **Agregar juego**, sin errores |
| 2 | el buscador abierto | escribe "c" | no se busca; ve "Escribí al menos 2 letras" |
| 3 | el buscador abierto | escribe "catan" | en menos de 1 s ve "Catan · 1995" primero, con miniatura |
| 4 | un usuario sin ludoteca | agrega su primer juego | se crea su ludoteca y el juego aparece en ella |
| 5 | un juego ya agregado | lo busca de nuevo | ve "En tu ludoteca" en lugar de **Agregar** |
| 6 | un toque doble en **Agregar** | — | el juego se agrega una sola vez y no hay error |
| 7 | la ludoteca con juegos | toca una tarjeta | ve el detalle con imagen y datos |
| 8 | el detalle abierto | toca **Quitar de mi ludoteca** y confirma | vuelve a la ludoteca sin ese juego |
| 9 | el celular sin conexión | abre el buscador | ve "Necesitás conexión para buscar" |
| 10 | un juego sin imagen | aparece en la búsqueda o la ludoteca | se ve el ícono de respaldo |
| 11 | cualquier usuario | abre la app | no ve "Conectado a la base de datos" |
| 12 | la API caída | abre la app | ve un aviso de que no hay conexión con el servidor |
| 13 | Android con la app instalada | toca **atrás** con el buscador abierto | se cierra el buscador, no la app |

## 5. Cambios en la API (`bgt-api`)

Van primero: el front depende de ellos.

1. **Ludoteca vacía, sin error.** `GET /collections/primary/games` devuelve `200` con `games: []` cuando el usuario
   todavía no tiene ludoteca, en lugar de `404`.
2. **Agregar a la ludoteca principal en un solo pedido.** `POST /collections/primary/games` con
   `{ "boardgame_id": "<uuid>" }`:
   - si el usuario no tiene ludoteca, la crea (principal, nombre "Mi ludoteca") en la misma transacción;
   - si el juego ya estaba, contesta `200` sin duplicarlo (hoy da `500` por la restricción única);
   - si el juego no existe, `404`.
   Así el front no tiene que coordinar "crear ludoteca + agregar", y dos toques seguidos no duplican nada.
3. **Búsqueda útil** — *hecho en bgt-api#38 (0.0.36)*. `GET /boardgames?name=catan&limit=20`:
   - orden: nombre exacto, después los que empiezan con el texto, después los que lo contienen; dentro de cada grupo,
     los más votados. Para "catan" sale Catan primero (antes salían cartas promocionales alemanas);
   - índice trigram: de ~100 ms a ~1,5 ms por búsqueda sobre los 184 mil juegos;
   - mínimo 2 letras (si no, `400`) y comodines (`%`, `_`) escapados;
   - cada resultado trae `id`, `name`, `year_published`, `is_expansion`, `thumbnail_url`, jugadores, duración y
     complejidad; **no** trae `description` ni `image_url`, para que la lista pese poco en el celular.
4. **Detalle.** `GET /boardgames/{id}` suma `year_published`, `is_expansion`, `min_age`, `best_with`,
   `recommended_with`, `min_playtime` y `max_playtime` (de `boardgame_details`).
5. **Quitar de la principal.** Hoy existe `DELETE /collections/{id}/games/{game_id}`; alcanza, porque el front recibe el
   `id` de la ludoteca en el punto 1.

Cada punto lleva su test. Se sube `VERSION`, y la colección de Bruno se actualiza con los requests nuevos.

## 6. Cambios en el front (`bgt-pwa`)

Siguiendo la estructura actual (atomic design, servicios en `src/api`, composables, textos en `src/constants`, MSW).
Ojo con los nombres: en la app "agregar partida" ya usa `AddGame`. Lo nuevo es **agregar un juego a la ludoteca**, así
que los nombres van con `Boardgame`.

| Capa | Qué |
|---|---|
| Tipos | `src/types/domain/collectionsApi.ts`: `image_url`, `thumbnail_url`, `year_published`, `is_expansion`; tipo nuevo `BoardgameDetail` |
| Servicios | `boardgameApiService.ts` (nuevo): `searchBoardgames(name, signal)` y `getBoardgame(id)`. `collectionApiService.ts`: `addBoardgameToPrimary(id)` y `removeBoardgame(collectionId, boardgameId)` |
| Composables | `useBoardgameSearch` (pausa, mínimo 2 letras, cancelar la respuesta vieja, estados); `useBoardgameDetail`; `useCollectionsApi` deja de tratar la ludoteca vacía como error y expone el `id` de la ludoteca |
| Átomos | `BoardgameThumbnail.vue`: imagen con `loading="lazy"`, `decoding="async"`, `referrerpolicy="no-referrer"`, `alt` con el nombre, tamaño fijo (no mueve la página al cargar) e ícono de respaldo si falla o no hay URL |
| Moléculas | `BoardgameSearchResult.vue` (fila del resultado); `BoardgameCard.vue` suma la miniatura y se puede tocar |
| Organismos | `AddBoardgameSheet.vue` (hoja del buscador); `EmptyCollection.vue` (estado vacío con el botón) |
| Vistas | `BoardGamesView.vue` usa lo anterior; `BoardgameDetailView.vue` (nueva) |
| Router | `/ludoteca/:id` → `BoardgameDetailView` |
| Textos | `src/constants/ui_text/AddBoardgameSheet.ts`, `BoardgameDetail.ts`, `src/constants/ui_feedback/collection.ts`; se reemplaza `NO_DATA_BOARDGAMES_CTA` |
| Mocks | handlers de MSW para buscar, agregar, quitar y detalle, con datos de ejemplo (con y sin imagen) |

Detalles a cuidar:

- La descripción viene de BGG: se muestra como **texto** (`white-space: pre-line`), **nunca con `v-html`**.
- Solo se usan imágenes `https`; si llega otra cosa, se muestra el ícono de respaldo.
- `BoardGamesView.vue` usa `SubsectionTitle` y `BodyText` sin importarlos: el estado vacío actual no se dibuja bien.
  Se arregla con el componente `EmptyCollection`.

### Quitar "Conectado a la base de datos"

En `App.vue`, el chequeo de salud al abrir la app ya no muestra el aviso cuando sale bien. Si falla, sigue mostrando
el error ("Falló la conexión con el servidor"). Se borra `HEALTH_SUCCESS` de `apiErrorMessages.ts`, junto con su test.

## 7. PWA y Android

- **PWA encendida (etapa 5, 0.0.26)**: manifiesto y service worker salen de `vite.config.ts` (vite-plugin-pwa). Los íconos
  están en `public/icons`; `logo.svg` es el dado del favicon redibujado en vectores.
- **Versión nueva**: la app avisa "Hay una versión nueva" en la campana de arriba, con un botón (`useAppUpdate.ts`). No se recarga sola, para no
  perder una carga a medias.
- **Imágenes en caché**: `CacheFirst` para `https://cf.geekdo-images.com`, como mucho 300 imágenes y 30 días. BGG no manda
  CORS: son respuestas opacas y Chrome cuenta unos 6 o 7 MB de cuota por cada una, aunque pesen 5 KB. Si falta lugar, se borra
  esa caché. La política de contenido de `edge` tiene que permitir el dominio en `connect-src` **antes** de desplegar: si no,
  las tapas dejan de verse.
- **Sin conexión**: se ve la última ludoteca cargada, con su fecha (`savedCollection.ts`). Es lo único de la API que se guarda,
  va con su usuario y se borra al cerrar sesión. Con el token vencido y sin llegar al servidor, el router deja pasar. El
  buscador avisa que necesita conexión.
- **Para apagar la PWA** hay que publicar una versión con `selfDestroying: true`: con solo sacar el plugin, los celulares
  siguen con la versión que tienen guardada.
- **Botón atrás**: la hoja del buscador y el diálogo de confirmación se cierran con atrás (Vuetify lo hace cuando
  el componente está ligado al historial; verificar en el celular).
- **Teclado**: con el teclado abierto, la lista de resultados tiene que seguir visible (la hoja usa el alto visible de
  la pantalla, `dvh`, no `vh`).
- **Táctil**: botones y filas de 48 px como mínimo, sin acciones que dependan de pasar el mouse por encima.

### Probar desde el celular

Hace falta estar en la red del lab o con WireGuard, y tener instalada la CA del lab en Android (*Ajustes → Seguridad →
Cifrado y credenciales → Instalar un certificado → Certificado de CA*, con `docs/bgt-local-ca.crt`). Después: entrar a
`https://bgt.lonqui.local` en Chrome y, con la PWA encendida, *Agregar a la pantalla principal*. Para ver la consola:
`chrome://inspect` en la computadora, con el celular conectado por USB y la depuración USB activada.

## 8. Pruebas

- **Unitarias (Vitest)**: `useBoardgameSearch` (pausa, mínimo de letras, descarte de respuestas viejas, errores),
  servicios nuevos, `BoardgameThumbnail` (con imagen, sin imagen, imagen que falla), `AddBoardgameSheet` (estados y
  "En tu ludoteca"), `BoardGamesView` (vacía, con juegos y error real), y `App.vue` (sin aviso cuando la API está bien).
- **API**: tests de cada endpoint en `bgt-api` (ludoteca vacía, crear y agregar, agregar dos veces, orden de la
  búsqueda).
- **Manual en Android**: la tabla de la sección 4, con la app instalada y también desde el navegador.

## 9. Etapas

Cada etapa es un PR que se puede probar solo:

| # | Repo | Qué | Depende de |
|---|---|---|---|
| 1 | bgt-pwa | Quitar el aviso "Conectado a la base de datos" | — |
| 2a | bgt-api | Búsqueda (punto 3 de la sección 5) — bgt-api#38 | — |
| 2b | bgt-api | Puntos 1, 2 y 4 de la sección 5, con tests y Bruno | — |
| 3 | bgt-pwa | Ludoteca vacía + buscador + agregar (con miniaturas) | 2a, 2b |
| 4 | bgt-pwa | Detalle del juego y quitar de la ludoteca | 2b |
| 5 | bgt-pwa + local-dev-stack | PWA encendida: manifiesto, íconos, service worker, caché de imágenes y `connect-src` en edge | — (mejor antes de 3) |

## 10. Decisiones abiertas

1. **Expansiones en la búsqueda**: ¿se muestran mezcladas, con la marca "Expansión" (propuesta), o se esconden con
   un filtro?
2. **Nombre de la ludoteca creada sola**: "Mi ludoteca" (propuesta) o "Ludoteca de <nombre>".
3. **Juegos sin detalle todavía**: en dev el catálogo termina de cargarse alrededor del 2026-12-19. ¿Hace falta
   mostrar algo como "Detalle en camino", o alcanza con mostrar lo que haya?
