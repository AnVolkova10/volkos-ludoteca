# El anotador de MUNCHKIN

Pedido de Ángela el 28/12/2026, hecho el 29/12 por Claude desde otra sesión, con su permiso. Es para su mesa: reemplaza las fichas con las que lleva el nivel y el equipo en Munchkin, su juego favorito. Anda solo, en un teléfono y sin backend, y también **con la mesa**: cada uno desde su teléfono, viendo la fuerza de los demás (segunda etapa, hecha el 29/12; ver «La mesa»).

Se abre en `#/anotador/munchkin`, y desde la ficha de MUNCHKIN, con «Anotador», como los otros.

**El nombre lo decidió Ángela el 29/12:** «que no se llame niveles, que se llame Munchkin: todos los juegos y anotadores del juego tienen su nombre». La primera versión, de unas horas antes, se llamaba «Contador de niveles» y no nombraba el juego, por consejo de Claude (ver «El nombre y la editorial»).

## De dónde sale

Ángela lo anota con fichas redondas: rojas o azules para el nivel (rojo mujer, azul varón) y amarillas para el poder del equipo. Lo que le cuesta es tener siempre a mano el total. Con sus palabras: quiere «el nivel, el poder y el total de esas dos, que es el daño que hacés», con «botones fáciles de bajar y subir», en horizontal, ocupando toda la pantalla, con el número de la fuerza bien grande y los botones más chicos.

Eligió entre bocetos, en tres vueltas: la pantalla del total arriba; después acostada; y al final la que lleva la mesa en una tira abajo. Dejó afuera a propósito la pelea (lo que se tira en un combate) y las fichas verdes que usa para las armas que elige sumar o no.

## Cómo va

- **La fuerza** ocupa media pantalla: es el nivel más el equipo, y se lee desde enfrente.
- **El nivel y el equipo** van al lado: el número en el centro y, al costado, el «+» arriba y el «−» abajo (pedido de Ángela al probarlo).
- **El género** se cambia tocándolo. El nivel toma su color: rojo o azul, como la ficha.
- **«Morí»** saca el equipo y deja el nivel. Durante diez segundos, en el mismo lugar, se puede deshacer.
- Al llegar al nivel 10 cae confeti, aparece un sello, «¡Ganaste!», y en el lugar de «Morí» queda «Partida nueva». Si fue sin querer, el «−» sigue andando: bajar a 9 deshace la victoria (pedido de Ángela).
- El botón de los tres puntos abre lo que se usa poco: cómo funciona, partida nueva (pregunta antes), el idioma y la vuelta a Volkoteca.
- **La primera vez que alguien lo abre,** un cartel dice qué es: un anotador en lugar de las fichas, que para jugar hace falta el juego, de quién es la marca y que no es oficial (pedido de Ángela el 1/1/2027, como el de La Campaña del Peón). El texto es una **propuesta**.
- Lo que se lleva queda guardado en el dispositivo.
- La pantalla no se apaga mientras la página está abierta, **cuando el navegador lo permite**: solo en una dirección segura (el sitio publicado, o `localhost`). Probando desde el celular con la dirección de la red de casa, se apaga como siempre. El menú lo dice solo cuando es cierto.
- Parado, el teléfono muestra lo mismo apilado: la fuerza arriba, después el nivel y el equipo.

## La mesa

Pensada por Ángela el 29/12: «como nadie usa la app, no es necesario hacer sala: el que se conecta y pone su nombre se conecta a la sala en la que está otro; total, el máximo es 6». **Hay una sola mesa y no tiene código.**

- **Sentarse:** abajo hay una tira. Quien no está sentado ve «Sumarme a la mesa» y cuántos están jugando, **no quiénes**: la página es pública y los nombres de la mesa son para la mesa. Toca, pone su nombre y listo. Si ya hay una partida, se lo dice antes.
- **Los demás:** sentada, la tira muestra a cada uno con su fuerza y con cuánto suman juntos, para ver de un vistazo a quién conviene pedirle ayuda.
- **La ayuda:** se toca a un jugador y su fuerza se suma a la propia; el número grande pasa a ser la suma y la etiqueta dice «Con Nico 17 + 21». Se lo toca de nuevo y se va. Si él cambia sus números, la suma lo sigue sola. De a uno: en una pelea ayuda un solo jugador. Quién ayuda lo sabe solo ese teléfono.
- **Ganar:** cuando alguien llega al nivel 10, todos lo ven («¡Ganó Juli!»), con confeti, y cualquiera puede tocar «Partida nueva», que pone a todos en el nivel 1 sin equipo y los deja sentados. **Pregunta antes,** porque borra los números de toda la mesa. Si alguien llegó a 10 sin querer, bajar a 9 lo deshace para todos.
- **Volver:** recargar la página conserva el lugar. Quien vuelve desde otro teléfono u otro navegador pone su mismo nombre y recupera su lugar con sus números; el teléfono viejo queda afuera. El panel de sentarse lo dice.
- **Irse y sacar:** desde el menú, «Salir de la mesa» y «Sacar a…» (pregunta antes). Es una mesa de amigos: cualquiera sentado puede hacerlo.
- **Hasta seis.** Si nadie toca la mesa en seis horas, se vacía sola.
- **Si el backend no tiene mesa** (uno anterior a este cambio), la tira no aparece y el anotador es el de un solo teléfono.

### Cómo está hecha

- **Backend:** `apps-script/Table.gs`, cuatro acciones (`tableJoin`, `tableState`, `tableSet`, `tableAct`). La mesa es un JSON chico en las propiedades del script, con copia en la caché para las lecturas. **No pide la clave ni abre la planilla,** y no toca nada de BLEFF: tiene su propia propiedad y sus propias acciones.
- **Los números de cada uno viven en su teléfono.** Cambian al instante bajo el dedo y se mandan enteros un momento después (cinco toques seguidos son un envío). Cada envío lleva una cuenta que solo crece, así uno que llega tarde no pisa a uno más nuevo. Lo que el backend dice de los números propios no se toma, salvo en dos casos: una partida nueva, y recuperar el lugar desde otro teléfono.
- **Sin tiempo real:** cada teléfono sentado le pregunta al backend cada cuatro segundos mientras la página está a la vista (seis teléfonos durante dos horas son unos diez mil pedidos); más espaciado cuando nada cambia, y a la hora deja de preguntar hasta que alguien toca la pantalla (el mismo ritmo que BLEFF, `src/live/pace.ts`). Un cambio tarda entre 2 y 7 segundos en verse en los otros.
- En el teléfono: `src/levels/table.ts`. Lo que comparte con BLEFF (el ritmo de las preguntas, mandar de nuevo, lo que se guarda en el dispositivo, la pantalla que no se apaga) está en `src/live/`.
- **Un envío que no llega se manda de nuevo,** hasta tres veces. Si los tres se pierden, cada vez que el teléfono mira la mesa compara lo que la mesa muestra de él con lo que él cuenta, y lo manda si no coincide: no hace falta tocar nada.

### Cómo se probó

- Quince pruebas del backend en `tests/table.test.mjs` (que quien no se sentó no recibe nombres, entre ellas): sentarse sin clave, el tope de seis, volver por ficha, por reintento o por nombre, números que llegan tarde, dos veces o para una partida ya terminada, números imposibles, partida nueva, irse y sacar, la caché, y la mesa que se vacía sola. Una prueba tiene juntas las reglas del backend y las del anotador.
- El 29/12, tres teléfonos simulados en navegadores de verdad contra el backend local: sentarse, ver los números de los otros, pedir y sacar ayuda, que la suma siga los cambios del otro, ganar con confeti, deshacer la victoria, partida nueva para todos, recargar, parado, sacar a uno y salir. Veintiocho comprobaciones, con el backend local contestando en un segundo y medio, como el de verdad. Aparte, una mesa llena, con cinco jugadores más de nombres largos, medida en cuatro pantallas chicas: los que no entran se alcanzan deslizando la tira.
- **El 1/1/2027, contra el backend publicado** (versión 13): seis jugadores inventados, pedidos directos, diez comprobaciones; y dos teléfonos simulados en el sitio publicado, que se vieron entre sí. Después del arreglo del envío que se perdía, la mesa se recorrió entera sobre una copia local (27 comprobaciones, con intentos perdidos a propósito), **no en el sitio publicado:** había una persona de verdad sentada.
- **Falta probarlo con teléfonos de verdad,** y medir ahí una partida larga con seis teléfonos antes de darlo por bueno.
- La tira guarda su lugar desde que se abre la página en un dispositivo que ya vio una mesa, para que el tablero no se achique un segundo después.
- **Una falla que encontró Ángela al probarla (29/12):** en una pantalla grande, tocar un asiento no siempre lo marcaba ni lo sacaba. La causa: las letras del número grande de la fuerza llevan una caja invisible más alta que lo que se dibuja, que llegaba hasta la tira y se quedaba con el toque. Ahora los números no reciben toques, y todo el asiento es el botón. Las pruebas de pantalla comprueban, en cada tamaño, que un toque sobre la tira cae en la tira y que cada botón recibe los toques en su centro y en sus esquinas.
- A pedido suyo, el asiento de quien ayuda dice solo «te ayuda»: que se saca tocándolo se entiende.

## Cómo se ve

Como las fichas que reemplaza, sobre el pergamino y la tinta negra de un mapa de mazmorra: el nivel en el color de la ficha de quien juega, el equipo en dorado. Los números, en Grenze Gotisch; lo demás, en la letra de la app. Los dibujos (la calavera, los tres puntos) son propios.

**Lleva el nombre del juego y nada más de él:** ni su arte, ni sus cartas, ni el texto de sus reglas. El título de la página es «Anotador de MUNCHKIN», con el formato de los otros anotadores. Al pie del menú dice de quién es la marca y que el anotador no es oficial.

Nada se corre de lugar cuando cambia un número: cada cifra tiene su caja, medida desde la pantalla, y solo se vuelve a dibujar el número. La fuerza vive entre dos franjas, la de los botones arriba y la de las etiquetas abajo, y se agranda o se achica con lo que queda: con la tira de la mesa es un poco más chica. Medido el 29/12 en un navegador sin interfaz, en diez tamaños (acostado de 568 × 260 a 1366 × 700 y parado de 320 × 520 a 390 × 760), en los dos idiomas, con una, dos y tres cifras, al morir y con el menú abierto: la página no se desplaza, ningún número toca un botón y las cajas no se mueven. La misma prueba toca los botones y lee los números: suma, muerte, deshacer y lo que queda al recargar. **Lo que esa prueba no ve:** la muesca, las barras del navegador y el giro de un teléfono de verdad; eso lo prueba Ángela con el suyo.

## Las reglas que usa

Están en `LEVEL_RULES`, en `src/domain/levels.ts`, para cambiarlas en un solo lugar. Claude las escribió de memoria y **Ángela confirmó las cuatro el 29/12** («sí, las reglas están bien»).

| Regla | Valor | Confirmada |
|---|---|---|
| Nivel con el que se empieza, y el más bajo | 1 | Sí |
| Nivel que gana la partida | 10 | Sí |
| Al morir se pierde el equipo y se conserva el nivel | Sí | Sí |
| En una pelea puede ayudar un solo jugador | 1 | Sí |

El equipo va de 0 a 99. El tope es para un dedo distraído, no una regla. Un bono negativo no se lleva.

## Cómo está hecho

- Las cuentas, en `src/domain/levels.ts`, con sus pruebas en `tests/levels.test.mjs`.
- La pantalla, en `src/screens/Levels.tsx`, con su hoja de estilos: una página aparte que se baja solo cuando se abre.
- Los textos, en `src/i18n/levels.en.ts` y `levels.es.ts`: van aparte del diccionario de la app para que viajen solo con esta página.
- Tema `munchkin` en `src/styles/global.css`. En el código la página se llama `Levels`, por lo que cuenta.
- Cada toque se resuelve sobre lo que hay en ese momento (un reductor), no sobre lo último que se dibujó: dos toques seguidos cuentan los dos.
- Solo, no le pregunta nada al backend más que una vez, al abrir, para saber si hay mesa.

## El nombre y la editorial

Munchkin es de Steve Jackson Games. Su política para lo que hacen los fans (<https://www.sjgames.com/general/online_policy.html>, leída el 29/12/2026) dice, sobre las ayudas de juego: que un programa de ayuda se puede hacer «si es para una computadora de tipo PC» y con los avisos de marca; que **«por ahora no permitimos "apps" para dispositivos móviles creadas con nuestro contenido o nuestras marcas»**; y, sobre generadores y otras ayudas, «solo para vos: no podés largarlo al mundo». También piden que nada pueda confundirse con algo oficial.

Cómo queda esto frente a eso:

- **No usa contenido del juego:** ni arte, ni cartas, ni reglas escritas. Usa el nombre.
- **Es una página web, pensada para el teléfono.** Con el nombre del juego y publicada, es lo que esa política no permite. Usada por Ángela y su mesa, se parece más a «solo para vos».
- **Lleva un aviso** que dice de quién es la marca y que no es oficial: al pie del menú y, desde el 1/1/2027, en un cartel la primera vez que se abre. No dice que está hecho «bajo los permisos» de esa política, porque no sería cierto. **El cartel no cambia lo que la política dice:** sirve para que nadie lo tome por algo oficial.

**Publicarlo con el nombre es decisión de Ángela, sabiendo esto.** Si la editorial pidiera sacarlo, se saca o se le cambia el nombre: es una línea en `src/i18n/levels.*.ts` y otra en `src/domain/miniApps.ts`.

## Qué falta

1. **Que Ángela lo pruebe con teléfonos de verdad.** Las cuatro reglas ya las confirmó.
2. **Medir una partida larga con seis teléfonos de verdad.** Con seis jugadores inventados mandando a la vez no se perdió ningún envío: el más lento tardó 3,1 segundos en la dirección temporal y 2,7 contra el backend publicado. Una partida entera, de dos horas, no se midió.

**Publicado el 1/1/2027.** Primero la app, sin la mesa, con el visto bueno de Ángela después de la revisión de la sesión de Volkoteca («si es así, subilo»). Unas horas después, la mesa: el backend (versión 13), a pedido suyo («publicá el backend»), y ese mismo día el arreglo del envío que se perdía y el cartel de «Qué es esto». Lo de «El nombre y la editorial» sigue a la vista.
