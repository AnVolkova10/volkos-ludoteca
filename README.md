# Volko's Ludoteca

Una app personal con la colección de juegos de mesa de Ángela: toda la ludoteca con sus datos, rápida y pensada para el celular. Reemplaza a su base de Notion «My Boardgames».

## Estado

Al 18/12/2026 está publicada en <https://volkos-ludoteca.vercel.app>. La planilla de Google tiene los 114 juegos y es la colección misma: Notion ya no se usa. Cualquiera con el link la ve; Ángela, con su clave, la edita desde la app. El plan y lo que sigue están en [TODO.md](TODO.md). Las pautas para un agente que trabaje acá, y para cargar un juego nuevo, están en [AGENTS.md](AGENTS.md).

## Desarrollo local

```sh
npm install
npm run sheets -- backup   # una copia de la planilla, para probar sobre ella
npm run dev:local          # el backend de prueba y la app; muestra la dirección para abrirla desde el teléfono
```

- **`npm run import`** lee la exportación de Notion, que vive fuera del repo (`../Notion/export-boardgames`, o la carpeta de `NOTION_EXPORT_DIR`, o `-- --from <carpeta>`), y no la modifica. Aplica encima lo que cambió en Notion después (`scripts/import/notion-updates.json`) y las correcciones de Ángela (`scripts/import/corrections.json`), y se frena si falla un control. Con `-- --check` no escribe nada.
- **La colección no entra a git:** `.data/` está ignorada. Lo que el repo sí guarda de la colección son las correcciones y lo que cambió en Notion (`scripts/import/corrections.json` y `notion-updates.json`, con nombres de juegos y algunos valores, entre ellos algún puntaje) y, en `docs/`, las respuestas de Ángela y la conversación del torneo.
- **`npm run dev:local`** levanta `npm run backend:local` (el backend real, en memoria, sobre la última copia de la planilla, en `127.0.0.1:8787`) y la app, en el puerto 5183. Siempre usa el backend local, diga lo que diga `.env`. La clave para editar ahí es «local», y lo que se guarda no toca la planilla. Sin ninguna copia usa la colección importada (`npm run import`).
- **`npm run dev`** solo levanta la app, contra el backend de `VITE_APPS_SCRIPT_URL` (`.env`, ignorado por git; el modelo está en `.env.example`): el web app de verdad. Sin `VITE_APPS_SCRIPT_URL`, la app pide `/exec` en su propia dirección y Vite lo pasa al backend local, así un teléfono en la misma red solo necesita la dirección de la app.
- **Una dirección puede decir cómo abrir:** `?view=text` para la lista, y `?lang=es` o `?lang=en`.

```sh
npm test        # el importador, el backend, los guardados, la planilla, los filtros y la edición
npm run lint
npm run build
npm run brand   # redibuja el ícono y la imagen para compartir
```

## Backend y planilla

```sh
npm run sheets -- check                    # la planilla, leída con el código del backend
npm run sheets -- backup                   # copia todas las pestañas a .sheets-backups/
npm run sheets -- add-game <archivo.json>  # muestra cómo quedaría un juego nuevo; con --yes lo agrega
npm run sheets -- add-fields <archivo.json> # lo mismo para campos nuevos, con sus valores
npm run backend:release -- check           # le pide la colección al web app en vivo y la compara con la planilla
```

Cómo se publica el backend, qué acciones tiene y qué hacer si no contesta: [apps-script/README.md](apps-script/README.md).

## Cómo está armada hoy

- `src/app/` — armazón, rutas en la dirección (`#/game/<id>`, `?panel=filters`) y los juegos en pantalla.
- `src/domain/` — búsqueda, filtros, orden, cómo se lee cada valor, y la biblioteca 3D como números (`space.ts`), sin interfaz. Los tests de Node los importan directo.
- `src/screens/` — la colección en sus dos vistas (el estante y la lista), la ficha, el panel «¿Qué jugamos?», el formulario para editar un juego y el panel de la clave.
- `src/store/` — la colección, con su copia en el dispositivo y la cola de guardados; la clave; y lo que cada dispositivo recuerda (idioma, vista).
- `src/i18n/` — inglés y castellano.
- `scripts/import/` — el importador, su esquema de campos y las correcciones.
- `scripts/lib/tabs.mjs` — la colección como la guarda la planilla. Es el que escribe; el que lee es el backend.
- `apps-script/` — el backend, un archivo por responsabilidad. `tests/backend/harness.mjs` lo corre en Node.
- `scripts/sheets.mjs` y `scripts/release-backend.mjs` — la planilla por acceso directo (con `scripts/lib/new-game.mjs`, que agrega un juego), y la publicación del backend.

La fuente es Bricolage Grotesque (licencia OFL), servida desde el propio sitio.

## Qué hace y qué va a hacer

- **La colección:** los 114 juegos con todos sus datos, en tres vistas: la biblioteca en 3D, el estante en 2D con la caja de cada uno, y la lista.
- **«¿Qué jugamos?»:** búsqueda por nombre y filtros que se combinan (cuántos somos, cuánto tiempo hay, tipo, complejidad, modo, Light e Intenso).
- **La ficha:** todos los datos de un juego, con el manual y la companion app a un toque.
- **Editar:** cualquier dato, desde la app. Edita solo Ángela, con su clave; los demás miran.

Lo que falta:

- **La biblioteca 3D,** que hoy solo se mira: agarrar cada caja y acomodarla donde ella quiera.
- **El anotador:** una planilla de puntos por partida, guardada en el historial del juego.
- **El torneo:** cinco juegos, cinco disciplinas y una tabla general.

La app abre al instante con la colección guardada en el dispositivo y se actualiza por detrás.

## Con qué está armada

React, TypeScript y Vite, con Zustand y CSS Modules. Google Sheets y Apps Script como backend. Vercel para publicar. Es el mismo stack de volkos-food y armaduki.

## Documentación

- [Plan vivo: TODO](TODO.md)
- [Pautas para agentes, y cómo cargar un juego nuevo](AGENTS.md)
- [Contexto del proyecto](docs/PROJECT_CONTEXT.md)
- [Modelo de datos](docs/MODELO_DE_DATOS.md)
- [Importación desde Notion y correcciones](docs/IMPORTACION.md)
- [Dirección de diseño](docs/DESIGN_DIRECTION.md)
- [El torneo](docs/TORNEO.md), [las notas de Ángela del 17/12](docs/TORNEO_NOTAS_2026-12-17.md), [el Torneo II](docs/TORNEO_II.md) y [la conversación de donde salió](docs/TORNEO_CONVERSACION.md)
- [Títulos, descripciones y vista previa](docs/TITULOS.md)
- [Historial de tandas](docs/HISTORIAL.md)
- [Respuestas de Ángela del 14/12/2026](docs/RESPUESTAS_2026-12-14.md)
