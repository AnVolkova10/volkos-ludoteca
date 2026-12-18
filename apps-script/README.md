# Apps Script

El backend de Volko's Ludoteca: un web app de Google Apps Script que lee la planilla. Los `.gs` de esta carpeta y `appsscript.json` se suben y se publican con [clasp](https://github.com/google/clasp); no se copia nada a mano en el editor.

Hoy solo lee. Guardar llega en el Sprint 2, con la clave de administración.

## Archivos

Un archivo por responsabilidad. Apps Script los carga en un solo ámbito global.

- `Config.gs`: nombres de pestañas, columnas y separador de listas. Solo literales.
- `Router.gs`: `doGet` y `doPost`, qué acción corre, y `authorize`, la función que se corre una vez desde el editor.
- `Responses.gs`: la respuesta de siempre, `{ ok, data, errors, meta }`.
- `Sheet.gs`: abrir la planilla y leer una pestaña por sus encabezados.
- `Values.gs`: cómo se lee una celda: vacío, número, casilla, texto o lista.
- `Model.gs`: `getBootstrap`, la colección entera en un pedido.

## Acciones

| Acción | Método | Qué hace |
|---|---|---|
| `getBootstrap` | GET | Devuelve `{ fields, options, games, related }`. Es lo único que lee la app. |

Cualquier otra acción, y todo POST, responde `unsupported_action`. No hay ninguna acción que escriba: las pestañas y las columnas las crea `npm run sheets -- load`, con la cuenta de servicio.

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
- **Planilla:** su id no está en el código. Vive en Apps Script → Configuración del proyecto → Propiedades del script, con el nombre `SPREADSHEET_ID`. Sirve el id solo o el link entero de la planilla.
- **Autorización:** el script corre como quien lo publica y abre la planilla con esa cuenta, así que Google pide permiso una vez. En el editor de Apps Script: elegir la función `authorize`, tocar «Ejecutar» y aceptar. El registro de ejecución dice el nombre de la planilla si todo está bien.
- **Windows:** clasp se corre desde una ruta con la unidad en mayúscula (`C:/…`); `npm run backend:release` ya lo hace. `.gitattributes` deja esta carpeta en LF: con fin de línea de Windows, clasp saltea la subida sin avisar.

## Publicar

Con `npm run backend:release`, desde la raíz del repo. No imprime ids ni direcciones.

1. `npm test`: los tests corren este mismo código en Node, contra una planilla en memoria (`tests/backend/harness.mjs`). Prueban la lógica del script, no el runtime de Google.
2. `npm run backend:release -- push`: reemplaza los archivos del proyecto remoto. La app todavía no cambia.
3. `npm run backend:release -- version "qué cambia"`: crea una versión inmutable y dice su número.
4. `npm run backend:release -- promote <n> "qué cambia"`: el web app pasa a esa versión. Su dirección `/exec` no cambia, así que ni `.env` ni Vercel se tocan.
5. `npm run backend:release -- check`: le pide la colección al web app en vivo, la compara con `.data/seed.json` y dice cuánto tardó.

Volver atrás: `promote <versión anterior> "volver a …"`.

`deploy <n> "…"` se usó una sola vez, el 18/12/2026, para crear el web app: escribe su dirección en `.env` y se niega a correr si ya hay una. Nunca `clasp deploy` a mano: crea otra dirección.

Es más simple que el de volkos-food: no prueba la versión en una implementación temporal antes de pasarla. Mientras el backend solo lea, una versión mala no puede dañar la planilla y volver atrás es un comando. Cuando empiece a guardar (Sprint 2), ese paso hay que sumarlo.

## Si el web app no contesta

`check` espera JSON. Si Google devuelve una página suya («Acceso denegado», HTTP 403), el pedido no llegó al script:

1. **Falta la autorización de la cuenta dueña.** El script corre como la cuenta que lo publicó, que es la que usa clasp. Tiene que ser esa cuenta, y no otra, la que corra `authorize` en el editor. Con varias cuentas de Google abiertas en el navegador el editor suele tomar otra: mirar la foto de arriba a la derecha, o usar una ventana de incógnito con esa sola cuenta. Otra forma, con esa cuenta: abrir la dirección `/exec` (la de `.env`) en el navegador; Google muestra «Authorization needed» y el botón «Review Permissions».
2. **El acceso no quedó abierto.** En el editor: Implementar → Gestionar implementaciones → la implementación de la app → editar → «Quién tiene acceso: Cualquier usuario» → Implementar. La dirección no cambia.

En la pantalla de permisos de Google cada permiso tiene su casilla, y pueden venir sin tildar. Hay que tildar el de las hojas de cálculo (o «Seleccionar todo») antes de continuar: sin esa casilla la autorización termina, pero sin el permiso, y `authorize` falla.

Cómo distinguirlas: a un visitante sin login Google le contesta el mismo «Acceso denegado» en los dos casos. Pedida con la cuenta dueña, la dirección contesta «Authorization needed» cuando falta la autorización. El 18/12 era eso: la implementación ya figuraba con acceso para cualquier usuario y a la cuenta dueña le faltaba el permiso de hojas de cálculo.

## Acceso

`appsscript.json` fija que el script corre como quien lo publica (`USER_DEPLOYING`) y acepta pedidos sin login (`ANYONE_ANONYMOUS`). La dirección `/exec` viaja dentro del sitio publicado, así que **cualquiera que tenga el link del sitio puede leer la colección entera**, puntajes incluidos. Es el default que eligió Ángela («ver sin clave, editar con clave»), todavía sin confirmar: ver «Cosas por cerrar» en el [TODO](../TODO.md). Nadie puede escribir, porque no hay ninguna acción que escriba.

## La planilla

Cuatro pestañas, con las columnas leídas por nombre: el orden no importa y una columna de más se ignora. El detalle está en [docs/MODELO_DE_DATOS.md](../docs/MODELO_DE_DATOS.md).

```txt
Fields    id, label, labelEs, type, group, order, optionSet, min, max, step, help, active
Options   set, label, labelEs, color, order, none, active
Games     id, name, emoji, addedAt, updatedAt, active, relatedChecked + una columna por campo
Related   id, gameId, category, name, year, status, note, link, order
```

- Una celda vacía es «sin cargar», nunca 0.
- Varias opciones en una celda van separadas por ` | `.
- Las columnas de texto tienen formato de texto plano, para que Sheets no convierta `8+`, `-` o un nombre que sea un número.

Mientras Notion siga siendo donde se edita la colección, la planilla es una copia: `npm run sheets -- load --yes --replace` la reescribe entera, y lo que se haya escrito a mano en ella se pierde (queda en el backup de `.sheets-backups/`).

## Acceso directo a la planilla

`npm run sheets` la lee y la escribe sin pasar por Apps Script, con una cuenta de servicio de Google que tiene acceso a esa planilla. La configuración va en `.env.sheets`, ignorado por git: `SHEETS_SPREADSHEET_ID` y `SHEETS_KEY_FILE`, la ruta a la llave, guardada fuera del repo.

- `check`: lee la planilla con el código del backend y la compara con `.data/seed.json`. Solo lee.
- `backup`: copia todas las pestañas a `.sheets-backups/`, ignorada por git. Solo lee.
- `load`: muestra qué escribiría. Con `--yes` escribe las cuatro pestañas y las vuelve a leer para comparar. Si alguna ya tiene filas se niega, salvo con `--replace`, que primero hace un backup.

## Medidas

Tomadas el 18/12/2026:

- La colección pesa unos 190 KB como respuesta del backend.
- Con el backend local, la lectura completa tarda menos de 10 ms.
- El web app en vivo contesta la colección entera en unos 3 segundos: cinco pedidos seguidos desde esta computadora dieron entre 2,6 y 3,7 s (194 KB).
- En un teléfono simulado (Pixel 7), con la app compilada y el backend real: la primera vez, sin copia guardada, los juegos aparecen a los 3,7 s. Desde la segunda aparecen a los 0,2 s, de la copia del dispositivo, y el backend se consulta por detrás, un pedido por apertura.
