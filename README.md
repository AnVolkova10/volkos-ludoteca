# Volko's Ludoteca

Una app personal con la colección de juegos de mesa de Ángela: toda la ludoteca con sus datos, rápida y pensada para el celular. Reemplaza a su base de Notion «My Boardgames».

## Estado

Al 18/12/2026 está cerrado el Sprint 0: el importador, un backend de prueba en memoria y la app con los 114 juegos reales, todo en esta computadora. Ángela eligió la dirección de diseño: el estante, con colores claros. Todavía no hay planilla ni sitio publicado, y no se edita nada. El plan y lo que sigue están en [TODO.md](TODO.md).

## Desarrollo local

```sh
npm install
npm run import      # una vez: arma .data/seed.json desde la exportación de Notion
npm run dev:local   # el backend de prueba y la app; muestra la dirección para abrirla desde el teléfono
```

- **`npm run import`** lee la exportación de Notion, que vive fuera del repo (`../Notion/export-boardgames`, o la carpeta de `NOTION_EXPORT_DIR`, o `-- --from <carpeta>`), y no la modifica. Aplica encima lo que cambió en Notion después (`scripts/import/notion-updates.json`) y las correcciones de Ángela (`scripts/import/corrections.json`), y se frena si falla un control. Con `-- --check` no escribe nada.
- **La colección no entra a git:** `.data/` está ignorada. Lo que el repo sí guarda de la colección son las correcciones y lo que cambió en Notion (`scripts/import/corrections.json` y `notion-updates.json`, con nombres de juegos y algunos valores, entre ellos algún puntaje) y, en `docs/`, las respuestas de Ángela y la conversación del torneo.
- **`npm run dev:local`** levanta `npm run backend:local` (la colección en memoria, en `127.0.0.1:8787`) y `npm run dev`, en el puerto 5183. Sin `VITE_APPS_SCRIPT_URL`, la app pide `/exec` en su propia dirección y Vite lo pasa al backend local, así un teléfono en la misma red solo necesita la dirección de la app.
- **Una dirección puede decir cómo abrir:** `?view=text` para la lista, y `?lang=es` o `?lang=en`.

```sh
npm test        # el importador, la ida y vuelta por la planilla, los filtros y el backend de prueba
npm run lint
npm run build
npm run brand   # redibuja el ícono y la imagen para compartir
```

## Cómo está armada hoy

- `src/app/` — armazón, rutas en la dirección (`#/game/<id>`, `?panel=filters`) y los juegos en pantalla.
- `src/domain/` — búsqueda, filtros, orden y cómo se lee cada valor, sin interfaz. Los tests de Node los importan directo.
- `src/screens/` — la colección en sus dos vistas (el estante y la lista), la ficha y el panel «¿Qué jugamos?».
- `src/store/` — la colección, con su copia en el dispositivo, y lo que cada dispositivo recuerda (idioma, vista).
- `src/i18n/` — inglés y castellano.
- `scripts/import/` — el importador, su esquema de campos y las correcciones.
- `scripts/lib/tabs.mjs` — la colección como la guarda la planilla, de ida y de vuelta.

La fuente es Bricolage Grotesque (licencia OFL), servida desde el propio sitio.

## Qué va a hacer

- **La colección:** los 114 juegos con todos sus datos, en una vista visual con la caja de cada uno y en otra ordenada como texto.
- **«¿Qué jugamos?»:** búsqueda por nombre y filtros que se combinan (cuántos somos, cuánto tiempo hay, tipo, complejidad, modo, Light e Intenso).
- **La ficha:** todos los datos de un juego, con el manual y la companion app a un toque.
- **Editar:** cualquier dato, desde la app. Edita solo Ángela; los demás miran.
- **El anotador:** una planilla de puntos por partida, guardada en el historial del juego.
- **El torneo:** cinco juegos, cinco disciplinas y una tabla general.

La app abre al instante con la colección guardada en el dispositivo y se actualiza por detrás.

## Cómo va a estar armada

React, TypeScript y Vite, con Zustand y CSS Modules. Google Sheets y Apps Script como backend. Vercel para publicar. Es el mismo stack de volkos-food y armaduki.

## Documentación

- [Plan vivo: TODO](TODO.md)
- [Contexto del proyecto](docs/PROJECT_CONTEXT.md)
- [Modelo de datos](docs/MODELO_DE_DATOS.md)
- [Importación desde Notion y correcciones](docs/IMPORTACION.md)
- [Dirección de diseño](docs/DESIGN_DIRECTION.md)
- [El torneo](docs/TORNEO.md), [las notas de Ángela del 17/12](docs/TORNEO_NOTAS_2026-12-17.md), [el Torneo II](docs/TORNEO_II.md) y [la conversación de donde salió](docs/TORNEO_CONVERSACION.md)
- [Títulos, descripciones y vista previa](docs/TITULOS.md)
- [Historial de tandas](docs/HISTORIAL.md)
- [Respuestas de Ángela del 14/12/2026](docs/RESPUESTAS_2026-12-14.md)
