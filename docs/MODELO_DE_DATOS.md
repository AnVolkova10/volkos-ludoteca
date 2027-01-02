# Modelo de datos

Estado: en uso desde el 18/12/2026. La planilla existe, tiene las pestañas `Fields`, `Options`, `Games` y `Related`, y la app la lee y la edita; `Plays` y `Notes` todavía no. Cómo guarda el backend está en [apps-script/README.md](../apps-script/README.md). Lo que está marcado **Propuesta** espera su visto bueno.

La base es una planilla de Google leída y escrita por un Apps Script, como en volkos-food y armaduki.

## Pestañas

| Pestaña | Una fila por | Columnas |
|---|---|---|
| `Games` | juego | `id`, `name`, `emoji`, `addedAt`, `updatedAt`, `active`, `relatedChecked` y una columna por cada campo de `Fields` |
| `Fields` | campo | `id`, `label`, `labelEs`, `type`, `group`, `order`, `optionSet`, `min`, `max`, `step`, `help`, `active` |
| `Options` | opción de una lista | `set`, `label`, `labelEs`, `color`, `order`, `none`, `active` |
| `Related` | expansión, reimplementación o secuela | `id`, `gameId`, `category`, `name`, `year`, `status`, `note`, `link`, `order` |
| `People` | persona que juega (desde el 1/1/2027) | `id`, `name`, `color`, `active`, `token`, `color2` |
| `Events` | edición del torneo (desde el 1/1/2027) | `id`, `name`, `date`, `participants`, `games`, `closed`, `active`, `token` |
| `Plays` | partida (desde el 1/1/2027) | `id`, `gameId`, `date`, `eventId`, `results`, `note`, `source`, `sheet`, `active`, `addedAt`, `updatedAt`, `token` |
| `Notes` | texto largo de un juego | `gameId`, `text`, `updatedAt` |

Las columnas se leen por nombre: el orden no importa y una columna de más se ignora.

## El número de juego es el id

Decisión de Ángela (14/12): en la app, id y número son uno solo. No se sigue el id de Notion, pero sí el orden de su colección.

- `id` es un entero. Los 113 juegos de la exportación reciben del 1 al 113, en el orden de «Número de juego». Jardines de Bolsillo, sumado después, es el 114.
- Un juego nuevo recibe el más alto que se usó alguna vez, más uno.
- Un id no cambia nunca y no se vuelve a usar. Las partidas, los relacionados y las notas apuntan a él.

**Propuesta** para cuando un juego se va (Ángela pidió pensarlo como base de datos):

- **Archivar** es lo normal: `active` pasa a falso. El juego sale de la colección visible y conserva su id, sus partidas y su historia. Volver a activarlo lo trae entero.
- **Borrar** quita la fila. Queda para un juego cargado por error, sin partidas.
- En los dos casos queda un hueco en la numeración y nadie se renumera. Si hace falta mostrar «el juego 57 de 112», esa posición se calcula al vuelo; no se guarda.

## Campos y opciones

Los campos y sus opciones viven en `Fields` y `Options`, no en el código de la app.

Ángela descartó el editor de campos dentro de la app (14/12): un campo nuevo lo crea Claude, porque ella no va a completar 113 juegos a mano. **Propuesta:** las definiciones siguen siendo datos de la planilla. Así sumar un campo o una opción es agregar filas, sin publicar una versión nueva, y el formulario de edición ya conoce las opciones, sus colores y su orden.

- **Tipos de campo:** texto, número (con mínimo, máximo y paso), casilla, una opción, varias opciones y link.
- **Listas de opciones:** cada campo de opciones dice qué lista usa (`optionSet`). Casi siempre es la suya; los tres campos de editorial comparten una, `publisher`.
- **Varias opciones en una celda:** van separadas por ` | `. Ninguna opción puede contener esa barra; el importador lo controla.
- **Grupos:** cada campo tiene un grupo, que es la sección de la ficha donde aparece: en la mesa, para mí, links, cómo se juega, edición y piezas.
- **Sumar un campo:** una fila en `Fields` y una columna al final de `Games`.
- **Opciones:** las celdas de `Games` guardan el nombre de la opción, para que la planilla se pueda leer y corregir a mano. Renombrar una opción reescribe esa columna en el mismo guardado.
- **Estados y categorías de los relacionados:** también son filas de `Options`, con su color y su orden. `Editions` y `Related games` entran como dos categorías más, junto a las tres habituales.
- **Dos idiomas:** `label` es el nombre del campo en inglés y `labelEs`, en castellano. Los nombres de las opciones quedan como están en Notion; las que crea la app (estados y categorías de los relacionados) llevan también su nombre en castellano.

## Los campos

Los 30 de Notion, con el mismo significado. El de cada clasificación está en el manual exportado (`manual-boardgames-agent.md`, en la carpeta de la exportación) y pasa a ser la ayuda de cada campo (`help`).

Campos nuevos, pedidos por Ángela el 14/12:

| Campo | Tipo | Qué guarda |
|---|---|---|
| `originalName` | texto | El nombre original del juego, en su idioma (alemán, japonés). `name` sigue siendo el nombre de la copia que tiene Ángela, con sus mayúsculas exactas. Arranca vacío en los 113. |
| `owner` | una opción | De quién es. Por defecto, de Ángela: los 113 arrancan así. Hay juegos de su hermana que quedan en la colección. |
| `companionAppName` | texto | Cómo se llama la companion app, cuando no alcanza con el link. En Notion venía pegado al link. |
| `heldBy` | texto | Quién lo tiene ahora, si no está en casa. Vacío: está en casa. |

**Propuesta**, para el torneo: `disciplines`, de varias opciones, con las nueve disciplinas de [TORNEO.md](TORNEO.md).

Campos de la caja, para la biblioteca 3D (18/12), en el grupo `box`:

| Campo | Tipo | Qué guarda |
|---|---|---|
| `boxLong`, `boxDeep`, `boxThick` | número | El lado largo, el fondo y el alto de la caja acostada, en milímetros enteros. Aproximados: salieron de fotos del mueble de Ángela. Una carta suelta mide 1 de alto. |
| `boxColor`, `boxAccent` | texto | El color principal de la caja y el de sus letras o su detalle, como `#rrggbb`. Desde el 2/1/2027 el segundo no se dibuja: la franja de la caja es un tono más oscuro del primero. |

Un juego sin estos datos se dibuja con la caja común de su formato.

Dónde está cada caja no es un campo: es la pestaña `Layout` (19/12), con las columnas `kind`, `gameId`, `x`, `y` y `upright`. Una fila de tipo `room` guarda el mueble en que se hizo el acomodo (el ancho interior y la cantidad de estantes), y una de tipo `box` por juego, su esquina de abajo a la izquierda, en milímetros, y si está parada. Se guarda entera cada vez. Un juego sin fila (uno nuevo) aparece sobre la mesa.

## Vacío, cero y «no tiene»

Son tres cosas distintas y la planilla las tiene que conservar.

| Dato | Vacío | Valor |
|---|---|---|
| Números (Score, Replay, Complexity) | Todavía no se cargó | 0 es un 0 real: hay cuatro juegos con Replay 0 |
| Listas (Extras, Edition Publisher, Spiel des Jahres) | Sin revisar | La opción marcada `none`, hoy `-`: se revisó y no tiene |
| Companion App | Sin investigar | «No hay», o un link con su nombre |
| Relacionados | `relatedChecked` falso: sin investigar | `relatedChecked` verdadero y sin filas: se buscó y no hay |
| Casillas | Notion no distingue «sin marcar» de «sin cargar» | Se importan como falso |

Las columnas de texto llevan formato de texto plano, para que Sheets no convierta `8+`, `-` o un nombre que sea un número.

## Valores extremos

Son reales y no pueden romper nada: LA CARTA MALDITA dura 40.000 minutos y hay máximos de 50, 99 y 100 jugadores.

- Jugadores se filtra con «somos N»: mínimo ≤ N ≤ máximo.
- Duración se filtra por tramos («hasta 30 min»).
- Ningún filtro ni gráfico usa una escala que llegue hasta el máximo.
- Complexity va de a medios, del 1 al 5 (decisión del 14/12).

## Relacionados

Cada producto es una fila de `Related`, con su categoría, su año y su estado. El estado es un dato, no un color.

| Estado, en inglés y en castellano | Qué significa | Color en Notion | Nombre en la exportación |
|---|---|---|---|
| Neutral · Sin decidir | Existe; todavía no se decidió nada | sin color | `neutral` |
| Owned · Lo tengo | Comprado o incorporado | verde | `lo_tengo` |
| Handmade · Artesanal | Hecho por ella o para ella | rosa | `artesanal` |
| Incomplete · Incompleto | Edición comercial incompleta, o solo parte de los componentes | marrón | `incompleto` |
| On the way · En camino | Reservado, encargado o en fabricación | amarillo | `en_camino` |
| Could make · Podría fabricarlo | Podría fabricarlo o sumarlo de forma artesanal | azul | `podria_fabricarlo` |
| Unavailable · No se consigue | Le interesa, pero no se consigue | rojo | `imposible_de_conseguir` |
| Not interested · No me interesa | No le interesa conseguirlo | gris | `no_me_interesa` |

Nueve relacionados ya son juegos de la colección (UNO FLIP!, Azul Duel, CLAIM 2 y otros). **Propuesta:** una columna `relatedGameId` para saltar de una ficha a la otra.

## Partidas y anotador

Ángela quiere guardar partidas a partir de 2027. Desde el 1/1/2027 existen las tres pestañas del torneo (`People`, `Events`, `Plays`), que la app lee aparte de la colección, con `getTournament`. Cómo se pensó, y lo que decidió Ángela: [TORNEO_APP.md](TORNEO_APP.md).

**Una partida es la pieza de todo.** Una fila de `Plays` dice qué juego, cuándo, quiénes jugaron y cómo salió cada uno. Con eso sola hay historial en la ficha del juego. Si nombra una edición (`eventId`), suma a la tabla de esa edición. **La tabla no se guarda:** la app la calcula de las partidas, así corregir una partida corrige la tabla.

| Pestaña | Columna | Qué guarda |
|---|---|---|
| las tres | `id` | Texto, fijo, y no se reusa: `P1` una persona, `T1` una edición, `M1` una partida. Lo pone el backend: el siguiente al más alto. El de una edición es el número del torneo y se puede elegir al armarla. Una edición guardada como `E1` por el primer backend se lee como `T1` |
| las tres | `active` | Una fila nunca se borra: una persona que ya no viene, una edición o una partida cargada por error quedan con esto apagado |
| las tres | `token` | Un número que inventa la app para cada fila que agrega. Un guardado que llega dos veces agrega una sola fila. No se muestra ni se devuelve |
| `People` | `name`, `color` | El nombre corto con que se la anota (hasta 24 letras, sin repetir) y su color, uno de los de las fichas de un juego: `red`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `brown`, `black`, `white` o `gray` |
| `People` | `color2` | Su segundo color, de la misma lista, o vacío: el que lleva cuando el suyo no está o lo tiene otra persona. Columna agregada el 1/1/2027, al final |
| `Events` | `name`, `date`, `closed` | El nombre («Torneo II»), el día como `2026-12-20`, y si ya se cerró |
| `Events` | `participants` | Quiénes participan, cada una con el color que lleva en esa edición: `P1:red \| P2:green` |
| `Events` | `games` | Los juegos en orden, cada uno con su disciplina o sin ninguna: `60:strategy \| 12:`. Las nueve disciplinas: `dexterity`, `strategy`, `tactics`, `risk`, `wit`, `knowledge`, `logic`, `social`, `memory` |
| `Plays` | `gameId`, `date`, `eventId` | El juego, el día, y la edición (vacío en una partida suelta) |
| `Plays` | `results` | Cómo salió cada persona: `P1:240:1:4 \| P4::2:3`, que es persona : lo que sacó en el juego : puesto : puntos de torneo. Lo que sacó va vacío cuando no se anotó, y **nunca es 0**; los puntos van vacíos en una partida suelta |
| `Plays` | `note`, `source`, `sheet` | Una nota («Se jugó a 200»); de dónde vino (`manual`, o el anotador: `flip7`, `torito`, `bleff`); y el detalle de la partida, como texto: `{"lines":[{"label":"Huevos","values":{"P1":9,"P2":11}}]}`, una línea por ronda o por cosa que cuenta el juego, con lo que le dio a cada persona. Una línea que resta (la pila de derribo de 5 TORRES) lleva sus valores en negativo y `"minus":true`. Vacío cuando no se anotó. El backend lo guarda como viene y lo contesta al leer |
| `Plays` | `addedAt`, `updatedAt` | Cuándo se cargó y cuándo se corrigió |

Todas las columnas son de texto plano salvo `active`, `closed` y `gameId`: un día escrito `2026-12-20` tiene que seguir siendo ese texto.

**Los puntos de torneo** los propone la app y se pueden corregir antes de guardar: el primero se lleva tantos puntos como jugadores hay en la mesa y cada puesto siguiente uno menos; quienes empatan se reparten los puntos de los puestos que ocupan (dos primeras de cuatro: 3,5 cada una). Las reglas están en `src/domain/tournament.ts`.

El anotador empieza con una versión básica que sirve para cualquier juego que se anote: jugadores, rondas y total. Después se suman variantes según la forma de ganar, que ya es un dato de cada juego (el campo Win: más puntos, menos puntos, objetivos, llegar primero, sobrevivir y las demás).

## Las cajas

Ángela quiere que cada juego tenga su caja dibujada, parecida a la real (14/12). Las imágenes no entran en la planilla: van en el repo, una por juego y con el id del juego como nombre, juntas en un atlas, como los dibujos de volkos-food. El emoji sigue siendo un dato del juego y se muestra mientras no tenga caja.

## Textos largos

46 juegos tienen un texto de auditoría (240 KB en total; el más largo, 18 KB). Si se migran, van en `Notes`, fuera de la lectura inicial, y se piden al abrirlos. La decisión está abierta: ver el [TODO](../TODO.md).
