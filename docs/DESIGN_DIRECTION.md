# Volko's Ludoteca — Dirección de diseño

Estado: **sin aprobar.** Hay una propuesta en palabras («El estante», 11/12/2026) y la respuesta de Ángela (14/12). Antes de elegir, ella quiere ver pruebas de más de una dirección. Cuando apruebe una, este documento pasa a describir esa sola, como el de volkos-food.

## Lo que pidió Ángela

Del primer mensaje (11/12):

- Una dirección concreta y distintiva, con identidad de juegos de mesa, pensada primero para el celular.
- Nada de dashboard genérico ni de tabla de Notion con otros colores.
- Se copia el proceso de volkos-food, no su diseño.

De su respuesta (14/12):

- Le gusta el estante.
- Tiene que ser accesible, como volkos-food, donde se ve todo de un vistazo.
- Quiere cajas: si es un estante, cada juego con su caja parecida a la real.
- Lo visual no le puede sacar rapidez.
- Dos vistas: la visual, que es la de entrada, y una ordenada como texto.
- Quiere explorar otras direcciones y hacer pruebas.
- Más adelante: al abrir un juego, que salgan todas sus piezas, según lo que tenga.

## Propuesta 1: «El estante»

- **La lista:** una pila de lomos de caja, como cuando se elige de pie frente al estante. Cada lomo trae el nombre con sus mayúsculas exactas y los tres pictogramas del dorso de toda caja: jugadores, minutos y edad.
- **La ficha:** tocar un lomo saca la caja del estante y la abre. Adentro, el reglamento y la app son dos objetos grandes, a un toque. Los relacionados son cajitas con un sello («lo tengo», «encargado»).
- **Los filtros:** un panel «¿Qué jugamos?» al alcance del pulgar. Meeples para decir cuántos somos, un reloj de arena para el tiempo, una pluma para Light y una llama para Intenso. Un dado elige entre lo que quedó.
- **El anotador:** el bloc de puntos de papel, con números a lápiz. Al terminar, la hoja se arranca y va al historial.
- **Material y color:** cartón impreso plano, sin fotorrealismo. Fondo azul noche y la paleta de las piezas de madera (rojo, azul, amarillo, verde, naranja y violeta), afinada desde los colores de Notion.
- **Tipografía:** una variable con eje de ancho, para que «PICTIONARY: VERSIÓN PARA JUGADORES AVANZADOS» entre en un lomo sin cortarse.

Con la respuesta de Ángela, el estante cambia en dos cosas: cada juego muestra su caja ilustrada en lugar de un lomo de color con emoji, y existe la vista de texto.

## Reglas que valen para cualquier dirección

- **Los nombres no se transforman:** nada de pasar todo a mayúsculas. Las mayúsculas de cada nombre son parte del dato.
- **Rapidez primero:** la lista aparece con lo guardado en el dispositivo. Las ilustraciones van en un atlas precargado; ninguna vista espera a la red.
- **Celular primero:** se diseña y se prueba en el teléfono (Android) antes que en la computadora.
- **Dos idiomas:** inglés y castellano, con un interruptor que cada dispositivo recuerda.
- **Lo que se toca no queda marcado:** sin recuadro al tocar y sin anillo azul; quien navega con teclado conserva un anillo con el color de la marca.
- **Todo se apaga con «reducir movimiento».**

## Las cajas

Cada juego necesita su caja dibujada, parecida a la real. Son 113.

- Se hacen por tandas, y la primera son los cinco juegos del Torneo I: TORITO, Wingspan, FLIP 7, 5 TORRES y BLEFF.
- Un juego sin caja todavía muestra su emoji sobre una caja lisa.
- Cómo se generan está por definir. En volkos-food los dibujos salen de fotos de los productos de la casa, con una indicación fija para que todos combinen, y un script los recorta y arma el atlas. Acá haría falta la foto de cada caja, o la tapa oficial como referencia.

## Las pruebas (Sprint 0, 14/12/2026)

Están armadas y se navegan, con los 113 juegos reales. Arriba de la pantalla hay un interruptor, «Prueba de diseño», para pasar de una a otra; desaparece cuando Ángela elija.

Para abrirlas en el teléfono: `npm run dev:local` en la computadora y, con el teléfono en el mismo Wi-Fi, la dirección que muestra la terminal. Un link puede abrir directo una prueba: `?test=shelf` o `?test=deck`.

| | A · Estante | B · Mazo |
|---|---|---|
| Fondo | Azul noche, con estantes de madera | Papel crema |
| Cada juego | Su caja parada en el estante, con el nombre impreso en la caja | Una carta con la caja, el nombre al lado, jugadores y minutos |
| Cuánto entra | Los 113 en poco más de tres pantallas de teléfono | Tres cartas por fila: unas siete pantallas |
| A favor | Se ve todo de un vistazo, como volkos-food | Cada juego dice más sin abrirlo, y el nombre se lee siempre |
| En contra | En una caja chica el nombre queda muy chico | Hay que desplazarse mucho más |

Las dos comparten lo demás, con sus colores:

- **La lista de texto:** una línea por juego, con número, emoji, nombre, jugadores, minutos y complejidad. Se elige con el botón de arriba, y existe sea cual sea la dirección.
- **La ficha:** la caja, el nombre como está escrito, los cuatro datos del dorso de una caja (jugadores, minutos, edad, complejidad), el reglamento y la companion app como dos botones grandes, y después lo personal, cómo se juega, la edición, las piezas y los relacionados con su estado. Las flechas y deslizar el dedo pasan al juego anterior o siguiente de la lista en pantalla.
- **«¿Qué jugamos?»:** un panel que sube desde abajo, con «somos N» en meeples, el tiempo por tramos, el peso, Light, Intenso, tipo y modo. El botón dice cuántos juegos quedan y cambia con cada toque.
- **Abajo, al alcance del pulgar:** buscar, filtros y el dado que elige un juego.
- **Orden:** por número (el de siempre), nombre, puntaje, rejugabilidad, más cortos o más livianos.

### Lo que es provisorio en las pruebas

- **Las cajas de los cinco juegos del torneo** (BLEFF, TORITO, Wingspan, FLIP 7 y 5 TORRES) están dibujadas en código, de memoria: un color, el título y un motivo. No son las tapas reales ni salen de fotos. Sirven para ver cómo queda una caja con arte al lado de las que no lo tienen.
- **Las otras 108** muestran su emoji sobre una caja lisa. Así se va a ver la app el primer día, y cada dirección se juzga también por eso.
- **El color de cada caja lisa** no significa nada: reparte la paleta para que dos vecinas no se parezcan.
- **El tipo de caja** (chica y alta, mediana, grande y cuadrada) se adivina por el formato del juego: solo cartas, chica; con tablero, grande. Tiene que pasar a ser un dato.
- **Los emojis** son los del sistema: en Android se ven distinto que en Windows.
- **Tipografía:** Bricolage Grotesque, variable, que se angosta para los nombres largos.

### Lo que no se probó

Se revisó en un navegador sin ventana: con capturas a 390 × 844 y a 1280 × 760, y recorriéndola como un teléfono Android simulado, con toques. Falta la prueba en un teléfono de verdad: cómo se siente deslizar entre fichas, el teclado sobre la búsqueda y cómo se ven los emojis en Android.

## Más adelante

- Al abrir un juego, sus piezas salen de la caja: dados, meeples, cartas o fichas, según su formato y sus extras.
