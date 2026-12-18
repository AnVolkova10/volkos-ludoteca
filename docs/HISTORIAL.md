# Volko's Ludoteca — Historial de tandas

Registro de lo ya hecho. El plan vivo está en [TODO.md](../TODO.md), en la raíz.

## Sprint 1 · La colección, solo lectura (cerrado el 18/12/2026)

Publicada en <https://volkos-ludoteca.vercel.app> y probada por Ángela en su teléfono.

- [x] **Publicación en Vercel,** hecha por Ángela. La variable `VITE_SITE_URL` apuntaba a una dirección que no contesta y la vista previa salía sin imagen; la corrigió y se comprobó.

- [x] **Backend en Apps Script** (`apps-script/`): `getBootstrap`, la colección entera en un pedido. Solo lee. Acepta el id de la planilla o su link entero, y distingue «falta la propiedad» de «no se pudo abrir».
- [x] **Un solo lector.** Los tests, el backend local y la verificación de la planilla corren el mismo código `.gs`, en Node, sobre una planilla en memoria. El lector duplicado del Sprint 0 se quitó.
- [x] **La planilla, cargada** con `npm run sheets -- load --yes`: cuatro pestañas, valores escritos tal cual (sin que Sheets convierta fechas ni textos) y columnas de texto con formato de texto plano. Releída con el código del backend, es igual a la colección importada: 114 juegos, 320 relacionados, 31 campos y 330 opciones.
- [x] **Publicación con clasp** (`npm run backend:release`): archivos subidos, versión 1 y web app. La dirección quedó en `.env`.
- [x] **La autorización del script.** El web app contestaba «Acceso denegado» (HTTP 403) aunque la implementación estaba abierta a cualquier usuario: a la cuenta dueña le faltaba el permiso de hojas de cálculo, que clasp no puede dar. Ángela corrió `authorize` desde el editor y quedó.
- [x] **El backend en vivo, verificado:** contesta la colección igual a la importada, 114 juegos y 194 KB, en unos 3 segundos (entre 2,6 y 3,7 s en cinco pedidos).
- [x] **La app compilada contra el backend real,** en un teléfono Android simulado (Pixel 7, con toques): los 114 juegos aparecen a los 3,7 s la primera vez y a los 0,2 s desde la segunda, de la copia del dispositivo; un solo pedido al backend por apertura; ficha, juego siguiente y volver sin que la lista pierda su lugar; buscar; «somos 5, hasta 30 minutos, Light» (quedan 36: los 35 del Sprint 0 y Jardines de Bolsillo); el dado; lista y castellano; y con el backend cortado abre con la copia y lo avisa. Sin errores en la consola. No está probada en un teléfono de verdad.
- [x] **El aviso de «no se pudo leer»** ya no manda a correr comandos cuando el que falla es el backend real.
- [x] **`npm run dev:local` sigue en el backend local** aunque `.env` tenga la dirección real: comprobado, dibuja los 114 juegos y el backend local registra el pedido.
- [x] 50 tests, lint y build.

## Sprint 0 · Base y pruebas de diseño (11/12 al 14/12/2026)

Todo en esta computadora. No hay repo en GitHub, planilla ni sitio publicado.

- [x] **Documentación** (14/12): el contexto, el modelo de datos, la importación, la dirección de diseño, el torneo y las respuestas de Ángela, en `docs/`.
- [x] **Repo local:** Vite, React, TypeScript, Zustand y CSS Modules, con la estructura de volkos-food. Git iniciado en `main`, sin remoto.
- [x] **Importador** (`npm run import`): lee la exportación de Notion sin tocarla, aplica `scripts/import/corrections.json` y deja la colección en `.data/seed.json`, que git ignora. Se frena sin escribir si falla un control. Con la exportación del 11/12 pasan todos: 113 juegos, 320 relacionados, 13 sin Score, 7 sin Replay y 4 con Replay 0.
- [x] **Correcciones:** 13 decididas por Ángela y 5 por default, que esperan su confirmación. Cada una nombra el juego por su id y dice qué valor espera encontrar: dos de las que escribió Claude apuntaban a un id equivocado, y el importador las frenó antes de pisar otro juego.
- [x] **La planilla, de ida y vuelta** (`scripts/lib/tabs.mjs`): la colección pasa a pestañas y celdas como las da Sheets y vuelve igual. Vacío sigue vacío, 0 sigue 0 y «-» sigue «-».
- [x] **Backend en memoria** (`npm run backend:local`): contesta la lectura de toda la colección en un pedido, con la forma `{ ok, data, errors, meta }`. Es un sustituto: el backend de Apps Script es del Sprint 1.
- [x] **El modelo de «¿Qué jugamos?»** (`src/domain/filters.ts`): búsqueda sin acentos ni mayúsculas, «somos N», tiempo por tramos, peso, tipo, modo, Light e Intenso, orden y un juego al azar. Queda para el Sprint 1 tal cual.
- [x] **Pruebas de diseño**, con los 113 juegos reales: A · Estante, B · Mazo y la lista de texto, más la ficha y el panel de filtros en las dos direcciones. Inglés y castellano. Detalle en [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md).
- [x] **Título, descripción, ícono y vista previa**, como propuesta: [TITULOS.md](TITULOS.md). Nada queda marcado al tocar y el teclado conserva su anillo.
- [x] 35 tests, lint y build.
- [x] Revisado en un navegador sin ventana (Edge):
  - en capturas a 390 × 844 y a 1280 × 760: las tres vistas, cinco fichas y el panel;
  - recorrido como un teléfono Android simulado (Pixel 7, con toques): abrir una ficha, pasar al juego siguiente con el botón, con las flechas y deslizando, volver con «atrás» sin que la lista pierda su lugar, buscar, filtrar «somos 5, hasta 30 minutos, Light» (quedan 35), el dado, cambiar de vista, de idioma y de prueba, y recargar sin backend, que abre con la copia del dispositivo. Sin errores en la consola.
- [x] Ángela lo probó y eligió el estante, con colores claros (18/12).

### Cierre, 18/12/2026

- [x] **Una sola dirección:** el estante sobre papel crema. Salieron el fondo azul noche, el mazo y el interruptor de prueba. El ícono y la imagen para compartir pasaron a los mismos colores.
- [x] **El juego 114:** Jardines de Bolsillo, que Ángela cargó en Notion el 15/12, y seis valores que cambió en otros cuatro juegos. Entran por `scripts/import/notion-updates.json`, sin tocar la exportación.
- [x] **Controles nuevos del importador:** la exportación se reconoce por sus propios números (113, 320, 13, 7, 4) y la colección final por los suyos (114, 320, 11, 8, 4). Complexity, siempre de a medios.
- [x] **Las notas del torneo del 17/12,** de Notion a `docs/`, enteras. La página de Notion quedó con su título y la subpágina del Torneo II.
- [x] 39 tests, lint y build. Revisado en capturas a 360 × 780 y a 1280 × 760 con los colores claros.
