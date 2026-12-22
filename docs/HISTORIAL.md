# Volko's Ludoteca — Historial de tandas

Registro de lo ya hecho. El plan vivo está en [TODO.md](../TODO.md), en la raíz.

## El anotador de TORITO (22/12/2026)

- [x] Un anotador propio, rehecho el mismo día por lo que corrigió Ángela: solo suma quien agarra el torito. Tres toques por ronda: quién lo agarró, con qué animal y, si se quiere, el espantapájaros. A 300. Los colores de la caja y de cada carta. El detalle, en [ANOTADOR.md](ANOTADOR.md).
- [x] La carga libre de puntos, que usaba solo TORITO, se sacó.
- [x] 150 tests, lint y build. Los anotadores, recorridos en un teléfono simulado: 32 comprobaciones.

## Después del Torneo I (20/12/2026)

- [x] El torneo, anotado como lo contó Ángela: [TORNEO_I_2026-12-20.md](TORNEO_I_2026-12-20.md).
- [x] BLEFF, backend en la versión 10: las definiciones se guardan con mayúscula al principio y sin punto al final; quien coordina ya no inventa una definición; el puntaje de quien creó la sala quedó alineado.
- [x] Versión 11: la palabra primero (quien coordina copia la definición mientras los demás escriben) y votar en orden y en voz alta.
- [x] Versión 12: mirar las definiciones y leerlas, en una sola pantalla; al votar, todos se enteran de quién escribió la verdadera.
- [x] 148 tests, lint y build. La mesa de cuatro en navegadores: 44 comprobaciones.

## La impronta de BLEFF y de FLIP 7 (19/12/2026)

- [x] Un tema por mini app (`src/app/theme.ts` y el final de `src/styles/global.css`): BLEFF en papel de diario, con su papelito para escribir a mano; FLIP 7 con los colores de su caja y cada número con el color de su carta.
- [x] Sin copiar logos, dibujos ni cartas. 141 tests, lint y build; los dos recorridos en navegador, sin cambios de comportamiento.

## BLEFF: el orden de la mesa, la sala cerrada y volver a entrar (19/12/2026)

- [x] Quien creó la sala ordena la mesa antes de empezar; el primero de la lista coordina primero. Al empezar no entra nadie más. Quien perdió su lugar vuelve a entrar con su nombre cuando quien creó la sala lo deja. Backend en la versión 8.
- [x] 140 tests, lint y build. La mesa de cuatro en navegadores, con los casos nuevos: 33 comprobaciones.
- [x] El control del acomodo 3D de la publicación pasó a correr solo con `--layout`: tres de esos controles fallaron mientras la pestaña `Layout` estaba cambiando. Lo que se vio en las copias quedó en «Cosas por cerrar».
- [x] Backend en la versión 9: quien creó la sala vuelve sola desde otro teléfono, con la clave y su nombre.

## Los anotadores de FLIP 7 y TORITO (19/12/2026)

- [x] `#/anotador/flip7` calcula solo con el reglamento; `#/anotador/torito` es de carga libre, porque su puntaje no está escrito en ningún lugar que se pueda leer. El detalle, en [ANOTADOR.md](ANOTADOR.md).
- [x] Quedan guardados en el teléfono que anota; no tocan el backend.
- [x] El link «Anotador» en la ficha de cada uno.
- [x] 138 tests, lint y build. Recorridos en un teléfono simulado: 24 comprobaciones.

## BLEFF, con un teléfono cada uno (19/12/2026)

- [x] La mini app, en `#/bleff`: sala con código, escribir, revisar, leer, votar y revelar, con los puntos del reglamento. El detalle, en [BLEFF.md](BLEFF.md).
- [x] Backend en la versión 7 (la 6 trajo las salas; la 7, que un «Entrar» repetido sea el mismo jugador y que una sala leída vuelva a la caché): `apps-script/Bleff.gs`. Las salas viven en las propiedades del script y nunca abren la planilla. Los controles de siempre de la publicación pasaron antes y después.
- [x] 130 tests (19 de BLEFF), lint y build. Mesas de 4, 5 y 6 contra Google, y cuatro teléfonos simulados en navegadores contra el backend publicado.
- [x] El link desde la ficha de BLEFF.

## Para el 20/12: una interfaz más modesta (19/12/2026)

- [x] **La vista 2D es una biblioteca plana:** las cajas de la 3D, con su color y su tamaño, apiladas en estantes del ancho de la pantalla (`shelve`, en `src/domain/space.ts`). Salieron las cajas dibujadas de colores y el orden por número.
- [x] **Paleta apagada y un solo acento.** Los colores de las opciones son los de las etiquetas de Notion en fondo oscuro; el acento es arena; lo elegido es un velo claro.
- [x] **Paneles de vidrio:** la ficha, los filtros, el formulario y la clave. En la ficha, un cuadrado del color de la caja con el emoji en lugar de la caja dibujada.
- [x] 111 tests, lint y build. Revisado en capturas de teléfono y de compu.

## El nombre: Volkoteca (19/12/2026)

La hermana de Ángela sugirió el nombre y Ángela lo tomó. Hasta acá la app se llamaba «Volko's Ludoteca», y así figura en todo lo que sigue.

- [x] Cambió el nombre que se ve: la app, la pestaña, la vista previa al compartir con su imagen, la app instalada y los íconos.
- [x] La dirección es `volkoteca.vercel.app`: Ángela sumó el dominio en Vercel y sacó el viejo, que ya no contesta. Comprobada: la página, la vista previa con su imagen, los íconos, el manifiesto y la colección cargando en un navegador.
- [x] El repo, su carpeta, el proyecto de Apps Script y la página de Notion conservan el nombre viejo.

## Sprint 3 · La biblioteca 3D (empezado el 18/12/2026)

Primera etapa: verla. Mover las cajas viene después de que Ángela la mire.

- [x] **Las 114 cajas, de sus fotos.** De cuatro fotos del mueble salieron el color y un tamaño aproximado de 99 cajas; las otras 15 las describió ella (varias no son cajas: una carta, un mazo, 16 hojas A4, un cubilete). Son cinco campos nuevos de cada juego, en la planilla.
- [x] **`npm run sheets -- add-fields`:** suma campos a la planilla sin tocar lo que hay. Valida con las reglas del backend, hace una copia y relee.
- [x] **El acomodo, como números** (`src/domain/space.ts`): cuánto mide cada caja, el mueble con sus estantes y su mesa, y un primer acomodo en pilas, en milímetros y con tests. El mueble toma la forma de la pantalla: ancho en la compu, alto en el teléfono.
- [x] **La escena** (`src/screens/Library3D.tsx`, con three.js): dibuja eso y encuentra qué hay bajo el puntero. Se dibuja solo cuando algo cambia. three.js va en un archivo aparte, de 135 KB comprimido, que se baja solo al abrir esa vista; el resto de la app pesa lo mismo que antes.
- [x] **Qué vista abre:** la compu, la 3D; el teléfono, la 2D. Una vista elegida a mano se recuerda.
- [x] **Mover las cajas** (19/12), después del visto bueno de Ángela («está re fluido»). La regla está en `src/domain/space.ts`, sin motor de física: una caja en la mano está fuera del mundo, y soltarla en un punto contesta dónde termina todo. Baja hasta apoyarse, corre a un costado lo que tiene en el camino junto con lo que eso tenga encima, y deja caer lo que perdió su apoyo. Si algo tendría que atravesar una madera o salir del cuarto, no entra y nada se mueve. Girar es cambiar entre parada y acostada. Con tests, entre ellos 400 movidas al azar tras las que nada se superpone ni queda en el aire.
- [x] **El acomodo se recuerda en el dispositivo** (`localStorage`), con el mueble en que se hizo. Un juego nuevo aparece sobre la mesa; una caja a la que se le cambió el tamaño se hace lugar sola. Guardarlo en la planilla, para todos los dispositivos, es lo que sigue.
- [x] **El acomodo se guarda en la planilla** (19/12): una pestaña propia, `Layout`, con una fila para el mueble y una por caja. El backend lo lee con la colección y lo guarda entero con una acción nueva, `saveLayout` (versión 4, probada en la implementación temporal y en vivo: guarda, relee, rechaza lo que no entra y deja la pestaña como estaba). En la app es un guardado más de la cola: el último acomodo reemplaza al que estaba esperando, y guardar no reconstruye la escena. Un dispositivo que ya la tenía abierta mueve sus cajas cuando una lectura nueva trae otro acomodo.
- [x] **Azul oscuro y un cielo** (19/12), a pedido de Ángela: cambió el tema entero (todo salía de variables, así que fueron trece líneas) y detrás de la app hay un cielo pintado en un lienzo, con degradés y puntos, siempre igual porque los dados tienen semilla fija. Cinco para elegir, con un selector provisorio para quien edita. La biblioteca 3D perdió el piso.
- [x] **Quedó la Vía Láctea,** elegida por Ángela; se sacaron el selector y los otros cuatro cielos. La biblioteca pasó a madera azul oscuro con vetas (una textura dibujada, con la veta a lo largo de cada tabla), sobre una base cuadriculada medio transparente. Los prestados, algo más opacos. El ícono instalado y la imagen para compartir, en azul.
- [x] **Movimiento más suave:** la cámara y las cajas llegan deslizándose, más despacio.
- [x] **Una caja prestada se ve tenue** en la 3D y en el estante, y dice quién la tiene.
- [x] **La cámara se mueve** (19/12): arrastrando con el botón derecho gira alrededor de un punto fijo, hasta unos 45° a cada lado y hasta mirar casi desde arriba, que es desde donde se ven las cartas sueltas y lo finito. Un clic derecho sin arrastrar sigue parando o acostando una caja. La escena quedó sobre un fondo de un solo color, piso y pared.
- [x] **Sin clave, mantener apretada una caja lo dice** y ofrece ponerla: a Ángela le pasó en su compu.
- [x] 110 tests, lint y build. Revisado en un navegador sin ventana, a 1440 × 810 y como teléfono: no hay scroll, los nombres aparecen al pasar, el clic abre la ficha, la búsqueda desvanece el resto. Ese navegador dibuja por software: no dice nada de la fluidez en una compu de verdad.

## Sprint 2 · Editar, y dejar Notion (cerrado el 18/12/2026)

Hecho, publicado y probado contra Google. Ángela la probó en su teléfono con la clave.

- [x] **Guardando de verdad en Google:** con la clave cargada, las 24 verificaciones pasaron en la implementación temporal y en la web app en vivo. Sobre una fila descartable: el texto queda como texto (`12/3`, `0042`, `5+`), los números y las casillas con su tipo, una lista en una celda; `null` vacía; lo que no entra se rechaza sin escribir nada; ningún otro juego cambia y la planilla queda como estaba.
- [x] **Recorrido contra el backend real,** en un teléfono simulado, sobre TORITO: una casilla, el formulario (un texto y un número) y el estado de un relacionado, cada cambio releído desde la planilla después de recargar; un toque justo después de recargar, en los dos órdenes en que pueden llegar la lectura y el guardado. Un guardado tarda entre 2 y 3,5 segundos. Al terminar, la fila de TORITO se repuso desde la copia y la planilla quedó idéntica.
- [x] **Lo que salió mal en la prueba:** un guardado tardó 30 segundos y la app lo dio por fallido; no escribió nada y no se repitió en los once siguientes. Y al «devolver» un valor se tocó el número que el puntaje ya tenía, que lo vaciaba: se perdió la rejugabilidad de TORITO (2) y se repuso desde la copia. Desde entonces ese toque no hace nada y vaciar es un botón aparte.
- [x] **El manual de Boardgames** copiado en `docs/` pasó a ser el vigente, por decisión de Ángela.
- [x] **El teclado no tapa nada** (`src/app/keyboard.ts`): lo avisó Ángela desde su teléfono. La página se achica con el teclado donde el navegador lo permite (Android), y donde no (iPhone) el buscador y los paneles suben lo que el teclado tapa. Probado con un teclado simulado; falta verlo en un teléfono.
- [x] **Un guardado sin respuesta sale una vez más solo,** y recién después se muestra como no guardado.

- [x] **El ícono de la pestaña, sin fondo,** como pidió Ángela. El de la app instalada y la imagen para compartir conservan el papel.
- [x] **El backend guarda** (`apps-script/Write.gs`): `updateGame`, `updateRelated` y `checkKey`. La clave va en el cuerpo del pedido y vive en la propiedad `WRITE_KEY`; sin esa propiedad no se guarda nada. Valida cada valor contra su campo y sus opciones, escribe solo las celdas que cambiaron, en texto plano cuando es texto, y es todo o nada. Un guardado a la vez.
- [x] **La planilla del test se puede escribir:** el arnés de Node (`tests/backend/harness.mjs`) ganó celdas escribibles, la traba y la clave, así que los guardados se prueban con el mismo código que corre en Google.
- [x] **La app edita:** el lápiz de una ficha pide la clave una vez por dispositivo. Con ella, el puntaje, la rejugabilidad, las cuatro casillas y el estado de cada relacionado cambian con un toque, y un formulario edita todos los campos, cada uno según su tipo. Archivar y recuperar un juego.
- [x] **Guardados por detrás** (`src/domain/edits.ts`, `src/store/useCollection.ts`): el cambio se ve al instante y sale de a uno, en orden. Uno rechazado frena a los que vienen atrás hasta reintentar o descartar. Una lectura nueva no pisa lo que no se mandó. Si el backend rechaza la clave, el dispositivo vuelve a solo lectura.
- [x] **Notion quedó como archivo.** Último cotejo de los 114 juegos: no cambió nada más que lo ya traído. La planilla es la colección; el cargador se niega a pisarla y las verificaciones comparan contra ella, no contra la importación.
- [x] **Un juego nuevo:** `npm run sheets -- add-game`, que solo agrega filas, valida con las reglas del backend y relee lo que escribió. Las pautas, en `AGENTS.md`, con el manual de Boardgames de Ángela copiado entero a `docs/`.
- [x] **Publicación con implementación temporal** (`npm run backend:release`): `test-deploy`, `checks`, `promote`, `undeploy-test`. La versión 3 está en vivo (la 2 fue la primera que guarda; la 3 corrige que una celda de número vaciada no pase a texto). En la temporal y en vivo: lee igual que la planilla y rechaza todo guardado sin clave. Las verificaciones que guardan sobre una fila descartable están escritas y no se corrieron: falta la clave.
- [x] **Revisado en un teléfono Android simulado** (Pixel 7, con toques), contra el backend local demorado como el real: clave equivocada y correcta, el formulario (un número, un texto, una lista con buscador, letras en un número), edición rápida, un guardado que falla, reintentar, descartar, archivar y recuperar, y una clave que deja de servir. Contra el backend real: un pedido de guardado desde el navegador llega y su respuesta se lee. Sin errores en la consola.
- [x] 81 tests, lint y build.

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
