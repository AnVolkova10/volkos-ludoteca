# Importación desde Notion

La primera base de la app es la exportación de «My Boardgames» de Notion, hecha el 11/12/2026: 113 juegos, 30 columnas y 320 productos relacionados.

**Esto ya es historia.** Desde el 18/12/2026 la colección vive en la planilla y se edita desde la app; Notion quedó como archivo y el importador no se vuelve a correr sobre la planilla. Un juego nuevo entra con `npm run sheets -- add-game` ([AGENTS.md](../AGENTS.md)).

El último cotejo con Notion, antes de dejarlo (18/12): se compararon los 114 juegos, columna por columna. Los números y las casillas, por su valor. Los textos, las listas y los links, por una huella de cada uno (su largo y dos de sus letras), no letra por letra. No cambió nada más que lo ya traído: los puntajes de RISKIT, TACTA, 5 TORRES y OPTIMUS, la mejor cantidad de jugadores de los dos últimos, y Jardines de Bolsillo.

La consulta marcó otros dos juegos, y ninguno era un cambio: Notion muestra esos dos valores distinto de como los guardó la exportación, y la exportación cruda del 6 y el 8 de octubre ya los tenía así.

- **CLUE, Companion App:** en Notion es un link con nombre, y la consulta devuelve solo el nombre («Detective Notes — Android»). La planilla tiene el link y el nombre, cada uno en su campo.
- **MICRO MACRO CRIME CITY, Manual:** en Notion figura el nombre del PDF delante del link. La planilla tiene el link. No se comparó el texto de las expansiones y relacionados, donde el estado era el color de cada línea: la consulta a Notion no devuelve los colores.

## La fuente

Está en `C:\Users\curzi\Volkova\Coding\Personal\Notion\export-boardgames\`, fuera de este repo. **Es de solo lectura:** no se modifica nada dentro de `Notion\`. Su `LEEME.md` explica cada archivo.

| Archivo | Qué tiene |
|---|---|
| `juegos.json` | Los 113 juegos, ordenados por número de juego. Es el archivo principal. |
| `campos.json` | Las 30 columnas con su tipo, sus opciones (nombre, color y orden) y una nota de qué significa cada una. |
| `manual-boardgames-agent.md` | El manual que define cada clasificación. Es la fuente de verdad del significado de las etiquetas. |
| `auditorias/` | El texto largo de 46 fichas. |
| `informe.md` | Los controles de la exportación y los datos raros que encontró. |
| `crudo/` | Las respuestas de Notion sin tocar. |

No se vuelven a leer las 113 fichas de Notion. Notion queda para una duda puntual sobre un juego. Si Ángela cambia algo en Notion antes de congelarlo, hay que exportar de nuevo e importar otra vez.

## Lo que cambió en Notion después de la exportación

La carpeta de la exportación es de solo lectura, así que no se exporta de nuevo. Lo que cambia en Notion mientras siga siendo la fuente se anota en `scripts/import/notion-updates.json`, y el importador lo aplica encima de la exportación y antes de las correcciones.

Leído de Notion por Claude el 18/12/2026:

- **Un juego nuevo:** Jardines de Bolsillo 🌼, cargado el 15/12. Es el juego 114. Todavía no tiene Score, Replay, Best Player Count ni Complexity.
- **Valores que Ángela cambió:**

| Juego | Campo | En la exportación | En Notion |
|---|---|---|---|
| RISKIT | Score | 7 | 4 |
| TACTA | Score | vacío | 6 |
| 5 TORRES | Score | vacío | 8 |
| 5 TORRES | Best Player Count | vacío | 4 |
| OPTIMUS | Score | vacío | 9 |
| OPTIMUS | Best Player Count | vacío | 2 |

La comparación se hizo sumando las columnas de números y de casillas de los 113 juegos; después se buscaron las diferencias juego por juego. Los textos, los links y las listas no se compararon: si Ángela cambió alguno, no está acá.

Un juego que la exportación ya trae, o con un número que no es el siguiente, frena la importación: después de una exportación nueva, ese archivo se vacía.

## Reglas

- **Vacío no es cero.** Un número vacío queda vacío. Replay 0 es una nota real.
- **Los nombres van exactos**, con sus mayúsculas y minúsculas: «eL memoRioSo», «rat-a-tat CAT».
- **Los valores extremos son reales:** 40.000 minutos, máximos de 99 y 100 jugadores.
- **El id de la app es el número de juego** de la exportación (`numero`), del 1 al 113. El `id_notion` no se usa.
- **Los relacionados entran como datos:** una fila por producto, con categoría, año y estado.
- **Score, Replay, Best Player Count y Complexity son personales.** No se corrigen con datos de afuera.
- **Los datos raros no se corrigen por cuenta propia.** Solo se aplican las correcciones que Ángela decidió, que son las de abajo.

## Cómo se corre

```sh
npm run import              # arma .data/seed.json
npm run import -- --check   # corre los controles y no escribe nada
```

La colección queda en `.data/seed.json`, que git ignora. El código está en `scripts/import/`: `schema.mjs` dice qué columna de Notion es qué campo de la app, y `build.mjs` arma la colección y corre los controles.

## Cómo se aplican las correcciones

La exportación no se toca. Las correcciones van en `scripts/import/corrections.json`, en dos grupos: `decided`, lo que decidió Ángela, y `defaults`, lo que propuso Claude y ella todavía no confirmó. Cada una nombra el juego por su id, el campo, el valor que espera encontrar y el valor nuevo. Si la exportación cambió y el valor ya no es el esperado, el importador se frena en lugar de pisar otra cosa.

Una corrección más, que no es de datos: en UNO y en ONE NIGHT ULTIMATE WEREWOLF, el «nombre» de la companion app era el mismo link con barras de escape. Se descarta; solo CLUE tiene un nombre de verdad.

## Correcciones decididas por Ángela (14/12/2026)

| Juego | Qué cambia | Estado |
|---|---|---|
| Va y Viene | Emoji nuevo; Gonggi conserva 🎲 | Emoji a elegir: propuesta abajo |
| redoblo | Emoji nuevo; YOKAI pagoda conserva 👺 | Emoji a elegir: propuesta abajo |
| Mazmorra en 1 carta | Emoji nuevo; REGICIDE conserva ⚔️ | Emoji a elegir: propuesta abajo |
| LetraColor | Conseguirle Manual y Date | No se encontró: ver «Lo que se buscó» |
| ¡EXTINCIÓN!, MONOPOLY: LIBRE ESTACIONAMIENTO, EL MONSTRUO DEBAJO DE LA CAMA, OCÉANOS DE PAPEL, RISKIT, CATAN: NAVEGANTES, 5 TORRES | Extras pasa de vacío a `-` | Listo para aplicar |
| rat-a-tat CAT | Spiel des Jahres: Ángela preguntó si ganó o participó. El campo estaba vacío, sin revisar. | Ni ganó ni participó: pasa a `-`, si Ángela lo confirma |
| ¡EXTINCIÓN! | La promo Dinobotsaurus queda como «no se consigue»; sale la negrita de «lo tengo» | Listo para aplicar |
| Pistas Cruzadas | Buscar otro link para Pistas Enamoradas | Hay uno estable, a la ficha de la expansión: ver «Lo que se buscó» |
| FLIP 7 | Año de «Flip 7: Liquid Death» y de «Flip 7: National Parks» | 2026 las dos. Listo para aplicar |
| rat-a-tat CAT | Complexity 1.12 pasa a 1.5 | Listo para aplicar |
| RabbitZ & Robots | Complexity 1.7 pasa a 2 | Listo para aplicar |
| COUNT UP (Lu’s) | El nombre pasa a «COUNT UP»: ya lo tiene ella | Listo para aplicar |
| illusion (at Maru’s) | El nombre pasa a «illusion»: ya lo tiene ella | Listo para aplicar |

### Lo que se buscó (14/12/2026)

Búsqueda en la web hecha por Claude. BoardGameGeek rechazó las aperturas directas, así que lo que viene de ahí se leyó en resultados de búsqueda o en sitios que lo copian, y no en la página misma.

**rat-a-tat CAT y el Spiel des Jahres: ninguna distinción.** Seguridad alta.

- El buscador oficial de spiel-des-jahres.de no devuelve nada para «Rat-a-Tat Cat» ni para sus autores.
- La edición alemana se llama Biberbande (AMIGO, 2002). Tampoco figura, ni en el buscador ni en las listas de Kinderspiel de 2002 y 2003.
- El único premio que aparece es Mensa Select 1996, que es estadounidense.
- Fuentes: `https://www.spiel-des-jahres.de/?s=Rat-a-Tat+Cat`, `https://www.spiel-des-jahres.de/?s=Biberbande`, `https://de.wikipedia.org/wiki/Biberbande`.

**LetraColor: no se encontró ni el reglamento ni el año.**

- No está en el catálogo ni en la tienda de Ruibal, ni en BoardGameGeek, ni en la web abierta con ese nombre.
- Ruibal rehízo su sitio; puede ser un juego discontinuado. No se pudo consultar el archivo de internet.
- Ruibal vende hoy «Crucigrama», de fichas sobre un tablero para 2 a 4 jugadores. No se confirmó que sea el mismo juego con otro nombre, así que su reglamento no se usa.
- Para destrabarlo hace falta un dato de la caja de Ángela: el año impreso, o una foto del reglamento.

**Pistas Cruzadas: Pistas Enamoradas.**

- Link estable, a la ficha de la expansión: `https://boardgamegeek.com/boardgameexpansion/452289/pistas-cruzadas-pistas-enamoradas`. Seguridad alta en la dirección.
- El link vencido apuntaba a un PDF, «Pistas Cruzadas SAN VALENTÍN - Tradumaquetado por Aventureros Lúdicos». Ese archivo es de 2023, traduce una demo de Blue Orange y está colgado del juego base, no de esta expansión de 2025. No se confirmó que sean las mismas cartas, ni se consiguió la dirección fija del PDF.
- Queda por decidir si alcanza con el link a la ficha.

**FLIP 7: las dos versiones son de 2026.**

- Flip 7: Liquid Death: 2026. The Op lo anunció como ya a la venta el 28/7/2026. Seguridad alta. `https://boardgamegeek.com/boardgame/475144/flip-7-liquid-death`
- Flip 7: National Parks: 2026. Está en la línea 2026 de The Op y hay tiendas que ya lo venden; no apareció una fecha oficial. Seguridad media a alta. `https://boardgamegeek.com/boardgame/476921/flip-7-national-parks`
- Fuente del primero: `https://www.prnewswire.com/news-releases/the-op-games-unleashes-flip-7-liquid-death-302836056.html`.

### Emojis nuevos (propuesta de Claude)

Ninguno de estos está usado por otro juego. El primero es el que se aplicaría.

| Juego | Propuesto | Alternativas | Por qué |
|---|---|---|---|
| Va y Viene | 🪃 | ↔️ 🏆 | Los premios van y vuelven de mano en mano |
| redoblo | 🥁 | 🪜 ✌️ | El redoble; la escalera, por superar la jugada anterior |
| Mazmorra en 1 carta | 🗝️ | 🚪 🕯️ | Una mazmorra de la que hay que salir |

### Editoriales

Había nueve editoriales escritas de dos maneras entre las tres listas. Ángela eligió una escritura para cada una:

| Queda | Se va | Juegos que cambian |
|---|---|---|
| EXPLODING KITTENS | Exploding Kittens | Ninguno |
| HELVETIQ | Helvetiq | Ninguno |
| Mattel | MATTEL | UNO FLIP! (Original) |
| RAWR! games | RAWR! Games | KAIKORO (Original) |
| PlaYMoNSteR | Play Monster | Ninguno |
| GRRRE GAMES | GRRRRE Games | Ninguno |
| NEXT MOVE GAMES | NEXT MOVE | Ninguno |
| the op GAMES | op games | HUES AND CUES (Original y Local) |
| Fournier | Heraclio Fournier | NAIPES ESPAÑOLES (Edition) |

Los tres campos siguen, cada uno con su significado, como lo explicó Ángela:

- **Original Publisher:** la primera editorial del juego.
- **Local Publisher:** la que lo trae, la de su copia.
- **Edition Publisher:** la intermedia, de la que la local copia la edición o de donde la trae.

**Propuesta:** un solo catálogo de editoriales para los tres campos, con una escritura y un color por editorial. Hoy hay tres listas, y tres editoriales tienen colores distintos según la lista (Nürnberger-Spielkarten-Verlag, PARKER BROTHERS y SUPER NOOB GAMES). De las 56 opciones de Edition Publisher, 46 no las usa ningún juego: vienen de cuando esa columna guardaba editoriales anteriores.

## Sin resolver

- **🇨🇫 de HUES AND CUES.** En Windows se ve como las letras «CF»; en Android se ve bien. Sin respuesta.
- **Las categorías `Editions`** (en PICTIONARY y CARRERA DE MENTE) **y `Related games`** (en LetraColor) entran como dos categorías más. El manual decía que `Editions` era un bloque temporal.

## Datos sin cargar, que no son errores

Son juegos nuevos que Ángela todavía no puntuó. Quedan vacíos y la app los muestra como «sin puntuar».

- 11 sin Score.
- 7 sin Best Player Count.
- 8 sin Replay.
- 5 sin Complexity.

Son los números después de sumar lo de Notion; la exportación sola tenía 13, 8, 7 y 4.

## Controles del importador

El importador falla si alguno no se cumple:

- La exportación, antes de sumarle nada: 113 juegos, 320 relacionados, 13 sin Score, 7 sin Replay y 4 con Replay 0.
- La colección final: 114 juegos, con ids del 1 al 114 sin saltos, 320 relacionados, 11 sin Score, 8 sin Replay y 4 con Replay 0.
- Complexity, siempre de a medios.
- Los nombres, iguales carácter por carácter a los de la exportación, salvo los dos que Ángela cambió.
- Toda opción usada por un juego existe en la lista de su campo.
- Después de las correcciones: ningún emoji repetido y ningún juego con Extras vacío.
