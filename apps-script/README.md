# Apps Script

El backend de Volkoteca: un web app de Google Apps Script que lee la planilla y guarda en ella. Los `.gs` de esta carpeta y `appsscript.json` se suben y se publican con [clasp](https://github.com/google/clasp); no se copia nada a mano en el editor.

Leer no pide nada. Guardar pide la clave.

## Archivos

Un archivo por responsabilidad. Apps Script los carga en un solo ámbito global.

- `Config.gs`: nombres de pestañas, columnas y separador de listas. Solo literales.
- `Router.gs`: `doGet` y `doPost`, qué acción corre, la clave, la traba, y `authorize`, la función que se corre una vez desde el editor.
- `Responses.gs`: la respuesta de siempre, `{ ok, data, errors, meta }`.
- `Sheet.gs`: abrir la planilla y leer una pestaña por sus encabezados.
- `Values.gs`: cómo se lee una celda: vacío, número, casilla, texto o lista.
- `Model.gs`: `getBootstrap`, la colección entera en un pedido.
- `Write.gs`: guardar. Qué valor entra en cada tipo de campo, y la escritura de las celdas.
- `Tournament.gs`: el torneo: personas, ediciones y partidas, cada una en su pestaña (`People`, `Events`, `Plays`). `getTournament` lo lee sin clave; `savePerson`, `saveEvent` y `savePlay` guardan con la clave. No toca las pestañas de la colección, y sin esas tres pestañas la colección se lee igual.
- `Bleff.gs`: las salas de la mini app de BLEFF (`bleffCreate`, `bleffJoin`, `bleffState`, `bleffAct`, todas por POST). Viven en las propiedades del script, con copia en la caché, y nunca abren la planilla. Crear una sala pide la clave; lo demás, el código de la sala y la ficha del jugador. El detalle, en [docs/BLEFF.md](../docs/BLEFF.md). Se prueba contra un web app con `npm run bleff:table -- test`.
- `Table.gs`: la mesa del anotador de MUNCHKIN (`tableJoin`, `tableState`, `tableSet`, `tableAct`, todas por POST). Una sola mesa, sin código y sin clave: una propiedad del script (`TABLE_MUNCHKIN`), con copia en la caché; nunca abre la planilla ni toca lo de BLEFF. El detalle, en [docs/MUNCHKIN.md](../docs/MUNCHKIN.md).

## Acciones

| Acción | Método | Qué hace |
|---|---|---|
| `getBootstrap` | GET | Devuelve `{ fields, options, games, related, layout }`. Es lo único que lee la app. `layout` es `null` mientras nadie haya acomodado la biblioteca 3D. |
| `getTournament` | GET | Devuelve `{ ready, people, events, plays }`: el torneo entero, en un pedido aparte de la colección. No pide clave. `ready` dice si la planilla tiene las tres pestañas; sin ellas, las listas vienen vacías. Nunca devuelve el `token` de una fila. Desde la versión 15 devuelve el segundo color de cada persona (`color2`) y el detalle de cada partida (`sheet`). |
| `checkKey` | POST | Dice si la clave es la correcta. La app lo usa cuando se escribe la clave en un dispositivo. |
| `updateGame` | POST | Cambia datos de un juego: `{ id, changes }`. En `changes` va el id de cada campo, o `name`, `emoji`, `active`, `relatedChecked`. Devuelve `{ game, changed }`. |
| `saveLayout` | POST | Guarda dónde está cada caja de la biblioteca 3D, entero: `{ inner, shelves, spots: { idDelJuego: [x, y, parada] } }`, en milímetros. Vacía la pestaña `Layout` y la vuelve a llenar. Devuelve `{ layout }`. |
| `updateRelated` | POST | Cambia datos de un relacionado: `{ id, changes }`, con `category`, `name`, `year`, `status`, `note`, `link` u `order`. Devuelve `{ related, changed }`. |

| `savePerson` | POST | Una persona: `{ id?, name, color, color2?, active?, token? }`. Sin `id` es nueva y recibe el siguiente (`P1`, `P2`…). `color2` es su segundo color: `''` es ninguno, y si no viene queda como estaba. Devuelve `{ person }`. |
| `saveEvent` | POST | Una edición: `{ id?, number?, name, date, seats: [{ person, color }], games: [{ gameId, discipline }], closed?, active?, token? }`. Su id es `T` y el número del torneo (`T1`, `T2`…): una nueva toma el `number` que pide, si nadie lo tiene (`id_taken` si alguien lo tuvo, también una edición borrada), o el siguiente. No cambia más. Una fila guardada como `E1` se lee y se encuentra como `T1`. Devuelve `{ event }`. |
| `savePlay` | POST | Una partida: `{ id?, gameId, date, eventId, results: [{ person, score, place, points }], note?, source?, sheet?, active?, token? }`. `eventId` vacío es una partida suelta, y entonces `points` va `null`. `sheet` es el detalle de la partida, un texto que arma la app (una línea por ronda o por cosa que cuenta el juego); el backend lo guarda como viene, hasta 20.000 letras, y si no viene queda como estaba. Devuelve `{ play }`. |

Un POST lleva en el cuerpo, como texto, `{ action, payload, key }`. Cualquier otra acción responde `unsupported_action`. Un guardado nunca se acepta como GET: la clave viajaría en la dirección.

Cómo guarda:

- **Todo o nada.** Si un valor no entra, no se escribe ninguna celda y la respuesta dice cada problema.
- **Solo lo que cambió.** Se escriben las celdas cuyo valor es distinto; si no cambia ninguna, tampoco `updatedAt`.
- **`null` vacía la celda:** «sin cargar», nunca 0. Una lista va en una celda, separada por ` | `.
- **El texto se escribe en una celda de texto plano,** para que Sheets no convierta `8+` o `12/3`.
- **Las opciones tienen que existir.** Una opción nueva no se crea desde la app.
- **No se pueden cambiar** el `id`, `addedAt` ni `updatedAt` de un juego, ni el `id` o el juego de un relacionado.
- **Un guardado a la vez:** el segundo espera hasta 20 segundos y, si no, responde `busy`.
- **El torneo guarda la fila entera,** no celda por celda: el pedido dice todo lo que lleva la fila, y es todo o nada. Una fila nunca se borra: una persona que ya no viene, una edición o una partida cargada por error quedan con `active` apagado y conservan su id, que no se reusa.
- **Una fila nueva del torneo lleva un `token`,** un número que inventa la app para ese guardado. Si el mismo guardado llega dos veces (la app reintenta cuando no tuvo respuesta), se agrega una sola fila y la segunda vez se contesta la misma: una partida agregada dos veces contaría sus puntos dos veces.
- No hay ninguna acción que cree pestañas, columnas, juegos u opciones: eso lo hace `npm run sheets`, con la cuenta de servicio.

Errores que puede dar un guardado:

| Código | Qué pasó |
|---|---|
| `writes_closed` | El script no tiene la propiedad `WRITE_KEY`. Sin clave no se guarda nada: nunca quiere decir «abierto». |
| `unauthorized` | La clave no es la correcta. |
| `invalid_json`, `missing_action`, `invalid_payload` | El pedido está mal armado. |
| `game_not_found`, `related_not_found` | No existe ese id. |
| `unknown_field` | Ese campo no existe, o no se puede cambiar. |
| `invalid_value` | El valor no entra en el campo: fuera del mínimo o del máximo, una opción que no existe, un link que no empieza con http. |
| `person_not_found`, `event_not_found`, `play_not_found` | En el torneo: no existe esa persona, esa edición o esa partida. |
| `name_taken` | Ya hay una persona con ese nombre. |
| `not_in_event` | Alguien de la partida no participa de la edición que la partida nombra. |
| `missing_tab`, `missing_column` | A la planilla le falta una pestaña del torneo, o una de sus columnas. |
| `busy` | Hay otro guardado en curso. |

Errores que puede dar la lectura:

| Código | Qué pasó |
|---|---|
| `missing_spreadsheet_id` | Falta la propiedad `SPREADSHEET_ID` del script. |
| `spreadsheet_unreadable` | La propiedad está, pero la planilla no se pudo abrir: el id está mal o el script no fue autorizado. |
| `missing_tab` | Falta una de las cuatro pestañas. No se devuelve media colección. |
| `duplicate_id`, `game_without_id`, `invalid_number`, `broken_reference` | Avisos sobre una fila. El resto se devuelve igual. |

## Configuración (una vez)

- **Login:** `npx @google/clasp login`, con la cuenta dueña del proyecto. Las credenciales quedan en `~/.clasprc.json`, fuera del repo.
- **Proyecto:** `apps-script/.clasp.json`, ignorado por git, guarda el id del script: `{ "scriptId": "<id>", "rootDir": ".", "scriptExtensions": [".gs"] }`.
- **Clave:** en las mismas propiedades del script, con el nombre `WRITE_KEY`. La elige Ángela. Es la que se escribe en la app para editar. La misma va en `.env.release`, ignorado por git, como `BACKEND_WRITE_KEY`, para que las verificaciones de la publicación puedan guardar. No va en el código, ni en una variable `VITE_`, ni en el chat.
- **Planilla:** su id no está en el código. Vive en Apps Script → Configuración del proyecto → Propiedades del script, con el nombre `SPREADSHEET_ID`. Sirve el id solo o el link entero de la planilla.
- **Autorización:** el script corre como quien lo publica y abre la planilla con esa cuenta, así que Google pide permiso una vez. En el editor de Apps Script: elegir la función `authorize`, tocar «Ejecutar» y aceptar. El registro de ejecución dice el nombre de la planilla si todo está bien.
- **Windows:** clasp se corre desde una ruta con la unidad en mayúscula (`C:/…`); `npm run backend:release` ya lo hace. `.gitattributes` deja esta carpeta en LF: con fin de línea de Windows, clasp saltea la subida sin avisar.

## Publicar

Con `npm run backend:release`, desde la raíz del repo. No imprime ids ni direcciones.

1. `npm test`: los tests corren este mismo código en Node, contra una planilla en memoria (`tests/backend/harness.mjs`). Prueban la lógica del script, no el runtime de Google.
2. `npm run sheets -- backup`: una copia de la planilla.
3. `npm run backend:release -- push`: reemplaza los archivos del proyecto remoto. La app todavía no cambia.
4. `npm run backend:release -- version "qué cambia"`: crea una versión inmutable y dice su número.
5. `npm run backend:release -- test-deploy <n>`: pone esa versión en una implementación temporal, con otra dirección, y le corre las verificaciones (`checks test`).
6. `npm run backend:release -- promote <n> "qué cambia"`: el web app en vivo pasa a esa versión. Su dirección `/exec` no cambia, así que ni `.env` ni Vercel se tocan.
7. `npm run backend:release -- check`: le pide la colección al web app en vivo, la compara con la planilla leída directamente y dice cuánto tardó.
8. `npm run backend:release -- undeploy-test`: saca la implementación temporal.

Volver atrás: `promote <versión anterior> "volver a …"`.

Qué verifica `checks [test|live]`:

- Leer no pide clave. Un guardado mandado como GET, sin clave o con otra clave se rechaza, y también una acción que no existe.
- Con `BACKEND_WRITE_KEY` en `.env.release`, además guarda de verdad. Agrega a la planilla una fila descartable (el juego 999999, archivado), y sobre esa fila y ninguna otra: guarda textos que Sheets suele convertir (`12/3`, `0042`, `8+`), números, una casilla y una lista; lee las celdas sin pasar por el backend para ver que quedaron con su tipo; vacía valores con `null`; manda guardados que tienen que rechazarse y comprueba que no escribieron nada. Al final borra la fila y compara la planilla con la de antes.
- Con `--layout`, y solo con eso, además guarda un acomodo de prueba, lo relee, comprueba que lo que no entra se rechaza, y deja la pestaña `Layout` exactamente como estaba. **Solo cuando nadie está moviendo cajas en la biblioteca 3D:** la pestaña es la de verdad, y un acomodo guardado mientras tanto se pisa. El 19/12, publicando la versión 8, tres de estos controles fallaron mientras la pestaña estaba cambiando (el detalle, en «Cosas por cerrar» del TODO).
- **El torneo** (`scripts/lib/tournament-checks.mjs`): que se lee sin clave y no se guarda sin ella; y con la clave, agrega dos personas (una con segundo color), dos ediciones (una con el número que pide) y una partida inventadas, con su detalle, corrige un nombre, manda la misma partida dos veces y comprueba que quedó una sola, lee las celdas directo de la planilla (el día y la nota siguen siendo texto), corrige la partida, la anula, y prueba cuatro rechazos. Al final saca sus filas, una por una, buscándolas por su `token` (empiezan con `zzcheck`), y comprueba que lo que había antes sigue igual. **Nunca vacía una pestaña para volver a llenarla:** Ángela puede estar cargando una partida en ese momento, y sus filas no se tocan.
- Sin esa clave lo dice, y no prueba el guardado.

`deploy <n> "…"` se usó una sola vez, el 18/12/2026, para crear el web app: escribe su dirección en `.env` y se niega a correr si ya hay una. Nunca `clasp deploy` a mano: crea otra dirección.

## Si el web app no contesta

`check` espera JSON. Si Google devuelve una página suya («Acceso denegado», HTTP 403), el pedido no llegó al script:

1. **Falta la autorización de la cuenta dueña.** El script corre como la cuenta que lo publicó, que es la que usa clasp. Tiene que ser esa cuenta, y no otra, la que corra `authorize` en el editor. Con varias cuentas de Google abiertas en el navegador el editor suele tomar otra: mirar la foto de arriba a la derecha, o usar una ventana de incógnito con esa sola cuenta. Otra forma, con esa cuenta: abrir la dirección `/exec` (la de `.env`) en el navegador; Google muestra «Authorization needed» y el botón «Review Permissions».
2. **El acceso no quedó abierto.** En el editor: Implementar → Gestionar implementaciones → la implementación de la app → editar → «Quién tiene acceso: Cualquier usuario» → Implementar. La dirección no cambia.

En la pantalla de permisos de Google cada permiso tiene su casilla, y pueden venir sin tildar. Hay que tildar el de las hojas de cálculo (o «Seleccionar todo») antes de continuar: sin esa casilla la autorización termina, pero sin el permiso, y `authorize` falla.

Cómo distinguirlas: a un visitante sin login Google le contesta el mismo «Acceso denegado» en los dos casos. Pedida con la cuenta dueña, la dirección contesta «Authorization needed» cuando falta la autorización. El 18/12 era eso: la implementación ya figuraba con acceso para cualquier usuario y a la cuenta dueña le faltaba el permiso de hojas de cálculo.

## Acceso

`appsscript.json` fija que el script corre como quien lo publica (`USER_DEPLOYING`) y acepta pedidos sin login (`ANYONE_ANONYMOUS`). La dirección `/exec` viaja dentro del sitio publicado, así que **cualquiera que tenga el link del sitio puede leer la colección entera**, puntajes incluidos. Así lo decidió Ángela el 18/12: ver sin clave, editar con clave.

Para guardar hace falta la clave (`WRITE_KEY`). En la app se escribe una vez por dispositivo, desde el lápiz de una ficha, y queda guardada en ese dispositivo; viaja en el cuerpo de cada guardado. Si el backend la rechaza en medio de un guardado, la app la saca del dispositivo y vuelve a solo lectura. Cambiar la propiedad `WRITE_KEY` deja sin editar a todos los dispositivos hasta que se escriba la nueva.

## La planilla

Cuatro pestañas, con las columnas leídas por nombre: el orden no importa y una columna de más se ignora. El detalle está en [docs/MODELO_DE_DATOS.md](../docs/MODELO_DE_DATOS.md).

```txt
Fields    id, label, labelEs, type, group, order, optionSet, min, max, step, help, active
Options   set, label, labelEs, color, order, none, active
Games     id, name, emoji, addedAt, updatedAt, active, relatedChecked + una columna por campo
Related   id, gameId, category, name, year, status, note, link, order
Layout    kind, gameId, x, y, upright          (opcional)
```

`Layout` guarda dónde está cada caja de la biblioteca 3D. Una fila `room` dice el mueble (`x`: el ancho interior en milímetros; `y`: cuántos estantes) y una fila `box` por juego dice su esquina de abajo a la izquierda y si está parada. Sin la pestaña, o vacía, no hay acomodo y la app arma uno.

- Una celda vacía es «sin cargar», nunca 0.
- Varias opciones en una celda van separadas por ` | `.
- Las columnas de texto tienen formato de texto plano, para que Sheets no convierta `8+`, `-` o un nombre que sea un número.

Desde el 18/12/2026 la planilla es la colección misma: la app la edita y Notion ya no se usa. Cargar la exportación de Notion encima borraría lo editado, así que `load` se niega si la planilla tiene filas.

## Acceso directo a la planilla

`npm run sheets` la lee y la escribe sin pasar por Apps Script, con una cuenta de servicio de Google que tiene acceso a esa planilla. La configuración va en `.env.sheets`, ignorado por git: `SHEETS_SPREADSHEET_ID` y `SHEETS_KEY_FILE`, la ruta a la llave, guardada fuera del repo.

- `check`: lee la planilla con el código del backend y dice qué tiene y qué no pudo leer. Solo lee. Con `--seed` además la compara con `.data/seed.json`, la colección importada de Notion.
- `backup`: copia todas las pestañas a `.sheets-backups/`, ignorada por git. Solo lee. El backend local (`npm run dev:local`) arranca con la última copia.
- `add-game <archivo.json>`: muestra cómo quedaría el juego que describe el archivo. Con `--yes` hace una copia, agrega el juego, sus relacionados y las opciones nuevas que traiga, y lo relee. Solo agrega filas. Las reglas están en [AGENTS.md](../AGENTS.md).
- `add-layout-tab`: crea la pestaña `Layout`, vacía, con su encabezado. Se corrió una vez, el 19/12.
- `add-fields <archivo.json>`: lo mismo para campos nuevos: una fila en `Fields` y una columna al final de `Games` por campo, con los valores que traiga el archivo. No hace falta publicar el backend: lee los campos de la planilla.
- `load`: de cuando la planilla era una copia de Notion. Escribe las cuatro pestañas desde la colección importada. Con filas en la planilla se niega, salvo con `--replace --discard-edits`, que hace una copia y pisa todo.

## Medidas

Tomadas el 18/12/2026:

- La colección pesa unos 190 KB como respuesta del backend.
- Con el backend local, la lectura completa tarda menos de 10 ms.
- El web app en vivo contesta la colección entera en unos 3 segundos: cinco pedidos seguidos desde esta computadora dieron entre 2,6 y 3,7 s (194 KB).
- Un guardado desde un navegador de verdad a la web app en vivo tarda entre 2 y 3,5 segundos (once guardados seguidos, el 18/12). Uno, el primero después de cargar la clave, tardó más de 30 y la app lo dio por fallido sin que se escribiera nada; no se repitió.
- Una lectura y un guardado al mismo tiempo no se frenan entre sí: cada uno tarda lo suyo.
- En un teléfono simulado (Pixel 7), con la app compilada y el backend real: la primera vez, sin copia guardada, los juegos aparecen a los 3,7 s. Desde la segunda aparecen a los 0,2 s, de la copia del dispositivo, y el backend se consulta por detrás, un pedido por apertura.
