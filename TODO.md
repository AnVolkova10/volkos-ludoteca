# TODO - Volkoteca

Tablero vivo de la app: qué se hizo, qué sigue y en qué orden.

## Cómo usar este TODO

- [x] Se lee y se ejecuta de arriba hacia abajo.
- [x] Los sprints son por objetivo, no por fecha. Al cerrar cada uno, Ángela lo revisa antes de seguir.
- [x] En cada sprint va solo lo que se puede hacer ya. Lo que espera una decisión va en «Cosas por cerrar», con quién decide y un default para seguir.
- [x] Un ítem nuevo se conversa antes de construirlo. Lo que sugiere Claude está marcado como **Propuesta**: Ángela lo acepta o lo descarta.
- [x] Lo que Ángela anota en Notion (Personal / Projects / Volko's Ludoteca) se pasa acá antes de hacerlo. Esa página se vacía solo cuando ella lo pide.
- [x] Nada queda sin marcar (Ángela, 18/12). Antes de seguir con otra cosa, cada ítem se resuelve y se tilda, o se pasa para atrás: a un sprint posterior, al backlog o a «Cosas por cerrar», con una nota de adónde fue. Un sprint cerrado no tiene casillas vacías.
- [x] Cada sprint cierra con lint, tests, build y commit. Cada commit se sube a GitHub sin preguntar (Ángela, 18/12). Publicar el sitio por primera vez sigue siendo decisión suya.
- [x] Mobile-first: cada cambio de interfaz se diseña y se prueba primero en el teléfono.
- [x] El detalle de cada tema está en `docs/`; el índice, en [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md).

## Decisiones cerradas

- [x] Stack: el de volkos-food y armaduki. React, TypeScript, Vite y Zustand, con Google Sheets y Apps Script, Vercel y el repo en el GitHub de Ángela (11/12).
- [x] Es un proyecto personal: nada sale a Claude web. Notion entra como servidor local (11/12).
- [x] La primera base es la exportación de Notion del 11/12/2026, que no se modifica (11/12).
- [x] La app es, antes que nada, el inventario: toda la ludoteca con sus datos, a los que se llega rápido. «¿Qué jugamos?» con filtros viene después (14/12).
- [x] No hay botón de agregar juego: los juegos nuevos los carga Claude. Desde la app se edita todo (14/12).
- [x] No hay editor de campos en la app: un campo nuevo lo crea Claude (14/12).
- [x] Id y número de juego son uno solo. No se sigue el id de Notion; sí el orden de la colección (14/12).
- [x] Edita solo Ángela; sus amigos solo miran (14/12). Cómo entra cada uno está en «Cosas por cerrar».
- [x] Interfaz en inglés y en castellano; código solo en inglés (14/12).
- [x] El nombre de cada juego es el de la copia de Ángela; el nombre original va en un campo aparte (14/12).
- [x] Campos nuevos: de quién es el juego (por defecto, de Ángela) y quién lo tiene ahora (14/12).
- [x] Cada juego lleva su caja dibujada, parecida a la real. La vista de entrada es visual y hay otra ordenada como texto. Lo visual no le saca rapidez (14/12).
- [x] Anotador: uno básico primero; después, variantes según la forma de ganar. Las partidas se guardan a partir de 2027 (14/12).
- [x] Complexity va de a medios (14/12).
- [x] Correcciones de la exportación: las de [docs/IMPORTACION.md](docs/IMPORTACION.md) (14/12).
- [x] El torneo no cambia el orden: la prioridad es la app como estaba pensada. El Torneo I, que todavía no tiene día (Ángela calcula 5 a 7 días), se anota con papel y lápiz si la app no llega (14/12).
- [x] Los cinco juegos del Torneo I van primero en las pruebas, pero conservan su número y su lugar en la colección: BLEFF 39, TORITO 60, Wingspan 102, FLIP 7 103 y 5 TORRES 111 (14/12).
- [x] Diseño: el estante. El 18/12 Ángela eligió los colores claros; el 19/12 pidió la app en azul oscuro con un cielo de galaxia de fondo («al final volví al azul oscuro»). El mazo quedó descartado. Ver [docs/DESIGN_DIRECTION.md](docs/DESIGN_DIRECTION.md).
- [x] Jardines de Bolsillo, que Ángela sumó en Notion el 15/12, es el juego 114 (18/12).
- [x] Las notas del torneo del 17/12 pasaron de Notion a [docs/TORNEO_NOTAS_2026-12-17.md](docs/TORNEO_NOTAS_2026-12-17.md); desde ahora esa es la referencia, también para Astra (18/12).
- [x] El repo de GitHub es privado (18/12).
- [x] Backend del Sprint 1: Apps Script, como en las otras dos apps. La API de Sheets con una función de Vercel se revisa cuando el torneo necesite la tabla en vivo (18/12).
- [x] Acceso: cualquiera con el link ve la colección entera, puntajes incluidos; la clave se pide solo para editar (Ángela, 18/12).
- [x] Cuando la app edita, Notion deja de usarse: la planilla es la verdad. Un juego nuevo lo carga un agente (Claude, Astra, Gemini) siguiendo las pautas del repo, como antes con el manual de Notion (Ángela, 18/12).
- [x] Se trabaja directo en `main`, que es el sitio publicado: «ya fue si sigue en vivo total la veo solo yo» (Ángela, 18/12).
- [x] Guardados: el cambio se ve al instante y se manda por detrás; si falla, un aviso con «reintentar», y otro al cerrar con cambios sin mandar (Ángela, 18/12).
- [x] El orden entre el estante 3D y el anotador le da igual: «la tenemos que terminar hoy» (Ángela, 18/12). Va primero el estante 3D, porque lo anotó en su «TO DO V1».
- [x] La app se llama **Volkoteca** (Ángela, 19/12; lo sugirió su hermana). Antes, «Volko's Ludoteca». Su dirección pasa a <https://volkoteca.vercel.app>. El repo, su carpeta y la página de Notion conservan el nombre viejo. Lo anterior de este TODO y del historial nombra la app como se llamaba cuando se escribió.
- [x] Cartógrafos: «Habilidades 2» y «Map Pack 4» quedan como dos productos, en azul. Ángela cree que no tiene ninguno, que es lo que dice la exportación (14/12).

## Sprint 0 - Base y pruebas de diseño (hecho)

Todo local. Cerrado el 18/12: Ángela lo probó y eligió la dirección de diseño.

- [x] Documentación: `docs/`, este TODO y el README (14/12).
- [x] Las respuestas de Ángela del 14/12, pasadas a los docs.
- [x] Su página de Notion, vaciada, como pidió el 14/12. Quedó solo el título «TO DO v1».
- [x] Datos que Ángela pidió conseguir (14/12): rat-a-tat CAT no tiene ningún premio del Spiel des Jahres; las dos versiones de FLIP 7 son de 2026; Pistas Enamoradas tiene un link estable a su ficha. Detalle en [docs/IMPORTACION.md](docs/IMPORTACION.md).
- [x] LetraColor: se buscó y no apareció ni el reglamento ni el año. Pasó a «Cosas por cerrar»: hace falta un dato de la caja de Ángela.
- [x] Repo local: Vite, React, TypeScript, Zustand y CSS Modules, con la estructura de volkos-food. Git en `main`, sin remoto (14/12).
- [x] Título, descripción, ícono y vista previa al compartir, como propuesta: [docs/TITULOS.md](docs/TITULOS.md) (14/12).
- [x] Nada queda marcado al tocar; el teclado conserva su anillo (14/12).
- [x] Importador (`npm run import`): lee la exportación, aplica el archivo de correcciones y pasa los controles de [docs/IMPORTACION.md](docs/IMPORTACION.md) (14/12).
- [x] Backend en memoria para probar (`npm run backend:local`), con los datos importados. Es un sustituto: el de Apps Script es del Sprint 1 (14/12).
- [x] Pruebas de diseño navegables, con los 113 juegos reales: A · Estante, B · Mazo y la lista de texto, con ficha y filtros. Ver [docs/DESIGN_DIRECTION.md](docs/DESIGN_DIRECTION.md) (14/12).
- [x] Ángela las probó y eligió: el estante, con los colores claros (18/12). La app quedó con esa sola dirección, sin el interruptor de prueba.
- [x] La página de Notion, vaciada otra vez a pedido de Ángela (18/12): sus notas del torneo están en `docs/`. Quedó el título y la subpágina «Torneo II · Enero 2027», que no se borró.
- [x] Lo que cambió en Notion después de la exportación, traído por el importador (18/12): el juego 114 y cuatro juegos con valores nuevos. Detalle en [docs/IMPORTACION.md](docs/IMPORTACION.md).

## Sprint 1 - La colección, solo lectura (hecho)

Cerrado el 18/12: publicada en <https://volkos-ludoteca.vercel.app> y probada por Ángela en su teléfono.

Lo que hace falta de Ángela antes de empezar (pasos en el chat del 18/12):

- [x] Un repo vacío `volkos-ludoteca` en GitHub, sin README (18/12). Es privado. Primer push de `main` el 18/12, con el visto bueno de Ángela.
- [x] Una planilla de Google vacía, y su id (18/12). El id y la ruta de la llave están en `.env.sheets`, que git ignora.
- [x] Un proyecto de Apps Script, con su Script ID y la propiedad `SPREADSHEET_ID` (18/12). El Script ID está en `apps-script/.clasp.json`, que git ignora, y clasp llega al proyecto. Que el valor de la propiedad sea el id correcto se comprueba con la primera lectura del backend.
- [x] La planilla compartida como editora con la cuenta de servicio de volkos-food (18/12). Comprobado: la cuenta la lee y puede editarla.

Ya hecho en el Sprint 0, contra el backend de prueba:

- [x] La colección en sus dos vistas, el estante y la lista (18/12).
- [x] Búsqueda por nombre (14/12).
- [x] Filtros combinados: cuántos somos, duración por tramos, tipo, complejidad, modo, Light e Intenso (14/12).
- [x] La ficha, con todos los datos, el manual y la companion app a un toque, y los relacionados con su estado (14/12).
- [x] «Elegí vos»: un juego al azar entre los que quedaron (14/12).
- [x] Copia en el dispositivo: abre al instante y se actualiza por detrás (14/12).
- [x] Inglés y castellano (14/12).
- [x] Manifiesto e íconos para instalarla como app (14/12). Probarlo en un teléfono es el último ítem de abajo.

Hecho el 18/12:

- [x] Backend de Apps Script: la lectura de todo en un pedido (`getBootstrap`), con sus tests. Los tests, el backend local y `npm run sheets -- check` corren ese mismo código. No tiene ninguna acción que escriba: las pestañas y las columnas las crea el cargador, y `migrateSchema` pasó al Sprint 2, con la clave.
- [x] Publicar el backend con clasp (`npm run backend:release`): archivos subidos, versión 1 y web app creados. Su dirección está en `.env`, que git ignora.
- [x] La planilla, cargada con el importador y verificada: releída con el código del backend, es igual a la colección importada (114 juegos, 320 relacionados, 31 campos y 330 opciones).
- [x] Acceso directo a la planilla (`npm run sheets`): `check`, `backup` y `load`.
- [x] La app lee del backend real con `npm run dev`, que usa la dirección de `.env`. `npm run dev:local` sigue usando el backend local.

- [x] **Ángela:** autorizar el script (18/12). Hubo que correr `authorize` desde el editor: hasta entonces a su cuenta le faltaba el permiso de hojas de cálculo y el web app contestaba «Acceso denegado». Quedó explicado en [apps-script/README.md](apps-script/README.md), «Si el web app no contesta».
- [x] **Claude:** el backend en vivo, verificado (18/12). `npm run backend:release -- check` da la colección igual a la importada, 114 juegos, en unos 3 segundos. La app compilada, recorrida contra el backend real en un teléfono simulado. Los tiempos están en [apps-script/README.md](apps-script/README.md), «Medidas».

- [x] **Ángela:** el proyecto de Vercel, creado y publicado (18/12): <https://volkos-ludoteca.vercel.app>. Comprobado: la página, los íconos y el manifiesto contestan, y la app publicada lee del mismo backend que `.env`. Desde ahora, cada push a `main` publica.

- [x] **Ángela:** `VITE_SITE_URL` en Vercel, corregida (18/12). Valía una dirección que no contesta y la vista previa salía sin imagen. Comprobado después: la página publicada apunta a `https://volkos-ludoteca.vercel.app` y la imagen contesta.
- [x] **Ángela:** probada en su teléfono (18/12): «ok en el tel». Abrir sin nada de señal necesita el service worker, que sigue en «Cosas por cerrar».

## Anotado por Ángela en Notion el 18/12

Sus dos notas, tal cual las escribió bajo «TO DO V1». Ya tienen lugar: el ícono abre el Sprint 2 y el estante 3D es el Sprint 3.

- [x] La página de Notion, vaciada a pedido de Ángela (18/12), después de subir estas notas al repo. Quedaron sus dos títulos, «TO DO V1» y «TO DO v2», y la subpágina «Torneo II · Enero 2027», que no cambió desde que se copió a [docs/TORNEO_II.md](docs/TORNEO_II.md).

- [x] Pasó al Sprint 2: «sin fondo el icono». La captura que lo acompaña es la pestaña del navegador: el meeple rojo dentro de un cuadrado crema. En la pestaña puede ir sin fondo (el `.svg` y el `.ico`). El ícono de la app instalada en el teléfono y la imagen para compartir necesitan un fondo: sin él, iOS lo pinta de negro.
- [x] Pasó al Sprint 3: «me imagino una biblioteca 3d super smooth donde podes sacar y poner los juegos donde quieras y acopmodarlos y eso ver como hacerlo en mobile que haya dos formas de vislauzacion o  3 onda 3d, 2d (tipo ahora ponele) y lista.» Son dos cosas: una tercera vista en 3D, y acomodar cada juego donde ella quiera. Lo segundo guarda un lugar por juego, así que necesita que la app pueda guardar (Sprint 2).

## Sprint 2 - Editar, y dejar Notion (hecho)

Cerrado el 18/12: Ángela edita su colección desde la app, con su clave, y Notion quedó como archivo. Directo en `main`.

- [x] El ícono de la pestaña, sin fondo (18/12). El de la app instalada y la imagen para compartir conservan el fondo.
- [x] Backend que guarda (18/12): cambiar datos de un juego (`updateGame`) y de un relacionado (`updateRelated`), y probar la clave (`checkKey`). La clave va solo en el cuerpo del pedido; sin clave configurada no se guarda nada. Una traba para que dos guardados no se pisen. Todo o nada: un valor que no entra y no se escribe ninguna celda. Con sus tests.
- [x] Último cotejo con Notion (18/12): los 114 juegos, columna por columna. No cambió nada más que lo ya traído, así que no hizo falta volver a cargar. El cargador ahora se niega a pisar la planilla. Qué se comparó y qué no, en [docs/IMPORTACION.md](docs/IMPORTACION.md).
- [x] Las verificaciones dejaron de comparar contra la importación (18/12): `sheets check` dice qué lee el backend, y `backend:release check` compara la web app con la planilla. El backend local usa la última copia de la planilla.
- [x] La versión 3 del backend, publicada (18/12; la 2 era la primera que guarda, la 3 corrige que una celda vaciada conserve su formato): probada antes en una implementación temporal, donde lee igual que la planilla y rechaza un guardado sin clave, con otra clave o como GET. Un pedido de guardado desde un navegador de verdad llega y vuelve.
- [x] La app: entrar con la clave, una vez por dispositivo, desde el lápiz de una ficha (18/12). Sin clave, nada cambia: solo lectura. Una clave rechazada no se guarda.
- [x] Edición rápida en la ficha (18/12): puntaje y rejugabilidad con un toque en su valor, y las cuatro casillas (Light, Intenso, se juega online, lo jugué completo).
- [x] Formulario completo (18/12): todos los campos, cada uno según su tipo, más el nombre y el emoji. Guarda solo lo que cambió.
- [x] Cambiar el estado de un relacionado con un toque (18/12).
- [x] Guardados por detrás (18/12): el cambio se ve al instante; si falla, aviso con «reintentar» y «descartar»; aviso al cerrar con cambios sin mandar. Una lectura nueva no pisa lo que todavía no se mandó. Varios toques sobre lo mismo salen en un solo pedido.
- [x] Archivar y recuperar un juego (18/12): desde el formulario. Quien edita ve un botón «Archivados» para traerlos de vuelta.
- [x] Cargar un juego nuevo (18/12): `npm run sheets -- add-game`, con vista previa y copia antes, y las pautas para el agente que lo haga en [AGENTS.md](AGENTS.md), con el manual de Boardgames de Ángela copiado en [docs/MANUAL_BOARDGAMES.md](docs/MANUAL_BOARDGAMES.md).
- [x] Probado en un teléfono simulado contra el backend local (18/12): la clave, el formulario, la edición rápida, un guardado que falla y se reintenta, descartar, archivar y recuperar, y una clave que deja de servir.

Lo que falta, y de quién es:

- [x] **Ángela:** la clave, cargada como propiedad `WRITE_KEY` del script y en `.env.release` (18/12).
- [x] **Claude:** las verificaciones que guardan, pasadas en la implementación temporal y en la web app en vivo (18/12): 24 de 24, sobre una fila descartable que se borra al final. La implementación temporal, sacada. La edición, recorrida en un teléfono simulado contra el backend real, releyendo cada cambio desde la planilla; TORITO, el juego usado, quedó exactamente como estaba.
- [x] Tocar el valor que un puntaje ya tiene no hace nada; vaciarlo es un botón aparte (18/12). Antes lo vaciaba: en la prueba se perdió así un valor de TORITO, que se restauró desde la copia.
- [x] «La copia del manual en `docs/`, ¿es la que se edita de ahora en más?» Sí (Ángela, 18/12: «si ahora puede ser esa, soltamos notion!»). [docs/MANUAL_BOARDGAMES.md](docs/MANUAL_BOARDGAMES.md) es el manual vigente.
- [x] El teclado ya no tapa lo que está pegado abajo (18/12, lo vio Ángela en su teléfono): el buscador, el panel de la clave y el formulario suben con él. En Android la página se achica al abrirse el teclado; en iPhone, que no lo hace, la app mide cuánto tapa y corre todo esa distancia. Probado con un teclado simulado, no con uno de verdad.
- [x] Un guardado que no recibe respuesta sale una vez más solo, antes de mostrarse como no guardado (18/12). Espera 15 segundos, no 30. Mandado dos veces deja lo mismo, porque dice qué valor tiene que quedar.
- [x] **Ángela:** probada en su teléfono con la clave, y el teclado ya no tapa nada (18/12): «si esta bien».

Pasó para atrás:

- Sumar o quitar un relacionado de un juego que ya está, y un comando para que un agente cambie un juego existente: al Backlog. Hoy se cambia lo que ya existe; lo nuevo entra con el juego.
- `migrateSchema` en el backend: al Backlog. Con el acceso directo a la planilla (`npm run sheets`), una columna nueva la agrega Claude sin pasar por el backend.
- Guardar en el dispositivo los cambios pendientes, para editar sin señal: al Backlog (Ángela, 18/12: alcanza con el aviso y «reintentar»).

## Sprint 3 - La biblioteca 3D

Lo que quiere Ángela, como lo dijo el 18/12:

> «Mi idea es, tipo, como a modo libre, poder agarrar una caja y ponerla en un lugar. Que haya un lugar donde dejar cajas por fuera de la biblioteca. Que se guarde en la memoria donde quedaron guardadas esas cajas. Tipo, algo libre 3D donde pueda poner, sacar en un mismo lugar. Y depende del tamaño de las cajas. Puede no ser mi biblioteca real, porque mi biblioteca real es una mierda. Pero la idea es, así como volkos food, que entra en toda mi pantalla, que la biblioteca entre en toda mi pantalla, que yo no tenga que scrollear. Puede que algunos juegos queden chicos, sí. Y pasás la mano por la caja y que te diga qué juego es. Si mantenés el clic, lo agarrás después de, no sé, un segundo, y lo podés mover donde quieras. Podés empujar a los otros. Hay lugares donde no vas a poder, donde no tenés espacio. Me imagino que se pueda girar la caja con el clic derecho, manteniendo apretado. Ahora, si hacés un clic, ahí sí te abre el juego.»

Decidido por Ángela (18/12):

- [x] Con three.js desde el arranque: «es muy importante ya empezar con eso». Se empieza por un prototipo.
- [x] En la compu la app abre en 3D; en el celular abre en la 2D de ahora. El celular también tiene el ícono de la 3D, aunque ahí pueda andar mal.
- [x] Mueve las cajas solo quien tiene la clave. Sin clave, un clic abre el juego y nada más.
- [x] Las cajas se apilan, si es posible. Para el prototipo alcanza con apoyarlas; apilar le «re gustaría».
- [x] No tiene que ser su mueble real, ni su escritorio. Mejor con más espacio, para apilar y apoyar.
- [x] El color y el tamaño de cada caja salen de sus fotos (escritorio, carpeta «Volko's Ludoteca»: una general y tres por sector). Lo leído está en `.data/boxes-from-photos.json`, que git ignora: 99 cajas. De las que no se ven, Claude le dice cuáles son y ella contesta «es igual a tal, de tal color»; no hay que buscarlas.

Por hacer:

- [x] Ángela dijo cómo es la caja de 14 de los 15 juegos que no aparecen en las fotos y confirmó las 4 dudosas (18/12). Varios no son cajas: una carta, dos cartas, un mazo, 16 hojas A4, un cubilete. Las 114 están en `.data/boxes-from-photos.json`.
- [x] Girar una caja es ponerla vertical u horizontal, nada más (Ángela, 18/12). Las expansiones no llevan caja; cada juego lleva la suya, también los que comparten una.
- [x] El tamaño y el color de cada caja, como datos de cada juego en la planilla (18/12): cinco campos nuevos, en milímetros y como `#rrggbb`, cargados con `npm run sheets -- add-fields`, que solo agrega. Ángela los corrige desde el formulario, grupo «La caja».
- [x] Prototipo con three.js y los 114 juegos (18/12): la biblioteca entera en la pantalla, sin scroll; pasar por encima dice qué juego es y la caja se asoma; un clic abre la ficha. three.js se carga solo al entrar a esa vista. Las cajas están acomodadas solas, en pilas, las grandes abajo; la mesa de al lado está vacía. Lo que la búsqueda o los filtros dejan afuera queda desvanecido en su lugar. Probado en un navegador sin ventana; falta que Ángela lo vea en su compu, que es donde se juzga si es fluido.
- [x] Agarrar una caja manteniéndola apretada (medio segundo), llevarla, y soltarla (19/12). Las que están en el camino se corren, con lo que tengan apilado encima; lo que queda sin apoyo cae. Donde no hay lugar no entra: la caja se pone roja y, al soltarla, todo vuelve a como estaba. La mesa de al lado es el lugar fuera de la biblioteca. Solo con la clave.
- [x] Girar una caja con el botón derecho: parada o acostada (19/12). En la mano gira ahí; en el estante gira donde está, si entra.
- [x] Apilar una caja sobre otra (19/12): soltarla encima.
- [x] Sin la clave, mantener apretada una caja ya no queda en silencio (19/12): dice que para moverlas hace falta la clave en ese dispositivo y ofrece ponerla. A Ángela le pasó en su compu: la clave la había escrito en el teléfono.
- [x] Una caja recién agarrada, todavía sobre su lugar, ya no se muestra en rojo como si no entrara (19/12).
- [x] «Ordenar todo»: un botón para volver a las pilas prolijas (19/12). No lo pidió Ángela; es para cuando el desorden no tiene arreglo.
- [x] Guardar dónde quedó cada caja, en un solo pedido (19/12). El acomodo vive en la planilla, en la pestaña `Layout`, y viaja con la colección: lo ven su teléfono y sus amigos. Cada vez que suelta una caja se guarda entero, por detrás, con el mismo aviso de «Guardando…». Lo que había acomodado en un dispositivo antes de esto sube solo la primera vez que abre con la clave. Backend versión 4, publicado pasando por la implementación temporal.
- [x] Tres vistas en el selector: 3D, 2D y lista (18/12). La compu abre en 3D y el celular en la 2D, hasta que alguien elige una vista en ese dispositivo; desde ahí se respeta la elegida.
- [x] **Ángela** miró el prototipo en su compu (18/12): «está re fluido, está re bien, seguí así». Los tamaños y colores aproximados le parecen bien por ahora.
- [x] Hecho el 19/12: arrastrando con el botón derecho la cámara gira alrededor de la biblioteca, hacia los costados y hacia arriba, mirando siempre al mismo punto; «De frente» la devuelve. Un clic derecho sin arrastrar sigue girando la caja. Al inclinarse, la cámara se aleja un poco para que todo siga entrando. El ángulo no se guarda. En pantalla táctil no hay forma de moverlo todavía. Lo pedido: mover el ángulo de la cámara (Ángela, 18/12): «las cartas o algunas cosas finitas no se ven bien, se ven como una línea, entonces eventualmente me gustaría poder tener un ángulo, tal vez apretando clic derecho en la pantalla podés mover la cámara, el ángulo; por el momento pienso siempre desde el mismo punto».
- [x] Movimiento más suave y un poco más lento (Ángela, 19/12): la cámara llega deslizándose a donde se la gira y gira menos por cada píxel; las cajas se corren más despacio; la que va en la mano sigue al puntero sin quedar rígida.
- [x] La app en azul oscuro con un cielo de fondo (Ángela, 19/12). Cinco cielos dibujados por la app: Nebulosa, Vía Láctea, Aurora, Constelaciones y Eclipse. Quedó aplicado Constelaciones. La biblioteca 3D ya no tiene piso: flota bajo el cielo.
- [x] **Ángela** eligió el cielo: la Vía Láctea, el número 2 (19/12). Quedó para todos; los otros cuatro y el selector se sacaron.
- [x] La biblioteca en azul oscuro, con vetas de madera (Ángela, 19/12: «un buen azul oscuro lindo; si le podés hacer vetas de madera, mejor»). Los estantes de la vista 2D pasaron al mismo azul.
- [x] Una base cuadriculada medio transparente bajo la biblioteca (Ángela, 19/12: «un piso medio transparente, como que esté en algo, pero también se vea… una base cuadriculada»). Se desvanece hacia los bordes.
- [x] Los juegos prestados, un poco más opacos (Ángela, 19/12: «está muy transparente; que se note igual que son diferentes»): de 40 % a 62 %, y siguen casi sin color.
- [x] El ícono de la app instalada y la imagen para compartir, en el azul de la app, con estrellas (19/12).
- [x] Hecho el 19/12: una caja que tiene otra persona se ve tenue y casi sin color en la biblioteca 3D, y al pasar por encima dice quién la tiene; en el estante 2D sale tenue y en la lista dice «lo tiene…». Lo pedido: que una caja se vea distinta cuando la tiene otra persona (Ángela, 18/12): «si lo tiene otra persona que aparezca diferente en la biblioteca, tal vez esto para después, pero me sirve para medir si lo tengo ahora o no». Es el campo «Quién lo tiene ahora».

## El nombre nuevo: Volkoteca (19/12)

- [x] El nombre en la app, en la pestaña, en la vista previa al compartir y su imagen, en la app instalada y en los íconos (que ahora se llaman `volkoteca.*`). La descripción lleva el nombre nuevo: «Volkoteca, la ludoteca de Volko: todos sus juegos de mesa, para elegir qué jugar.», como propuesta.
- [x] La dirección que usa la vista previa pasó a `https://volkoteca.vercel.app`. Estaba libre el 19/12.
- [x] Lo que guarda cada dispositivo (la copia, la clave, las preferencias) tomó el nombre nuevo. En la dirección nueva todo arranca vacío igual: hay que escribir la clave otra vez.
- [x] **Ángela** sumó el dominio `volkoteca.vercel.app` en Vercel y sacó el viejo (19/12). `volkos-ludoteca.vercel.app` ya no contesta.
- [x] **Claude** comprobó la dirección nueva (19/12): la página, el título, la vista previa con su imagen, los íconos y el manifiesto contestan con el nombre nuevo; lee del mismo backend; abierta en un navegador como teléfono y como compu, carga los 114 juegos. En esa dirección cada dispositivo arranca vacío: hay que escribir la clave y reinstalar la app.

Quedan con el nombre viejo, a propósito: el repo de GitHub y su carpeta, el proyecto de Apps Script, la página de Notion, y los documentos que copian palabras de Ángela o cuentan lo ya hecho.

## Para mañana, 20/12: que quede linda, y BLEFF (Ángela, 19/12)

Mañana probablemente entre gente a la app. Su pedido, en sus palabras:

> «Quiero hacer más linda la UI antes de seguir, porque mañana probablemente entre gente. Me gustaría hacer un poco más modesta la UI, sin tanto color fuerte. Está bien la parte 3D. Me gustaría ponerle esos colores a la otra, a la que se ve en el celular, a la 2D. Los mismos colores que se usan en esas cajas, los mismos tamaños más o menos de esas cajas. Y que también sea como una biblioteca, más tirando a para el celu, igual se tiene que ver en desktop también, pero que estén apiladitos también, depende cómo sean las cajas. Pueden ser las cajas más grandes abajo y las chicas más arriba. Que no sea tan colorinche, que tenga más los colores del 3D. Y que los modales sean más modestos y modernos. Me gustaría que puedas rescatar los mismos colores que usaba en el Notion de las variantes de las cosas, o más o menos parecido. Tener una buena paleta de color siguiendo el 3D que me gustó, ese azul, esa galaxia. No lo tomes tan literal. Quiero algo más modesto y moderno.»

> «Si no llegamos a hacer todo lo de torneo, quiero llegar a hacer los anotadores de estos juegos. El anotador de Flip 7. El anotador de Torito. Del Wingspan no, lo puedo hacer a mano. Lo importante es lo siguiente: quiero saber si puedo hacer una app para Bleff. Todos escribimos con nuestra letra en un papel y después alguien tiene que leer eso. A veces caga la competencia alguien que no entiende la letra de otro o dice algo mal. Entonces me imaginaba todos escribiendo en la app y la persona que le toca, leerlo. Y después descubrir de quiénes eran y votar en la app. Me imagino eso en la página, tipo volkoteca.vercel.app/#bleff. O la página del Bleff y después vas a la mini app. Lo primordial para mañana es ver si podemos hacer eso de Bleff.»

En su orden de importancia:

- [x] La mini app de BLEFF (19/12): <https://volkoteca.vercel.app/#/bleff>, que también abre con `#bleff` y desde la ficha de BLEFF. Cada uno escribe su definición en su teléfono, quien coordina las lee numeradas desde la pantalla, se vota en la app y se descubre de quién era cada una, con los puntos del reglamento. Crear una sala pide la clave; entrar, solo el código de cuatro letras o el link. Las salas no tocan la planilla. Cómo va, cómo está hecha y cómo se probó: [docs/BLEFF.md](docs/BLEFF.md).
  - [x] El reglamento, leído el 19/12 (el link de la ficha está caído; hay otra copia que anda).
  - [x] Probada contra Google con mesas de 4, 5 y 6 que entregan y votan en el mismo instante, y con cuatro teléfonos simulados en navegadores de verdad contra el backend publicado (versión 6): dos rondas enteras, 28 comprobaciones.
  - [x] Una partida simulada de 35 minutos contra el backend publicado (versión 7), con cinco teléfonos: 13 rondas, 4.140 preguntas por la sala, ninguna falló.
  - [x] Cuatro cosas que Ángela no llegó a contestar quedaron como estaban propuestas (votación secreta y a la vez; los peones se mueven en el tablero de verdad; la definición inventada de quien coordina, sola con cuatro o menos; el reloj avisa y no corta). Pasan a «Cosas por cerrar».
  - [x] El orden de la mesa, la sala cerrada y volver a entrar (Ángela, 19/12, backend versión 8). En sus palabras: «El que crea la sala también tiene que poder ordenar el orden de los jugadores. Primero va fulanito, después menganito. Eso significa que el primero va a ser el coordinador de esa ronda. Después, coordinador tiene que ser el siguiente, no siempre el que tiene el celular.» Y: «Que ese orden sea el total desde el principio y listo. Y no se puede entrar tarde. Me hace acordar mucho a Jackbox Games: una vez que se mandó la partida ya está.» Y: «Necesito saber 100% que reconectar funciona.» Quedó: flechas en la sala de espera para quien la creó; el primero de la lista coordina primero; al empezar no entra nadie más; el mismo navegador vuelve solo como el mismo jugador; desde otro navegador o teléfono, quien creó la sala lo deja volver a entrar con su nombre.
- [x] La vista 2D como una biblioteca (19/12): las mismas cajas de la 3D, con su color y su tamaño, acostadas en pilas, las grandes abajo, en estantes del ancho de la pantalla. En el teléfono se recorre hacia abajo; en la compu entra entera. Una carta suelta, que no tiene lugar para letras, muestra solo su emoji. Buscar o filtrar vuelve a apilar lo que queda. El orden es por tamaño: «Ordenar por» quedó solo en la lista.
- [x] Una paleta más modesta (19/12): los colores de las opciones son los que Notion les da a sus etiquetas en fondo oscuro, apagados; un solo acento, arena, para lo que hay que hacer en cada pantalla; lo elegido entre varias cosas (la vista, el idioma, un tramo de tiempo) es un velo claro, sin color.
- [x] Los modales, más modestos y modernos (19/12): la ficha, los filtros, el formulario y la clave son vidrio esmerilado sobre el cielo, con títulos más chicos y sin bloques de color. En la ficha, la caja dibujada pasó a ser un cuadrado del color de la caja con su emoji, y «Reglamento» dejó de ser un botón rojo.
- [x] El anotador de FLIP 7 (19/12): <https://volkoteca.vercel.app/#/anotador/flip7>, y desde su ficha. Se tocan las cartas de cada uno y calcula solo, con el reglamento: los números, «×2», los «+», los 15 del Flip 7 y el que se pasó. Avisa quién ganó al terminar la ronda en que alguien llega a 200. Queda guardado en el teléfono que anota. [docs/ANOTADOR.md](docs/ANOTADOR.md).
- [x] El anotador de TORITO (19/12): <https://volkoteca.vercel.app/#/anotador/torito>, y desde su ficha. Los puntos de cada ronda se escriben, y pueden ser negativos; la meta la pone la mesa. No calcula solo: el puntaje de TORITO no está escrito en ningún lugar que se pueda leer (solo hay un video). Que calcule solo pasa a «Cosas por cerrar».
- [x] La impronta de cada juego en su mini app (Ángela, 19/12). En sus palabras: «Quiero que tenga la vibra y la impronta de los juegos, tal cual, si es posible. ¿Viste cómo hace Board Game Arena, que copia los juegos tal cual? Intentar que se vea lo más parecido posible. Eso más para el Bleff, la estética. Para el Flip 7 no hacen falta todos los garabatos. Me encantó tu anotador de Flip 7, porque Flip 7 tiene un anotador oficial y es una mierda. Para mí lo más importante son los colores en los dos. Pero el Bleff, una vuelta de tuerca más: que estés como escribiendo en la tarjeta, que se sienta como jugar el juego, que no se sienta tan aplicación. Y el Flip 7, me interesa muchísimo que tengan los colores los números. Por eso te pasé las fotos de las cartas. Así es más fácil identificarlos.» Quedó, como prototipo:
  - [x] BLEFF: papel de diario, tinta negra y un rojo, con el borde rojo de un tablero alrededor de la pantalla y letra de diccionario. Cada uno escribe en un papelito con su tabla (Palabra, Definición, Puntos, Nombre), con letra manuscrita; quien coordina copia la tarjeta en otro igual. El reloj lleva su reloj de arena. Lo que se lee en voz alta sigue en letra de imprenta: para eso se hizo la app.
  - [x] FLIP 7: el turquesa de la caja, el crema de las cartas, amarillo, rojo y azul oscuro. Cada número lleva el color de su carta (sacados de las fotos de Ángela) y los modificadores van en naranja.
  - [x] Sin copiar: ni el logo, ni los dibujos, ni las cartas ni el tablero de ninguno de los dos. Son colores, formas y letra propios. TORITO sigue con el cielo de la app: no hay fotos suyas.
- [x] Una pista debajo del papelito de BLEFF (Ángela, 19/12: «una pista muy corta que diga: si es una palabra corta, hacé que escribís para que nadie te tome el tiempo ;) o algo así»). Quedó: «Si es corta, hacé que seguís escribiendo: que nadie te tome el tiempo ;)».
- [x] La app toma el idioma del navegador (Ángela, 19/12). Antes quedaba fijo el de la primera visita. Ahora sigue al navegador (el primero de sus idiomas que la app hable; si no habla ninguno, castellano) hasta que alguien toca EN o ES en ese dispositivo, y ahí queda el elegido.

## Después del Torneo I, jugado el 20/12

Se jugó con cuatro personas y cuatro juegos; ganó Ant. Todo lo que contó Ángela, con su audio entero: [docs/TORNEO_I_2026-12-20.md](docs/TORNEO_I_2026-12-20.md). BLEFF se jugó con la app y «salió bárbaro». Lo que anotó para la app:

- [x] Igualar la escritura (20/12, backend versión 10). «Me gustaría que todas las oraciones empiecen con mayúscula. Mejor saquemos puntos, después vemos cómo queda. Si hay un punto en el final, saquémoslo.» Lo que se entrega se guarda con mayúscula al principio y sin punto al final; también la definición de la tarjeta, para que no se distinga de las demás.
- [x] Que quien coordina no invente una definición (20/12). «No quiero hacer eso, porque para mí tiene una ventaja agregar una palabra sabiendo la definición verdadera. Que no invente el coordinador.» La variante quedó apagada.
- [x] El puntaje desalineado para quien creó la sala (20/12): los puntos van últimos en cada fila, y en la sala de espera las flechas de todas las filas quedan en línea.
- [x] Votar en orden y en voz alta (20/12, backend versión 11). «Las votaciones tienen que ser en el orden que se está. Votarse a sí mismo es una estrategia. No quiero que el juego se adapte a la aplicación, sino al revés.» Vota de a uno, desde quien sigue a quien coordina; cada teléfono dice a quién le toca y muestra cada voto apenas se hace; un voto dicho no se cambia; quien coordina puede saltear a alguien.
- [x] La palabra primero (20/12, versión 11; Ángela: «si la palabra primero re va así»). Quien coordina carga solo la palabra y arranca; copia la definición de la tarjeta mientras los demás ya escriben. El recuadro para escribir antes de que llegue la palabra quedó sin hacer: «tal vez si la palabra va primero no sé si pasa tanto tiempo».
- [x] Revisar y leer en una sola pantalla (20/12, backend versión 12; Ángela: «sí, hacé esa pantalla»). Quien coordina ve una lista con lo que entregó cada uno y la definición de la tarjeta, con la pregunta «¿Alguien escribió la verdadera?» arriba; la que acertó se marca, queda con «No se lee» y no se numera. Su duda del reglamento («¿cómo le decís a esa persona que escribió la correcta?») la contesta la nota 1: se aparta, gana 3 puntos automáticamente, no vota, y se lee al final. Por eso ahora todos los teléfonos dicen quién acertó al abrirse la votación.
- [x] Capturas de cada paso, antes y después, para que Ángela no tenga que probar (20/12): una página en `.data/qa/index.html`, que git ignora.
- [ ] **Para charlar:** animaciones.
- [ ] **Registro de todos los puntajes** (Ángela, 20/12: «me gustaría tener registro de todos los puntajes; por suerte tengo todos; los próximos son en la app»). Próximos encuentros: el 2 de enero y, tal vez, el 17. Para el 2 de enero la app tiene que poder guardar cómo salió cada juego de una edición.
- [ ] **Para charlar:** que la partida de BLEFF no se pierda. «No se debe haber guardado en la aplicación, ¿no?» Hoy la sala guarda solo los puntos, y mientras existe.
- [ ] **Para el torneo en la app:** que cada uno tenga un color en cada edición (en esta, Ant rojo, Aylo verde, Yani violeta, Aldi azul), y que los tiempos reales entren en el plan: cuatro juegos llevaron casi cinco horas.

## El anotador de TORITO, para el portfolio (22/12)

Ángela: «Quiero que te leas las reglas del Torito y, así como hicimos con el Bleff, personalicemos el anotador de Torito. Si tenés que mejorar como hiciste con el Flip 7, hacelo; anotar sabiendo que solo se suma 100, 90, 80, 70, 60 y 50; los colores, los animales. Intentá hacer un buen anotador, que lo necesito para el portfolio, para mandarle CV a Neptuno Games. También dejame fotos, así adjunto esas fotos.»

- [x] El anotador propio (22/12), rehecho ese mismo día. La primera versión les hacía elegir un animal a todos, y estaba mal. Ángela: «Solo hay que sumar uno. Uno solo es el que suma, el que gana el torito. De última hay que decir quién tiene el espantapájaros. Tiene que ser algo más sencillo y más lindo. Y el ejemplo ponelo que se juega a 300 puntos, que es el oficial. Hay cosas raras de padding, está todo medio apretado. El diseño de fondo está bien.» Quedó en tres toques: quién agarró el torito, con qué animal (toro 100, conejo 90, chancho 80, oveja 70, gata 60, ratón 50) y, si se quiere, quién se quedó con el espantapájaros. Se juega a 300 y la mesa puede cambiarlo. [docs/ANOTADOR.md](docs/ANOTADOR.md).
- [x] Las reglas: Claude no tiene el manual. No está escrito en la web, y en las fotos están la caja, las fichas y las cartas. Se usó lo que dijo Ángela y las cartas; la descripción de una tienda llevó al error de la primera versión.
- [x] El espantapájaros (22/12). Ángela: «Me gustó mucho, mucho, mucho más esto. Lo del espantapájaros es así: yo tengo el espantapájaros, agarré el torito rojo, y no sumo puntos. Y el espantapájaros pasa para el que no lo agarró. En el momento donde preguntás quién agarró el torito y ponés a alguien que tiene el espantapájaros, no suma: pasás a la siguiente, de que alguien agarre el espantapájaros. ¿Podés hacer un emoji de espantapájaros o algo parecido?» Quedó así: el anotador recuerda quién lo tiene y lo dice en su botón; si esa persona agarra el torito, saltea el animal y la ronda va en cero. El espantapájaros es un dibujo propio.
- [x] Sin copiar el logo, las ilustraciones ni las cartas de Neptuno: los animales son pictogramas comunes.
- [x] Las fotos para adjuntar: en `.data/portfolio/torito/`, que git ignora. Siete pantallas en un teléfono y una lámina con cuatro juntas, con el ejemplo a 300. Los nombres son inventados.

## Una muestra: La Campaña del Peón, jugada en el celular (28/12)

Pedido de Ángela: pasar a la web un juego para una persona, de tirar dados y anotar, para mostrárselo a su editorial. Lo hizo Claude desde la sesión del portfolio, con su permiso.

- [x] Las reglas en un solo lugar, sin pantalla: `src/domain/pawn.ts`. El dado dice cómo y cuánto se mueve el peón; se junta lo que se pisa; volver a pisar se paga, cinco veces por hoja; hay que liberar a la pieza enjaulada y llegar a la salida. Una hoja es solo datos (`PawnLevel`): sumar otra es cargar un archivo.
- [x] Veintiséis pruebas, una por regla (`tests/pawn.test.mjs`), con tableros inventados.
- [x] La pantalla, en `#/peon` (`src/screens/Pawn.tsx`): el juego tira los dados, solo ofrece las jugadas que se pueden hacer, lleva las vidas, las monedas y el reloj, y guarda la partida y la mejor marca en el dispositivo. En español y en inglés. Los dibujos son propios.
- [x] No tiene «deshacer», a propósito: es lo que hace que una partida ganada valga.
- [x] Entra entera en la pantalla, sin scrollear: en el celular las partes van apiladas y se juega tocando las flechas; en una pantalla ancha el tablero va a la izquierda y lo demás al costado, con flechas. El tablero ocupa lo que sobra. Probado con partidas automáticas en seis tamaños, de 360 × 560 a 1920 × 950.
- [x] En una batalla y en un cofre el juego se detiene y tira quien juega: primero su dado, después el del rival. Los números ya los resolvió el motor al mover; la pantalla los muestra de a uno y las vidas y monedas esperan al dado.
- [x] Se ve como lo que es: una hoja blanca impresa, jugada con birome. Tablero reglado con las casillas oscuras rayadas, signos propios en tinta negra (`src/screens/PawnArt.tsx`, sin emojis), y en azul todo lo que hace quien juega: cruces, rayas, el recorrido, los números escritos a mano y lo que pasó. Bodoni Moda para lo impreso y Caveat para la birome; tema `peon` en `global.css`.
- [x] Se mueve: el dado es un cubo que salta, rueda y cae en el número (que ya estaba decidido); el peón camina casilla por casilla y la batalla o el cofre se tiran cuando llega; los caminos posibles son flechas de birome a lo largo de todo el recorrido. Con «menos movimiento» en el sistema no hay esperas.
- [x] Nada se corre de lugar cuando cambia un número o se tira el dado: el renglón de qué hacer y el botón tienen lugar fijo.
- [x] Para mostrarla sin subir la hoja: `node scripts/seal-pawn.mjs --hasta AAAA-MM-DD` la cifra en `public/peon/hojas.sealed` y da el link con la llave (`#/peon?llave=…`). Sin la llave la página no muestra nada; pasada la fecha, avisa que la muestra ya no está; `--quitar` la baja. La hoja sigue sin ir a git tal cual.
- [x] Un cartel dice qué es: debajo del título, «versión web de prueba», y la primera vez que alguien entra, un panel «Qué es esto» (una prueba hecha para el autor, que no se vende ni está publicada, con el diseño sin trabajar). Las reglas, en el botón «?».
- [x] **No estaba enlazada desde ninguna ficha hasta el 29/12** (desde ese día la ficha del juego la enlaza, a pedido de Ángela, sin la llave) y **la hoja del juego no está en git**: vive en `.data/peon/`, con las reglas escritas y las dudas (`.data/peon/REGLAS.md`). Publicada el 28/12 con la hoja sellada: sin la llave del link la página dice que no hay ninguna hoja. Es contenido de la editorial.
- [x] Revisada el 28/12 por la sesión de Volkoteca, que encontró tres fallas, ya arregladas y con prueba donde se puede: «Empezar de nuevo» con el dado en el aire traía de vuelta la partida anterior; un movimiento cobraba una vida donde la regla dice que el camino se cierra (ahora el peón se detiene antes); y no se ofrecía una dirección cuando la moneda para pagar una casilla usada se juntaba en ese mismo movimiento.
- [x] Con su doc, [docs/PEON.md](docs/PEON.md), y su fila en [docs/TITULOS.md](docs/TITULOS.md).

Lo que falta decidir está en «Cosas por cerrar». Ver [docs/PEON.md](docs/PEON.md).

## El anotador de MUNCHKIN (29/12)

Pedido de Ángela el 28/12 para su mesa: reemplaza las fichas con las que lleva el nivel y el equipo en su juego favorito. Lo hizo Claude desde la sesión del portfolio, con su permiso. Ver [docs/MUNCHKIN.md](docs/MUNCHKIN.md).

- [x] Las cuentas en un solo lugar, sin pantalla: `src/domain/levels.ts`, con nueve pruebas (`tests/levels.test.mjs`). Las reglas del juego están en `LEVEL_RULES`.
- [x] La pantalla, en `#/anotador/munchkin` (`src/screens/Levels.tsx`): la fuerza en media pantalla, el nivel y el equipo al lado con el número al centro y «+» y «−» uno sobre otro al costado, el género a un toque, «Morí» con deshacer, el sello al ganar y un menú con partida nueva e idioma. En español y en inglés. Guarda en el dispositivo y no deja que la pantalla se apague.
- [x] Con los colores de sus fichas: el nivel en rojo o azul según el género, el equipo en dorado, sobre pergamino y tinta. Sin el arte ni las cartas del juego.
- [x] Lleva el nombre del juego y se abre desde su ficha, como los otros anotadores (decisión de Ángela al probarlo, 29/12; antes se llamaba «Contador de niveles»). Con un aviso de marca al pie del menú.
- [x] Leída la política de la editorial del juego para lo que hacen los fans: no permite apps para celular con sus marcas. Está contado en el doc, en «El nombre y la editorial».
- [x] La ficha de La Campaña del Peón también enlaza su muestra, a pedido de Ángela, para acordarse de que existe: sin la llave la página dice que no hay ninguna hoja.
- [x] Acostado y parado, sin que nada se corra cuando cambia un número. Medido en diez tamaños y en los dos idiomas.
- [x] Con su doc y sus filas en [docs/TITULOS.md](docs/TITULOS.md).
- [x] Las cuatro reglas que Claude había escrito de memoria, confirmadas por Ángela el 29/12.
- [ ] **Ángela:** probar la mesa con teléfonos de verdad.
- [x] La mesa, sin código de sala, como la pensó Ángela: una sola, a la que se entra con el nombre, hasta seis. La tira de abajo muestra la fuerza de los demás y cuánto suman juntos; un toque suma la de quien ayuda; al llegar alguien a 10 lo ven todos, con confeti, y cualquiera empieza una partida nueva. Backend en `apps-script/Table.gs`, sin clave y sin tocar BLEFF; quince pruebas y una partida de tres teléfonos simulados contra el backend local.
- [x] **La mesa, publicada el 1/1/2027** (backend, versión 13), a pedido de Ángela: «publicá el backend», para mostrársela a su hermana. Probada antes en una dirección temporal y después en vivo: las verificaciones de la colección, una mesa de BLEFF de cuatro, y la mesa de MUNCHKIN con seis jugadores inventados mandando sus números a la vez (dieciocho envíos, ninguno perdido; el más lento, 3,1 segundos en la dirección temporal y 2,7 en vivo). En el sitio publicado, dos teléfonos simulados se vieron entre sí, con la app de antes del arreglo del envío. Volver atrás: `npm run backend:release -- promote 12`.
- [x] **Un envío que se perdía no se repetía** (lo encontró la sesión de Volkoteca al revisarlo, 1/1/2027; arreglado ese día, después de publicar la mesa, como pidió Ángela). Ahora un pedido sin respuesta se manda de nuevo, hasta tres veces, como en BLEFF; y si los tres se pierden, cada vez que el teléfono mira la mesa compara lo que la mesa muestra con lo que él cuenta, y lo manda si no coincide. Probado en navegador, sobre una copia local: con tres intentos perdidos, el otro teléfono ve el número nuevo sin que nadie toque nada. **En el sitio publicado, con la app ya arreglada, la mesa no se recorrió:** había una persona de verdad sentada y no se le sumaron jugadores de prueba.
- [x] **Un cartel de «Qué es esto»,** como el de La Campaña del Peón (Ángela, 1/1/2027: «¿no podemos hacer un cartel a lo campaña del peón?»). La primera vez que alguien abre el anotador, antes de nada: qué es, que hace falta el juego, de quién es la marca y que no es oficial. **Propuesta de texto,** armada con el aviso que ya estaba al pie del menú. Entra sin desplazarse en 568 × 260. El cartel no cambia lo que dice la política de la editorial: evita que se confunda con algo oficial.
- [x] Confeti al ganar, en todos los que tienen un momento de ganar: FLIP 7, TORITO, MUNCHKIN y La Campaña del Peón (`src/components/Confetti.tsx`). BLEFF no lo tiene: no hay un momento en que alguien gana; ver [docs/ANOTADOR.md](docs/ANOTADOR.md).
- [x] Llegar a 10 sin querer se deshace bajando a 9.
- [x] Publicado el 1/1/2027, sin la mesa. Ángela pidió que la sesión de Volkoteca lo revisara y dijo «si es así, subilo». La revisión: lint, las 203 pruebas, y en navegador los anotadores (36 de 36), BLEFF (44 de 44) y este anotador solo y con dos teléfonos en la mesa (22 de 22). Lo de la política de la editorial sigue en el doc, en «El nombre y la editorial».

## Lo que comparten las mini apps, en un solo lugar (1/1/2027)

Pedido de Ángela después de la revisión del anotador de MUNCHKIN: «mejorá el código repetido», «que viva en un lugar común», «lista de rutas, dale, sí».

- [x] **`src/live/`:** lo que comparte toda mini app que se juega con varios teléfonos. El ritmo de las preguntas al backend (`pace.ts`), mandar de nuevo lo que no tuvo respuesta (`again.ts`), lo que se guarda en el dispositivo y el nombre de quien juega (`kept.ts`), la pantalla que no se apaga (`useAwake.ts`) y preguntar una y otra vez mientras se mira la página (`usePolling.ts`). BLEFF y la mesa de MUNCHKIN usan lo mismo; antes estaba escrito dos veces, y la mesa lo tomaba de archivos de BLEFF.
- [x] Las claves con que cada teléfono guarda su sala y su nombre no cambiaron: quien tenía una partida o un nombre guardado los conserva.
- [x] De paso, la mesa de MUNCHKIN ganó lo que BLEFF ya hacía: después de un rato sin novedades, un toque en la pantalla vuelve a preguntar enseguida.
- [x] Las reglas de texto de BLEFF quedaron en `src/bleff/text.ts` (antes compartían archivo con el ritmo).
- [x] **Lista de rutas** en `src/main.tsx`: cada mini app es un renglón (su dirección y su página). Sumar una es sumar un renglón.
- [x] Cuatro pruebas nuevas (`tests/live.test.mjs`); 207 en total. En navegador, sobre esta versión: MUNCHKIN 27 de 27, anotadores 36 de 36, BLEFF con cuatro teléfonos 44 de 44 (local y publicado).
- [x] El ritmo lento, que es lo que se movió de lugar, probado con el reloj adelantado sobre una copia local: BLEFF pregunta cada dos segundos, cada cuatro a los cuatro minutos sin novedades, cada quince a los diecisiete, deja de preguntar a la hora y vuelve al primer toque; la mesa de MUNCHKIN, igual, nunca más seguido que cada cuatro. Once comprobaciones.
- [x] **Para volver atrás:** la app, deshaciendo el commit `2b25a59` (el anterior, `ab03d7f`, es el que se jugó bien); el backend, `npm run backend:release -- promote 12`, que saca la mesa.
- [ ] **Pasado para después del 2/1:** las ayudas gemelas del backend (`Bleff.gs` y `Table.gs`: texto, números al azar, candado, rechazo). Juntarlas pide publicar otra vez el backend que usa BLEFF, y BLEFF se juega el 2/1; no cambia nada que se vea.
- [ ] **Sin pedir todavía:** `Levels.tsx`, `Bleff.tsx` y `Pawn.tsx` hacen mucho en un solo componente (la página, sus paneles y su sincronización). Ángela no lo pidió el 1/1; queda como propuesta.

## El torneo en la app (1/1/2027)

Pedido de Ángela del 1/1, con su informe y lo que contestó en [docs/TORNEO_APP.md](docs/TORNEO_APP.md). Tres tandas; va en la rama `torneo` y se publica al unirla a `main`.

**Primera tanda: cargar a mano, la tabla y el historial.**

- [x] Las tres pestañas en la planilla, vacías: `People`, `Events`, `Plays` (`npm run sheets -- add-tournament-tabs`, con copia antes; la colección se lee igual).
- [x] El backend: leer el torneo sin clave (`getTournament`) y guardar personas, ediciones y partidas con la clave. Publicado, versión 14.
- [x] Un guardado que llega dos veces agrega una sola fila: una partida no puede contar dos veces.
- [x] Las personas, cada una con su id (`P1`…), su nombre (se corrige después) y su color.
- [x] Las ediciones: nombre, día, quiénes juegan, el color de cada una en esa edición, los juegos en orden con su disciplina, abierta o cerrada.
- [x] Cargar una partida a mano: con puntajes, o solo con puestos; los puestos y los puntos de torneo se proponen solos y se corrigen encima. Corregir y anular una partida.
- [x] La tabla de cada edición, calculada de sus partidas.
- [x] El historial de partidas en la ficha de cada juego.
- [x] Una entrada al torneo desde la colección: el trofeo de la barra de abajo. **Propuesta de lugar:** en el encabezado no entraba en un teléfono de 360.
- [x] Los títulos de pestaña de las páginas nuevas, como propuesta, en [docs/TITULOS.md](docs/TITULOS.md).
- [x] Una edición con partidas no se puede borrar: pide anularlas primero (si no, sus partidas quedaban sueltas, contando para una edición que no se puede abrir).
- [x] Una página del torneo abierta vuelve a leer sola, cada un minuto mientras está a la vista: quien mira la tabla desde su teléfono ve lo que se va cargando.
- [x] Probado: 244 pruebas; el Torneo I cargado por pantalla en una copia local da 14,5, 10, 9,5 y 6; seis personas en una mesa; 58 de 58 en navegador. El detalle, en el doc.
- [ ] **Sin pedir todavía:** traer de vuelta desde la pantalla una partida anulada o una edición borrada. Hoy quedan en la planilla y no hay cómo reactivarlas; una partida se carga de nuevo.
- [ ] **Ángela:** cargar el Torneo I. Dijo que lo carga ella («el torneo 1 lo cargo yo»). Los datos están en [docs/TORNEO_I_2026-12-20.md](docs/TORNEO_I_2026-12-20.md).
- [ ] **Ángela:** probarlo en su teléfono. No se probó en un teléfono de verdad.

**Segunda tanda, para el 2/1: «Sumar al torneo» desde los anotadores.**

- [x] En el anotador de FLIP 7 y en el de TORITO, con una edición abierta y la clave en el teléfono, el botón «Sumar al torneo»: abre el formulario de una partida ya completo (el juego, la edición, lo que sacó cada una), para revisar y guardar. La hoja del anotador queda guardada con la partida.
- [x] Los nombres del anotador se emparejan solos con las personas de la edición; por los que no coinciden pregunta «¿Quién es quién?».
- [x] Lo mismo desde BLEFF, en el teléfono de quien creó la sala, con los puntos que la sala muestra.
- [x] La misma partida no se suma dos veces: sumarla de nuevo la corrige. Una anulada que se suma de nuevo vuelve a contar; una segunda partida de BLEFF en la misma sala se suma aparte (los dos, arreglados el 1/1 después de una revisión; 30 de 30 en navegador).
- [x] Probado en navegador, sobre una copia local: 26 de 26, y lo anterior otra vez (58, 36 y 44). No hizo falta publicar el backend de nuevo.
- [x] **Publicada el 1/1/2027** (la unión, `26f0e8e`; para volver atrás solo esta tanda, `git revert -m 1 26f0e8e`). En el sitio publicado BLEFF y los anotadores siguen andando (44 de 44, 36 de 36). El botón no se vio ahí: aparece solo con una edición abierta, y la planilla todavía no tiene ninguna.
- [ ] **Ángela:** probarlo en su teléfono antes de que llegue la gente el 2/1: sumar una partida de prueba desde un anotador y anularla. **Si algo falla ese día, todo se puede cargar a mano** desde la edición.
- [x] Mostrar en la ficha cómo fue una partida sumada desde un anotador (1/1, a la noche): sus rondas van como el detalle de la partida. Ver «Ajustes del 1/1 a la noche», abajo.
- [ ] **Sin pedir todavía:** que «Terminar la partida» de BLEFF avise, a quien tiene la clave y una edición abierta, que los puntos se van a perder si no los sumó. Hoy hay que sumar antes de terminar.

**Ajustes del 1/1 a la noche.** Pedidos de Ángela después de probarlo; sus palabras, en [docs/TORNEO_APP.md](docs/TORNEO_APP.md), «Los ajustes del 1/1 a la noche».

- [x] Los colores son los de las fichas de un juego: entran negro y blanco, sale el turquesa («el celeste del Wingspan es azul: no inventemos»). Once: rojo, naranja, amarillo, verde, azul, violeta, rosa, marrón, negro, blanco y gris. Se revisaron HUES AND CUES, Catan, Carcassonne, Ticket to Ride y Wingspan: ningún color de sus fichas queda afuera. **No verificado:** la lista completa de los diez de HUES AND CUES; su reglamento nombra seis.
- [x] Cada persona puede tener un segundo color. **Cómo lo entendió Claude:** es el que lleva cuando el suyo no está en el juego o ya lo tiene otra persona; al sentarse en una edición con su color ocupado, toma el segundo. Si Ángela quería otra cosa (los dos colores siempre a la vista, por ejemplo), se cambia.
- [x] El color se elige de la lista entera, con su nombre al lado, también en la edición (antes un toque pasaba al color siguiente, y no se notaba que se podía elegir).
- [x] Cada edición tiene su id: `T1`, `T2`… Es el número del torneo; se propone al armarla (el siguiente), se puede escribir otro, y no cambia más. El nombre sí se cambia. Un número no se usa dos veces, tampoco el de una edición borrada: una edición de prueba conviene hacerla con un número alto (`T99`).
- [x] El detalle de una partida: una línea por ronda o por cosa que cuenta el juego, y un valor por persona. El resultado de cada una es la suma de sus líneas. Se ve plegado debajo de cada partida, en la edición y en la ficha.
- [x] Wingspan abre con las seis líneas de su hoja. Un juego sin hoja conocida arranca con «Ronda 1» y las líneas se nombran a mano. La partida siguiente de un juego arranca con las líneas de la última cargada a mano (si a Wingspan se le sumó «Néctar», sigue estando); las rondas que mandó un anotador no cuentan para eso. **No verificado:** los nombres de las líneas de Wingspan en la edición en castellano (son una propuesta, y se pueden escribir encima). **Sin hoja propia:** 5 TORRES (no se consiguió el reglamento oficial), TORITO y FLIP 7 (son por rondas) y BLEFF (la sala solo guarda los puntos).
- [x] FLIP 7 y TORITO mandan sus rondas como detalle al sumarse al torneo; TORITO, con el animal de cada ronda.
- [x] La planilla: una columna nueva, `color2`, en `People` (`npm run sheets -- add-tournament-tabs`, que ahora también agrega una columna que falta, con copia antes). El backend, versión 15.
- [x] Probado: 256 pruebas; en navegador sobre una copia local, 88 de 88 y 35 de 35; las verificaciones del backend en la dirección temporal y en el vivo; en el sitio publicado, solo mirando, 10 de 10, y los anotadores y BLEFF como antes (36 y 44).
- [x] **«Búsqueda de patitos» es el juego 115 de la colección** (2/1, «ya publicá todo»): agregado con el comando, con copia antes; «reads back the same» y `sheets -- check` sin avisos (115 juegos, 331 opciones). Nombre como ella lo escribió, hasta 6 personas, Dexterity, Competitive, Objects, Sports, 2027, y ella como diseñadora. Lo demás quedó vacío para que lo complete desde la app.
- [x] **La etiqueta de los juegos que inventa ella: «Volkoteca Originals», en rojo** (2/1). Es una editorial de la lista `publisher`: editorial original y local del juego. La regla quedó escrita en [docs/MANUAL_BOARDGAMES.md](docs/MANUAL_BOARDGAMES.md), sección 9. Hoy no hay forma de renombrar una opción (dijo «por ahora»): si cambia de nombre, hace falta un comando nuevo.
- [x] **Un juego sin caja es una cajita parada** (2/1: «ok lo del figurine pero entonces hagamos una cajita chiquita y que la diferencia sea que es chiquita pero vertical»): un juego que es solo objetos (Format: Objects) y no tiene medidas de caja se dibuja como una caja chica (110 × 70 × 70 mm) siempre parada, en la 3D y en el estante. Hoy es solo «Búsqueda de patitos». Si Ángela le carga medidas, pasa a ser una caja como las demás.
- [x] **Cada caja, de un solo color** (2/1: «no entiendo el color secundario de la caja, prefiero por el momento que tengan un color y de última que el secundario sea una especie de sombra del primario»): la franja es un tono más oscuro del color de la caja, en la 3D y en el estante. El dato «Caja: segundo color» sigue en la planilla y en el formulario, sin dibujarse.
- [x] **Girar la biblioteca 3D con un dedo** (2/1): en el teléfono, un dedo que se apoya fuera de las cajas (el cielo, la madera) y se arrastra gira la cámara, como el botón derecho del mouse. Sobre una caja no cambió nada: tocar la abre, mantener la agarra y, con la cámara cerca, arrastrar la desliza. Probado en un teléfono simulado, 26 de 26 en la copia local (con la clave) y 21 de 21 en el sitio publicado. **No probado en un teléfono de verdad.**
- [x] **«Más filtros»: toda la colección se puede filtrar** (2/1: «en mi Notion básicamente podía filtrar por todas las características, quiero lo mismo, incluso quién tiene mis juegos»): debajo de los filtros de siempre, los otros 21 campos de la colección, cada uno plegado: quién lo tiene ahora (con «En casa»), de quién es, edad, puntaje, rejugabilidad, mejor cantidad, si lo jugó completo, manual, companion app, e-game, cómo se gana, formato, mecánicas, tema, autoría, año, las tres editoriales, Spiel des Jahres y extras. Cada opción dice cuántos juegos la tienen; «Sin cargar» es una opción aparte de `-`; una lista larga se achica escribiendo. **Quedaron afuera:** los que el panel ya pregunta arriba (jugadores, minutos, complejidad, tipo, modo, light, intenso), el nombre original y el de la app (los cubre la búsqueda o no sirven para elegir) y las medidas y colores de la caja. Probado: 15 de 15 en la copia local y en el sitio publicado.
- **Las cajas y el apilado de la 3D, más reales** (2/1: «quiero que mejoremos las cajas 3D, que se vean mejores, y charlemos cómo mejorar el apilado, más real… proponé 5 mejoras como mínimo»; después: «a las propuestas de las cajas todas me encantan, hacé todas… armá plan y hacé todas», y sobre sacar de abajo: «exacto, tu propuesta me va»). El plan, una mejora por vez, cada una probada antes de subir. Antes de empezar se hizo una copia de la planilla. Ninguna guarda nada nuevo: la planilla y el backend no cambian.
  - [x] **1. Apoyo de verdad.** Una caja que se suelta tiene que quedar con su centro sobre algo; si cuelga de una esquina, se corre lo justo hasta apoyarse. Vale al soltar con la mano: lo que ya estaba acomodado no se mueve al abrir (de 115 cajas, 3 estaban apoyadas en menos de la mitad; siguen donde las dejó).
  - [x] **2. Sacar de abajo levanta la pila.** Agarrar una caja que tiene otras encima se lleva la pila desde ahí para arriba, como una sola pieza; cada caja conserva su lugar en la pila. Una pila en la mano no se gira. Probado arrastrando con mouse en la copia local: una pila de cuatro se mudó entera.
  - [x] **3. Profundidad.** Cada caja se apoya a su fondo de verdad: sobre un estante, cerca del borde de adelante y apenas metida (cada una lo suyo); sobre otra caja, centrada en ella, o con los frentes al ras si es más profunda; una más profunda que el estante va contra el fondo y sobresale adelante. Sale de dónde están las cajas: no se guarda nada.
  - [x] **4. Cajas con volumen.** Bordes apenas redondeados, la sombra que cada caja deja sobre lo que la sostiene, y una línea fina donde termina la tapa (en las cajas acostadas de 30 mm o más). El cartón ya era mate.
  - [x] **5. Imperfección.** Cada caja girada menos de un grado y medio, cada una para su lado, siempre igual para la misma caja.
  - [x] **6. Caída con peso.** Lo que se suelta desde arriba cae a su lugar y rebota apenas; lo que se suelta desde abajo se desliza como antes. Con «reducir movimiento» en el dispositivo, no rebota.
  - [x] **7. La tapa con el nombre.** Una caja acostada lleva su ícono y su nombre también arriba, para cuando se mira la biblioteca desde arriba.
  - Probado las siete: 274 pruebas (el apoyo, la pila y la profundidad tienen las suyas); en la copia local, la 3D con dedos 26 de 26 (con la clave), con mouse 5 de 5, y una pila arrastrada de abajo 3 de 3; capturas de frente y desde arriba, de día y de noche. **No probado en un teléfono de verdad,** y no se midió si la 3D va igual de fluida en un teléfono viejo: cada caja tiene ahora más para dibujar (bordes, sombra, línea de la tapa).
- [x] Una línea del detalle puede restar (2/1): marcada «Resta», descuenta lo que se escribe en ella, con o sin signo menos. Era el pendiente del teclado de números del iPhone, que no tiene ese signo. Se guarda como valor negativo, y la línea lleva anotado que resta (`minus`): una pila de derribo que no le sacó nada a nadie sigue restando al abrir la partida de nuevo y en la siguiente. Nada cambió en la planilla ni en el backend. **No probado en un teléfono de verdad.**

**Ajustes del 2/1.** Sus palabras, en [docs/TORNEO_APP.md](docs/TORNEO_APP.md), «Los ajustes del 2/1».

- [x] El mes de cada torneo a la vista («es importante que el torneo aparezca el mes que se hizo»): las ediciones se listan bajo su mes («Enero 2027», «Diciembre 2026»), el día se lee con el mes en letras («20 dic 2026») y la cabecera de una edición lo escribe entero («20 de diciembre de 2026»). Sale de la fecha de la edición: no hubo que tocar la planilla ni el backend.
- [x] Una partida que se pasa a otra edición en el formulario toma el día de esa edición, mientras nadie haya cambiado el día a mano. Sirve para simular hoy en el anotador una partida del Torneo I y sumarla con su fecha.
- [x] Contestado, sin cambiar nada: una partida se carga solo con puestos y después se corrige para sumarle puntajes o detalle; se corrige con la clave cuando sea, también con la edición cerrada; TORITO va o desde el anotador o a mano con sus rondas como líneas, no las dos cosas (serían dos partidas).
- [x] Probado: 257 pruebas; en navegador sobre una copia local, 96 de 96 (con los meses; una partida cargada solo con puestos que recibe su detalle después, con la edición cerrada; y el día que sigue a la edición) y «Sumar al torneo» 35 de 35.
- [x] **5 TORRES abre con las cuatro líneas de su reglamento** (2/1, «así como hiciste con el Wingspan, usando el reglamento»): del reglamento oficial del link de la colección (Deep Print Games, v1.0): «Sin remate (×1)», «Con remate (×2)», «Principal (+1)» y «Derribo (1+2+3…)», esta última ya marcada como línea que resta. Son nombres cortos, para leerse enteros en el campo de un teléfono; en castellano son una propuesta (no se vio el reglamento de la edición de Maldito Games).
- [x] **Acercar y alejar la biblioteca 3D con dos dedos** (2/1, «como en cualquier mapa»): hasta seis veces más cerca, alrededor de lo que está bajo los dedos; con la cámara cerca, un dedo la desliza. Tocar una caja sigue abriendo su ficha y mantenerla apretada, agarrándola; si con una caja agarrada se apoya un segundo dedo, la caja vuelve a su lugar y los dos dedos acercan: dos dedos nunca mueven una caja (probado con la clave en la copia local: el acomodo guardado queda igual). «De frente» también vuelve a la biblioteca entera. En un teléfono la ayuda de abajo ahora habla de dedos (antes no se mostraba). Probado en un teléfono simulado, 21 de 21 en la copia local (con la clave) y 16 de 16 en el sitio publicado (sin clave, solo mirando); con el mouse todo sigue igual, 5 de 5. **No probado en un teléfono de verdad.**
- [x] El id queda con mayúscula, `T1`, como `P1` y `M1` (2/1: «ah ok la mayus si es igual pa todos»). No se tocó nada.

**Para volver atrás solo los ajustes del 1/1 a la noche:** la app y el backend van juntos (`git revert -m 1 048bcde` y subir, y `npm run backend:release -- promote 14`), **y solo mientras no haya ninguna edición cargada.** El backend anterior no sabe leer una edición `T1` y la app anterior no la sabe abrir: con una edición ya cargada no se vuelve atrás, se arregla hacia adelante. La columna `color2` puede quedar: el backend anterior no la mira.

**El torneo, más (2/1 a la noche).** Ángela: «me encantan todos esos detalles del torneo, ponelo todo, y también abramos una sección de estadísticas totales de todos los torneos»; «quiero un botón para sacar de las estadísticas generales al P1, que soy yo… solo para tener a mano si no quiero que aparezca que gané todo»; y de la captura del torneo en la compu: «se veía todo en una columna y no aprovechaba el ancho, tiene que ser responsive».

- [x] **«Cómo se fue dando»,** plegado debajo de la tabla de cada edición: el gráfico de los puntos juego por juego (los íconos de los juegos abajo, una línea por persona con su color) y lo que se puede decir de la edición: quién ganó cada juego, quién ganó más, si alguien fue primera de punta a punta o cuántas veces cambió la punta, el juego más parejo, la mayor diferencia, la remontada, los récords (un puntaje mejor que todos los anteriores de ese juego), el puesto promedio de cada una y cómo quedó cada una contra la edición anterior. Lo que no pasó, o necesita algo que no se anotó, no se muestra.
- [x] **Estadísticas de todos los torneos** (`#/torneo/estadisticas`, desde el inicio del torneo): cada persona con sus puntos de torneo, ediciones jugadas y ganadas, juegos ganados, podios, puesto promedio y mejor racha; los puntos edición por edición (con dos ediciones o más); el mano a mano de cada par; quién es mejor en cada disciplina; el mejor puntaje de cada juego; y los juegos más jugados. **Qué cuenta:** las partidas de las ediciones, abiertas o cerradas; una partida suelta no. Una edición abierta todavía no la ganó nadie.
- [x] **Sacar a quien lleva el torneo (la persona `P1`) de las estadísticas:** un botón al pie de esa página, solo con la clave. **Cómo lo entendió Claude:** vale para ese dispositivo (lo recuerda) y no para el de las demás; ella deja de aparecer en todas las listas, y las demás conservan los puntos y los puestos que tuvieron (nadie sube por eso). Si quería otra cosa (que valga para todas, o que las demás se reordenen), se cambia.
- [x] **En la compu el torneo usa el ancho:** el inicio, cada edición y las estadísticas van en dos columnas desde 900 px; los formularios siguen angostos. En el teléfono, una columna como antes.
- [x] Probado: 271 pruebas (las cuentas, con el Torneo I y una segunda edición inventada: empates, partidas solo con puestos, una sola partida, gente que no estuvo en la edición anterior); el torneo en navegador 119 de 119, con todo esto; «Sumar al torneo» y los anotadores como antes.
- [x] **Las ideas que habían quedado afuera, hechas** (2/1, ver abajo): por persona, su ficha; rachas de podios; el juego más reñido de la historia; a quién le gana más y quién le gana más; premios del año; comparar dos personas; filtrar las estadísticas por año o por disciplina.

**Todo lo que se podía sumar a las dos estadísticas (2/1, de madrugada).** Ángela: «sí, sumá todo lo que se puede sumar a ambas estadísticas y agregá más si podés»; «el gráfico tiene que empezar las líneas en el 0,0 porfa, me hace mal que empiecen flotando»; «por ahora está bien el botón, me hubiera gustado que lo hagas más discreto: hacelo más discreto».

- [x] **Los gráficos salen del cero:** las líneas de todas arrancan juntas en 0, antes del primer juego (o de la primera edición), en el de cada edición y en el de todas.
- [x] **En «Cómo se fue dando» de cada edición, además de lo que había:** por cuánto ganó quien ganó (o que la punta se compartió); la sorpresa (quien ganó un juego viniendo más abajo en la tabla); la más regular (la que menos se movió de puesto entre juegos); quiénes estuvieron siempre en el podio; el mejor y el peor juego de cada una; qué parte de los puntos posibles se llevó cada una; y, si una disciplina tuvo dos juegos o más, quién la ganó. Como antes, lo que no pasó no se muestra.
- [x] **En las estadísticas de todos los torneos, además de lo que había:** mirar un solo año o una sola disciplina (aparecen cuando hay más de uno); **«Cada una, de cerca»,** una ficha plegada por persona: cuántos juegos gana de cada cien, puntos por edición, su disciplina, su juego, a quién le gana más y quién le gana más, su mejor racha de podios seguidos y si nunca salió última; **«Comparar»,** dos personas lado a lado (puntos, juegos y ediciones ganadas, puesto promedio y su mano a mano); **«Premios de cada año»:** campeona del año, quien ganó más juegos, el mejor puesto promedio (con tres juegos o más) y la que más estuvo; y **«Para el recuerdo»:** el juego más reñido, la mayor paliza, la mejor edición de alguien y la edición más pareja.
- [x] **El botón para sacarse, discreto:** ya no es un botón con texto al pie; es un ojito gris, chico, al lado de los filtros, que solo aparece con la clave. Tampoco queda el cartel que decía que alguien no se mostraba: si está apagada, simplemente no figura. Sigue valiendo solo para ese dispositivo. Donde ella ya está apagada, el ojito sigue a la vista aunque no esté la clave, para que siempre se pueda volver a mostrar.
- [x] Probado: 277 pruebas; el torneo en navegador 123 de 123 (las líneas desde el cero, los filtros de año y disciplina, las secciones nuevas, el tamaño del ojito), «Sumar al torneo» 35 de 35 y los anotadores 36 de 36, en la copia local; mirado en capturas de teléfono y de compu, de día y de noche, y nada queda más ancho que la pantalla.
- [ ] **No se pudo sumar: lo que tarda cada juego.** No se anota a qué hora empieza ni termina una partida, así que no hay de dónde sacarlo. Para tenerlo haría falta guardar la duración al cargar la partida (un campo más, opcional): no se hace sin que Ángela lo pida.

**Para volver atrás lo del 2/1: se arregla hacia adelante.** Deshacer la unión del diseño (`871aa00`) ya no sale limpio: lo que se hizo después (el torneo, la 3D, los filtros de antes) toca los mismos archivos y da conflictos en ocho. Cada cambio posterior sí se puede deshacer solo con `git revert` de su commit (`git log` los nombra uno por uno). El backend vuelve a la versión anterior con `npm run backend:release -- promote 15 "…"`, **solo mientras ninguna edición use la disciplina «Creatividad»:** la versión 15 la rechazaría al guardar esa edición.

**Más tarde esa madrugada del 2/1, mientras armaba el Torneo II.** (Estas notas decían «3/1» por error de Claude: todo esto pasó la madrugada del sábado 2/1.)

- [x] **Una décima disciplina, «Creatividad»** (🎨, después de «Ingenio y comunicación»). Ángela, eligiendo la disciplina de HUES AND CUES: «veo que falta creatividad (dónde pongo el Hues and Cues si no), ¿se te ocurren algunos más?». Hizo falta publicar el backend (versión 16), que valida la lista: probado antes en la dirección temporal (todas las verificaciones y una mesa de BLEFF de cuatro), promovido, comparado con la planilla y verificado en vivo; la planilla quedó como estaba. En [docs/TORNEO.md](docs/TORNEO.md) HUES AND CUES figuraba bajo «Ingenio y comunicación» («vocabulario, creatividad y asociación de ideas»): ahora puede ir en cualquiera de las dos. **Otras que Claude le propuso, sin agregar:** cooperación, percepción y observación, deducción, cálculo, físico o deporte (para «Búsqueda de patitos»), negociación. **Contestó (2/1):** «por el momento solo creatividad; físico y deporte es destreza, digamos». No se agrega ninguna más; «Búsqueda de patitos» va en «Destreza y reflejos».
- [x] **Cartógrafos abre su detalle con seis líneas** («necesito anotador para el Cartógrafos al final de la partida, así como hicimos con el Wingspan y el 5 TORRES… anotador pero solo para el torneo, no app especial»): Edicto A, B, C y D, Monedas, y Monstruos, que ya viene marcada como línea que resta. **De dónde sale:** cada estación puntúa dos edictos (primavera A y B, verano B y C, otoño C y D, invierno D y A), 1 punto por moneda y menos 1 por cada casilla vacía pegada a un monstruo; el total es la suma de las cuatro estaciones. Verificado en dos páginas que transcriben el reglamento, no en el oficial: **el link del reglamento guardado en la colección da error 404** (también el de redoblo; los dos son de Buró). Las líneas van por lo que da los puntos, sumando las cuatro estaciones; si las prefiere por estación, se escriben encima. Los nombres en castellano son una propuesta.
- [x] **Contestado, sin construir nada:** LIDERA TU TRIBU se anota por rondas con las líneas de siempre («Ronda 1», «Sumar una línea»); su reglamento no se pudo leer (el link guardado es un video): no verificado. redoblo es la edición de Buró de «Dobro» (grok.): tres rondas, en cada una se ordena a todas por cuántas cartas juntaron y el puesto da los puntos, quien tiene la carta del distraído pierde 1, y gana quien suma más; también va por rondas, sin nada a medida. Fuente: una página que transcribe el reglamento, no el oficial. MUNCHKIN, con su contador; «Búsqueda de patitos», sin detalle.
- [ ] **Para Ángela:** los links de reglamento de Cartógrafos y de redoblo están caídos. Un agente no puede cambiar un juego que ya está: se corrigen desde la ficha, con el lápiz.

**Tercera tanda: lo visual de toda la app.** Ángela, 1/1: «quiero un poco cambiar lo visual porque siento que no me gustó cómo quedó. Haría una mezcla de cómo quedó ahora. Modo azul, espacio, con la prolijidad que usamos en el blef. Siento que lo quiero más sobrio, más moderno. Ahora quedó muy hecho con IA el diseño.»

- [ ] **Se charla antes de tocar nada.** Las pantallas del torneo ya salieron con esa idea (el azul y el cielo de la app, la columna de BLEFF), sin cambiar nada de lo que había. El 1/1 a la noche pidió cinco opciones para elegir; el 2/1 aclaró que las quería ver («quiero ejemplos visuales… no hace falta full implementar pero quiero ver el look and feel»). **Entregadas el 2/1 como capturas,** sin tocar ningún estilo de la app: Observatorio, Bitácora, Planetario, Carta estelar y Día y noche, cada una con las mismas tres pantallas (inicio, ficha de Wingspan, Torneo I). Son páginas sueltas en `.data/looks/` (fuera de git, porque llevan nombres de la colección): `opcion-1.png` a `opcion-5.png`, y `index.html` con las cinco. Las letras de los ejemplos se bajan de Google Fonts; al hacer la elegida, van en el repo como las de ahora. **El 2/1 eligió por dónde seguir:** «me gusta mucho esto de día y noche; me gustó la simpleza de carta estelar y las fuentes y el gráfico también; haceme 5 ejemplos mezclando las 2 y también mostrame cómo quedan las pantallas de estantes y 3D, las 3 vistas». **Entregadas ese día, como capturas:** cinco mezclas (Carta de día y de noche, Titulares finos, Tinta, Cuadriculado, Cielo de día), cada una con el estante, la lista, la biblioteca 3D, la ficha y el torneo, de día y de noche: `.data/looks/mezcla-1.png` a `mezcla-5.png`, y `mezclas.html`. La 3D de las capturas es la biblioteca de verdad, recortada sobre fondo transparente. Sigue sin tocarse ningún estilo de la app. **El 2/1, después de verlas, dijo qué se queda** (sus palabras, en [docs/TORNEO_APP.md](docs/TORNEO_APP.md)):
  - **La base es «Tinta»** (mezcla 3): esa letra, sus pesos y sus colores. **Pestañas de texto,** no píldoras.
  - **El celeste de día** de la mezcla 5 («ese fondo me gusta!!!!!»). **Sin el dorado** como tercer color.
  - **La constelación del inicio es la del día en que estamos:** hay que dibujar las doce del zodíaco y elegir por la fecha (el 2/1, Capricornio). En las capturas está dibujada a mano, aproximada: las doce se dibujan con un catálogo al hacerlo de verdad.
  - **El torneo:** la tabla primero, con los íconos de los juegos (confirmado el 2/1: «primero tabla en torneo»); el gráfico de cómo se fue dando va después, plegado como el detalle.
  - **La biblioteca 3D de día tiene que ser clara.**
  - **Un fondo suave:** la cuadrícula con mucha más transparencia, u otro «más piolita, moderno, que no moleste a la visión».
  - **Entregada ese día la tercera ronda, como capturas:** siete fondos (`.data/looks/ronda3-0.png`) y cinco opciones completas con todo lo anterior (`ronda3-1.png` a `ronda3-5.png`, las cinco maderas claras juntas en `ronda3-6.png`, y `ronda3.html`): cada una con un fondo, un tercer color en lugar del dorado (ninguno, coral, turquesa, violeta, azul vivo) y una madera clara para la biblioteca 3D de día (blanca, celeste, madera clara, lila, blanca azulada). La biblioteca clara de las capturas es la de verdad, armada con otra madera solo para la foto: ningún archivo del repo cambió. Eligió el 2/1: **los puntos de fondo, al 70 % de lo que eran; la biblioteca celeste; el azul vivo como tercer color.**
  - **Entregado el 2/1, como capturas:** cómo queda todo junto con lo que eligió (`.data/looks/final-1.png`) y las doce constelaciones del zodíaco con sus fechas (`final-2.png`; las dos, en `final.html`). Las figuras y el brillo de las estrellas salen del catálogo de d3-celestial (Olaf Frohn, licencia BSD de 3 cláusulas): al llevarlas a la app va su aviso de licencia. Dentro de «Cómo se fue dando» las capturas muestran, además del gráfico, tres datos de ejemplo.
  - **Hecho y publicado el 2/1** («hermoso el diseño, sí, ya hacelo, primero esto que todo»; día y noche: «las dos»): toda la app en el diseño nuevo, de día y de noche. Qué es cada cosa, en [docs/DESIGN_DIRECTION.md](docs/DESIGN_DIRECTION.md), «Lo que eligió el 2/1/2027». Se trabajó en la rama `diseno` y se unió a `main` de una vez. Probado sobre una copia local: 265 pruebas; todas las pantallas miradas en capturas, de día y de noche, en teléfono y en compu (estante, lista, 3D, ficha, filtros, clave, torneo, edición, personas y los tres formularios); el torneo 105 de 105, «Sumar al torneo» 35 de 35, los anotadores 36 de 36, los filtros 15 de 15, la 3D con dedos 26 de 26 y con mouse 5 de 5; y las primeras pantallas de los cinco mini apps, la misma imagen que antes (10 de 10). **No probado en un teléfono de verdad.** Decisiones de Claude dentro de lo elegido: el dado es el botón relleno de abajo; el estante pasó a lomos parados, como en las capturas aprobadas; en los lomos no entra el ícono del juego (sí en la lista y en la ficha); la ficha conserva sus cuatro datos en cuadros.

- [x] **Publicado el 1/1/2027:** el backend (versión 14) y la app (la unión de `torneo` en `main`, `4bb070e`). En el sitio publicado se miró sin cargar nada: el torneo abre vacío, pide la clave para cargar, y BLEFF y los anotadores siguen andando (44 de 44, 36 de 36).

**Para volver atrás:** la app, `git revert -m 1 4bb070e` y subir; el backend, `npm run backend:release -- promote 13`. Lo cargado queda en la planilla.

## Sprint 4 - Anotador y partidas

- [ ] Anotador básico: jugadores, rondas, total y quién ganó.
- [x] La partida, guardada en el historial del juego (1/1/2027): cargada a mano, con el torneo en la app. Desde un anotador es la segunda tanda, arriba.
- [ ] Variantes según la forma de ganar.

## Sprint 5 - Torneo

Los cinco pedidos de Ángela del 17/12, como los anotó. El detalle, en [docs/TORNEO_NOTAS_2026-12-17.md](docs/TORNEO_NOTAS_2026-12-17.md).

- [x] Preparar una forma de anotar todo a mano si la web no llega a diciembre y cargarlo después (18/12): la lista de qué anotar está en [docs/TORNEO.md](docs/TORNEO.md), «Qué anotar a mano esa noche».
- [ ] Cargar en la app lo que se anotó a mano en el Torneo I. **Ya existe dónde (1/1/2027); lo carga Ángela.**
- [ ] Vincular los juegos con el inventario. Consultar cantidad de jugadores, duración, modalidad y mecánicas. **En parte (1/1/2027):** cada partida y cada juego de una edición es un juego de la colección, y su ficha muestra sus partidas. **Pasado para después:** consultar esos datos al armar una edición.
- [x] Crear una edición con fecha, participantes, juegos, disciplina de cada uno y orden (1/1/2027). **Pasado para después:** las mesas y una escala de puntos propia de la edición; hoy la escala es una sola (N, N−1… 1) y se corrige a mano en cada partida.
- [x] Permitir cargar desde el celular los resultados de cada partida, corregir errores y recalcular la tabla general (1/1/2027).
- [ ] Mostrar el podio y guardar la edición cerrada con su reglamento, resultados e insignias. **En parte (1/1/2027):** la edición se cierra y guarda sus resultados y quién ganó. **Pasado para después:** el podio, el reglamento y las insignias.

**Propuesta** de Claude, para vincular los juegos: las nueve disciplinas como dato de cada juego.

- [x] **Para charlar (Ángela, 1/1/2027):** una primera versión del torneo en la app, «algo grande pero manejable mañana»: cargar el Torneo I, cargar en vivo el del 2/1, historial dentro de cada juego, cada persona con su id, y sumar al torneo desde los anotadores. El informe que pidió: [docs/TORNEO_APP.md](docs/TORNEO_APP.md). **Lo aprobó el 1/1:** se ve sin clave con los nombres cortos, mañana son probablemente seis en una sola mesa, el Torneo I lo carga ella, se empieza por la primera tanda, en la rama `torneo`, y se publica cuando está.

Ver [docs/TORNEO.md](docs/TORNEO.md).

## Cosas por cerrar

| Qué | Quién decide | Default para seguir |
|---|---|---|
| La Campaña del Peón: la muestra está publicada desde el 28/12, sellada, con aviso de vencimiento el 31/1/2027 ([docs/PEON.md](docs/PEON.md)). Ángela dijo que sí después de comparar el tablero y el crédito y de jugarla en su celular. Cuándo se baja | Ángela | Se baja cuando la editorial lo pida o ella lo diga: `node scripts/seal-pawn.mjs --quitar` y publicar. Revisarlo el 31/1/2027 |
| La Campaña del Peón: las dudas de reglas de la tabla de [docs/PEON.md](docs/PEON.md), empezando por si el 2 es un salto de caballo o dos | La editorial | Vale lo que está en `PAWN_RULES` |
| La Campaña del Peón, si la editorial dice que sí: las demás hojas (son datos), comparar puntajes de la hoja de la semana y comprar vidas con monedas entre hojas | Ángela y la editorial | No se hace todavía |
| La pestaña vacía «Hoja 1» de la planilla | Ángela | Queda: no molesta, y no se borra nada suyo sin pedirlo |
| Un guardado, una vez, tardó 30 segundos y la app lo dio por no guardado (18/12, el primero después de cargar la clave). No se escribió nada y no volvió a pasar en los once guardados siguientes; no se encontró la causa: del lado de Google solo se ve en el panel «Ejecuciones» del script, que no se puede leer desde acá. Desde entonces un guardado sin respuesta sale una vez más solo | Claude | Se observa; si se repite, mirar «Ejecuciones» a esa hora |
| El texto del manual vigente todavía habla de Notion, y se lee con las traducciones de AGENTS.md. Reescribirlo para la planilla es cambiar un texto suyo | Ángela | Queda como está |
| La ayuda de algunos campos todavía habla de Notion («En Notion se muestra como anillo con máximo 60»). Son sus descripciones de las columnas, y aparecen en el formulario | Ángela | Quedan como están |
| El texto de expansiones y relacionados no entró en el último cotejo con Notion: la consulta no devuelve los colores, que eran el estado. Si cambió el estado de algún relacionado en Notion después del 11/12, hay que cambiarlo en la app | Ángela | Se da por bueno lo importado |
| La edición rápida de la ficha cubre puntaje, rejugabilidad y las cuatro casillas. Ángela no dijo qué campos cambia más seguido | Ángela | Queda así; lo demás, desde el formulario |
| LetraColor no tiene reglamento ni año, y no aparecen en la web. Hace falta el año de la caja o una foto del reglamento | Ángela | Quedan vacíos |
| Qué ve quien entra sin clave cuando haya partidas con nombres. La colección entera ya está decidida: se ve (18/12) | Ángela | Las partidas, solo con clave |
| Service worker, para abrir sin señal. Ni volkos-food ni armaduki tienen uno | Ángela | Sí, con aviso de versión nueva |
| Las definiciones de campos y opciones, ¿en la planilla o en el código? | Ángela | En la planilla, sin editor en la app |
| Sumar una opción a una clasificación, o cambiarle el color o el orden, ¿desde la app? Estaba en el pedido original; la respuesta del 14/12 habló solo de crear campos | Ángela | Lo hace Claude; desde la app, no por ahora |
| Un solo catálogo de editoriales para los tres campos | Ángela | Sí |
| Las 46 opciones de Edition Publisher que no usa ningún juego | Ángela | No se importan |
| Los tres emojis nuevos (Va y Viene, redoblo, Mazmorra en 1 carta) | Ángela | 🪃, 🥁 y 🗝️ |
| rat-a-tat CAT: Spiel des Jahres pasa de vacío a `-`, porque no tuvo ninguna distinción | Ángela | Sí |
| Pistas Enamoradas: ¿alcanza con el link a la ficha de la expansión? El PDF que tenía era de otra cosa, una demo de 2023 | Ángela | Sí |
| 🇨🇫 de HUES AND CUES, que en Windows se ve como «CF» | Ángela | Queda |
| Cuando un juego se va: archivar, borrar y los huecos de la numeración | Ángela | Archivar; el id no cambia ni se reusa |
| Los textos de auditoría de 46 juegos | Ángela | Se migran como notas de solo lectura, más adelante |
| La subpágina de Notion «Torneo II · Enero 2027» sigue en Notion; su texto está copiado en [docs/TORNEO_II.md](docs/TORNEO_II.md) | Ángela | Queda en Notion |
| Los valores que cambiaron en Notion después de la exportación (Score de RISKIT, TACTA, 5 TORRES y OPTIMUS; Best Player Count de los dos últimos) se aplicaron. Solo se compararon números y casillas, no textos ni listas | Ángela | Quedan aplicados |
| Las decisiones pendientes del torneo (empates, mesas desiguales, premios, quién edita resultados): las casillas sin tildar del final de [docs/TORNEO_NOTAS_2026-12-17.md](docs/TORNEO_NOTAS_2026-12-17.md) y de [docs/TORNEO_II.md](docs/TORNEO_II.md) son de Ángela y siguen abiertas | Ángela | Se retoman después del Torneo I |
| Fotos de las cajas de los cinco juegos del torneo, de frente y de lomo, para reemplazar las dibujadas de memoria | Ángela | Siguen las dibujadas |
| Cómo se hacen las 114 cajas: fotos de Ángela o tapas oficiales como referencia | Ángela | Por tandas, empezando por los cinco del torneo |
| Título y descripción: la propuesta de [docs/TITULOS.md](docs/TITULOS.md). Del ícono, Ángela ya pidió que vaya sin fondo (18/12, arriba) | Ángela | Quedan como están |
| El dueño por defecto de cada juego figura como «Ángela» | Ángela | Queda |
| Snake Papel (21): Ángela no dijo cómo es su caja | Ángela | Una hoja de papel blanca |
| El reglamento de BLEFF cargado en su ficha ya no existe (el PDF de ruibalgames.com da 404). Hay otra copia que anda: `https://d26lpennugtm8s.cloudfront.net/stores/117/811/rte/Instrucciones-Bleff.pdf` | Ángela | Lo cambia ella desde el lápiz, o lo pide |
| BLEFF se jugó con teléfonos de verdad en el Torneo I, el 20/12: cuatro personas, hasta la letra O. «Salió bárbaro» | Ángela | Hecho |
| Del Torneo I faltan: la foto del papelito de Wingspan, la foto de la puntuación de 5 TORRES, capturas de BLEFF y de TORITO, y lo demás que le quedó por contar. Ya confirmó que la última fue Aldi y que Aylo va con Y | Ángela | Lo manda cuando pueda; va a [docs/TORNEO_I_2026-12-20.md](docs/TORNEO_I_2026-12-20.md) |
| El acomodo de la biblioteca 3D cambió solo entre dos formas, el 19/12. Lo que se ve en las copias de `.sheets-backups/`: a las 05:47 la pestaña `Layout` tenía una sala de 1800 mm y 3 estantes; a las 06:45, una de 700 mm y 7 estantes, con 108 cajas en otro lugar; a las 06:49, otra vez 1800 y 3, con 27 cajas distintas de las de las 05:47; desde las 06:50, 41 distintas. Una sala angosta y alta es la que arma una pantalla angosta: lo más probable es que dos dispositivos con la clave (uno ancho y uno angosto) hayan guardado cada uno su acomodo encima del otro. Ángela lo confirmó el 19/12: tenía la 3D abierta en el teléfono. Nada se restauró, y así se queda: «dejalo como está ahora, ya está bueno» | Ángela | Queda el acomodo actual. Falta decidir la **propuesta:** que un dispositivo cuya pantalla arma otra sala no guarde encima del acomodo de otro sin avisar |
| Los controles de la publicación guardaban un acomodo de prueba en la pestaña `Layout` de verdad y la dejaban como la habían leído. El 19/12, a las 06:46, tres de esos controles fallaron (no quedó anotado cuáles) mientras la pestaña estaba cambiando; la segunda corrida, a las 06:49, pasó entera. Si entre que leyeron y que repusieron alguien guardó un acomodo, ese guardado se pisó. Desde entonces ese control solo corre con `--layout` | Claude | **Propuesta:** que ese control use una pestaña aparte, de prueba, y nunca la de verdad |
| TORITO: Claude no tiene el manual (no está en la web ni en las fotos). El anotador está hecho con lo que explicó Ángela el 22/12, incluido el espantapájaros. Con una foto del reglamento se confirmaría el resto, como para qué sirven los toritos negros | Ángela | Si manda una foto del manual, se revisa |
| BLEFF: cuatro decisiones tomadas por Claude el 19/12, en la tabla de [docs/BLEFF.md](docs/BLEFF.md) (la votación, el final, la definición inventada, el reloj) | Ángela | Quedan como están |
| LetraColor (37) y RAPIGRAMA (38) los tiene Aldi ahora (Ángela, 18/12). En la app es el campo «Quién lo tiene ahora», que hoy está vacío en los dos | Ángela | Lo carga ella desde la app |

## Backlog

- [ ] Sumar o quitar un relacionado de un juego que ya está, desde la app. Vino del Sprint 2.
- [ ] Un comando para que un agente cambie un juego que ya está (por ejemplo, registrar una expansión comprada). Vino del Sprint 2.
- [ ] `migrateSchema` en el backend, con la clave. Vino del Sprint 2: hoy no hace falta.
- [ ] Guardar en el dispositivo los cambios pendientes, para editar sin señal. Vino del Sprint 2.
- [ ] Al abrir un juego, que salgan sus piezas según su formato y sus extras (Ángela, 14/12).
- [ ] Saltar de un relacionado a su ficha cuando ese juego está en la colección. **Propuesta.**
- [ ] Estadísticas de la colección y de las partidas.
- [ ] Temporada anual del torneo: campeón por edición, por disciplina y del año. **En parte (2/1/2027):** las estadísticas ya dicen quién ganó cada edición, quién es mejor en cada disciplina y los premios de cada año. Falta una temporada con su propio cierre y su pantalla.

## Para otras apps

- Ángela (14/12): un link de solo lectura también para armaduki y volkos-food. No se toca desde acá: esos repos no se modifican en este proyecto.
