# Pautas para agentes — Volkoteca

Para cualquier agente que Ángela use en este repo (Claude, Astra, Gemini u otro). Leé esto entero antes de tocar algo.

## Qué es

La app con la colección de juegos de mesa de Ángela: <https://volkoteca.vercel.app>. Los datos viven en una planilla de Google; la app los lee y los edita a través de un backend en Apps Script. Hasta el 18/12/2026 la colección estaba en Notion (la base «My Boardgames»). Notion ya no se usa: quedó como archivo.

- El plan y lo pendiente: [TODO.md](TODO.md).
- Cómo está armado: [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) y [docs/MODELO_DE_DATOS.md](docs/MODELO_DE_DATOS.md).
- El criterio de Ángela para clasificar un juego: [docs/MANUAL_BOARDGAMES.md](docs/MANUAL_BOARDGAMES.md). Es su manual de Notion, copiado entero, y desde el 18/12/2026 es el vigente: una regla nueva suya se escribe ahí, y se le cuenta qué cambió y por qué. Se lee con las traducciones de abajo.

## Lo que no se hace

- **Los datos de los juegos no van a git.** Ni en un commit, ni en un archivo del repo. El archivo que describe un juego nuevo se arma en `.data/`, que git ignora.
- **No se carga la exportación de Notion sobre la planilla** (`npm run sheets -- load`): borraría todo lo editado desde la app. El comando ya se niega.
- **No se edita la planilla a mano ni con otro script.** Solo con los comandos de abajo, que validan, hacen una copia antes y releen después.
- **No se toca nada sin que Ángela lo pida.** Una pregunta no autoriza un cambio. Un alta autoriza ese juego y nada más.
- No se modifican los repos vecinos (`volkos-food`, `armaduki`) ni la carpeta `Notion\`. No se imprimen ids, direcciones ni claves.
- Todo commit se sube a GitHub, y `main` es el sitio publicado: lo que se sube se ve.

## Lo que hace falta en la computadora

Los comandos de la planilla usan una cuenta de servicio de Google. Su configuración está en `.env.sheets`, en la raíz, que git ignora: el id de la planilla y la ruta de la llave, que está fuera del repo. Si falta, pedíselo a Ángela; no la busques por tu cuenta.

## Cargar un juego nuevo

Ángela no carga juegos desde la app: se lo pide a un agente. El trabajo tiene dos partes: investigar el juego con su criterio, y agregarlo con el comando.

### 1. Investigar

Seguí [docs/MANUAL_BOARDGAMES.md](docs/MANUAL_BOARDGAMES.md), sección 2, «Incorporación de un juego nuevo», y las secciones de cada propiedad. Lo esencial:

- Confirmá cuál es **la copia de Ángela**: la edición, la editorial, el idioma. Preguntale lo que no puedas saber.
- BGG es obligatorio para un alta. Si no se puede verificar, decí «BGG no verificado» y dejá ese dato vacío. No se inventa nada.
- Clasificá la esencia del juego, no todas las etiquetas que podrían aplicar.
- Mirá cómo está la colección antes de decidir: `npm run sheets -- backup` deja una copia en `.sheets-backups/` (ignorada por git) con todos los juegos y todas las opciones. Leela ahí; no hace falta abrir la planilla.

### 2. Armar el archivo

Un archivo JSON en `.data/`, por ejemplo `.data/nuevo-juego.json`:

```json
{
  "name": "CASCADIA",
  "emoji": "🦌",
  "relatedChecked": true,
  "values": {
    "minPlayers": 1,
    "maxPlayers": 4,
    "minutes": 45,
    "age": "10+",
    "gameType": ["Strategy", "Puzzle"],
    "playerMode": ["Solo", "Competitive"],
    "light": true,
    "intense": false,
    "manual": "https://…",
    "companionApp": "-",
    "eGame": true,
    "win": ["Points +"],
    "format": ["Tiles", "Tokens"],
    "mechanics": ["Open Drafting", "Tile Placement", "Pattern Building"],
    "theme": ["Nature", "Animals"],
    "designer": "Randy Flynn",
    "year": 2021,
    "originalPublisher": ["…"],
    "editionPublisher": "-",
    "localPublisher": "…",
    "spielDesJahres": "🏆 Spiel des Jahres",
    "extras": ["Tokens x20"]
  },
  "related": [
    { "category": "Expansions", "name": "Cascadia: Landmarks", "year": 2022, "status": "Neutral", "note": "", "link": "https://…" }
  ],
  "newOptions": [
    { "set": "extras", "label": "Tokens x20", "labelEs": "", "color": "green" }
  ]
}
```

Reglas del archivo:

- **`name`:** el nombre de la copia de Ángela, con sus mayúsculas exactas, como está en la caja. No se normaliza.
- **`emoji`:** uno que represente el juego y que **no use ningún otro juego**. El comando lo rechaza si está repetido. Para un juego nuevo se elige directamente (manual, sección 4).
- **Un campo que no se sabe, no se pone.** Vacío quiere decir «sin cargar», y nunca es 0.
- **Los campos personales no se completan:** `score`, `replay`, `bestPlayers`, `complexity` y `playedComplete` son de Ángela. Se dejan afuera salvo que ella diga el valor.
- **La caja** (`boxLong`, `boxDeep`, `boxThick`, `boxColor`, `boxAccent`): las medidas en milímetros enteros y los colores como `#rrggbb`. Si no se saben, se dejan afuera y la biblioteca 3D dibuja una caja común (o, si el juego es solo objetos, `Objects`, una cajita parada); Ángela las corrige desde el formulario. Desde el 2/1/2027 el segundo color (`boxAccent`) no se dibuja: cada caja lleva un solo color.
- **`owner`** se completa solo con Ángela. Se pone únicamente si el juego es de otra persona, y esa persona tiene que existir como opción.
- **`-` quiere decir «se buscó y no hay»:** en `companionApp`, en `spielDesJahres`, en `extras` y en las editoriales. Sin investigar, el campo se deja afuera.
- **`relatedChecked`:** `true` cuando se investigaron las tres categorías (expansiones, reimplementaciones, secuelas), aunque no haya ninguna. `false` si no se investigó.
- **`newOptions`:** solo para una opción que todavía no existe. Una editorial verificada o un Extra nuevo se pueden crear; **una mecánica nueva no**: se propone a Ángela como duda (manual, sección 2). Colores: default, gray, brown, orange, yellow, green, blue, purple, pink, red. En Extras el color dice el tipo de pieza; mirá los que ya hay.
- El número del juego lo pone el comando: el siguiente al más alto. No se reusa nunca, tampoco el de un juego archivado.

### 3. Agregarlo

```bash
npm run sheets -- add-game .data/nuevo-juego.json        # muestra cómo quedaría y no escribe nada
npm run sheets -- add-game .data/nuevo-juego.json --yes  # hace una copia, lo agrega y lo relee
```

El primero valida todo con las mismas reglas que un guardado desde la app, y lista lo que está mal. Mostrale a Ángela esa vista previa antes de usar `--yes`. El segundo solo agrega filas: no cambia ninguna que ya exista. Al terminar tiene que decir que el juego «reads back the same». Después, `npm run sheets -- check` tiene que leer la planilla sin avisos.

### 4. Contarle a Ángela

Como pide su manual (sección 11): una tabla de dos columnas, «Propiedad | Resultado y explicación», una propiedad por fila, con las fuentes y los links. El ícono primero. Las dudas al final; si no hay, «Dudas: ninguna.».

## Cambiar un juego que ya está

Lo hace Ángela desde la app, con su clave: el lápiz de la ficha. Un agente no tiene todavía un comando para cambiar un juego existente ni para sumarle un relacionado; si te lo pide, decíselo y anotalo en el [TODO.md](TODO.md).

## El torneo

Desde el 1/1/2027 la app guarda el torneo: personas, ediciones y partidas, en tres pestañas de la planilla (`People`, `Events`, `Plays`). Cómo está pensado y qué decidió Ángela: [docs/TORNEO_APP.md](docs/TORNEO_APP.md). Las columnas: [docs/MODELO_DE_DATOS.md](docs/MODELO_DE_DATOS.md).

- **Lo carga Ángela desde la app,** con su clave: `#/torneo`. Un agente no carga ni corrige partidas, personas ni ediciones en la planilla: no hay un comando para eso, y no se hace a mano.
- Las pestañas se crearon con `npm run sheets -- add-tournament-tabs`. `npm run sheets -- check` dice cuántas personas, ediciones y partidas hay.
- Las verificaciones de una publicación del backend prueban el torneo con filas inventadas, que sacan al terminar una por una. **Nunca se vacía una pestaña del torneo:** puede haber alguien cargando.
- Una fila del torneo no se borra: se apaga (`active`), y su id no se reusa. Los ids: `P1` una persona, `T1` una edición (el número del torneo, que Ángela elige al armarla), `M1` una partida.
- Una columna nueva del torneo se agrega con el mismo comando, `npm run sheets -- add-tournament-tabs`, **antes** de publicar el backend que la usa: el backend anterior no mira las columnas de más, y el nuevo se niega a guardar si le falta una.

## De Notion a la planilla

Cada propiedad de Notion es un campo con un id. En el archivo de un juego se usa el id.

| En Notion | Campo | Tipo |
|---|---|---|
| Min Players | `minPlayers` | número |
| Máx Players | `maxPlayers` | número |
| Minutes | `minutes` | número |
| Age | `age` | una opción |
| Complexity | `complexity` | número, de a medios, de 1 a 5 |
| Game Type | `gameType` | varias opciones |
| Player Mode | `playerMode` | varias opciones |
| Light? | `light` | sí o no |
| Intenso? | `intense` | sí o no |
| Score | `score` | número, de 0 a 10 |
| Replay | `replay` | número, de 0 a 10 |
| Best Player Count | `bestPlayers` | número |
| Lo jugué completo? | `playedComplete` | sí o no |
| (nuevo) | `owner` | una opción; por defecto, Ángela |
| (nuevo) | `heldBy` | texto: quién lo tiene ahora. Vacío: está en casa |
| Manual | `manual` | link |
| Companion App | `companionApp` | link, o `-` si se buscó y no hay |
| (nuevo) | `companionAppName` | texto: el nombre de la app |
| E-game? | `eGame` | sí o no |
| Win | `win` | varias opciones |
| Format | `format` | varias opciones |
| Mechanics | `mechanics` | varias opciones |
| Theme | `theme` | varias opciones |
| (nuevo) | `originalName` | texto: el nombre original, en su idioma |
| Designer | `designer` | texto |
| Date | `year` | número |
| Original Publisher | `originalPublisher` | varias opciones, de la lista `publisher` |
| Edition Publisher | `editionPublisher` | una opción, de la lista `publisher` |
| Local Publisher | `localPublisher` | una opción, de la lista `publisher` |
| Spiel des Jahres | `spielDesJahres` | una opción |
| Extras | `extras` | varias opciones |
| (nuevo) | `boxLong`, `boxDeep`, `boxThick` | número: lado largo, fondo y alto de la caja, en milímetros. Para la biblioteca 3D |
| (nuevo) | `boxColor`, `boxAccent` | texto: color de la caja y de sus letras, como `#rrggbb` |
| Número de juego | el `id` del juego | lo pone el comando |
| El ícono de la página | `emoji` | |

Lo que cambió respecto del manual:

- **Las tres editoriales comparten una sola lista** (`publisher`). Una editorial nueva se crea una vez.
- **«No.» ya no existe.** En Companion App es `-`. En relacionados es `relatedChecked: true` sin ningún relacionado.
- **Los relacionados son filas, no un texto.** Cada uno lleva su categoría (`Expansions`, `Reimplementations`, `Sequels`, `Editions`, `Related games`), su nombre, su año, un link y un estado. La descripción breve que el manual mandaba al chat puede ir en `note`.
- **El color de cada relacionado es ahora su estado:**

| Color en Notion | Estado (`status`) | Quiere decir |
|---|---|---|
| Blanco | `Neutral` | Hallazgo nuevo, sin decidir |
| Verde y negrita | `Owned` | Lo tiene |
| Rosa y negrita | `Handmade` | Lo tiene artesanal |
| Marrón y negrita | `Incomplete` | Tiene una edición incompleta |
| Amarillo | `On the way` | En camino: reservado, encargado o en fabricación |
| Azul | `Could make` | Podría fabricarlo. No se asigna por cuenta propia |
| Rojo | `Unavailable` | Le interesa y no se consigue |
| Gris | `Not interested` | No le interesa |

  Un relacionado nuevo entra como `Neutral`. El interés lo decide Ángela.
- **El número de juego ya no es una fórmula.** Es el `id`, fijo. Un juego que se va se archiva desde la app y conserva su número.

## Trabajar en el código

- `npm run dev:local` levanta la app con un backend en memoria sobre la última copia de la planilla. La clave para editar ahí es «local». Nada de lo que se guarda toca la planilla.
- Antes de un commit: `npm run lint`, `npm test` y `npm run build`.
- El backend se publica con `npm run backend:release`, probándolo antes en una implementación temporal: [apps-script/README.md](apps-script/README.md).
- El [TODO.md](TODO.md) no deja casillas sueltas: cada ítem se tilda o se pasa para atrás con una nota.
- Docs en castellano; código, comentarios y commits en inglés.
