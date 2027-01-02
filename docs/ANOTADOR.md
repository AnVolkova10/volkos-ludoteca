# Los anotadores

Un anotador lleva los puntos de una partida en un solo teléfono, ronda por ronda. Los pidió Ángela el 19/12 para el 20/12: «Si no llegamos a hacer todo lo de torneo, quiero llegar a hacer los anotadores de estos juegos. El anotador de Flip 7. El anotador de Torito. Del Wingspan no, lo puedo hacer a mano.»

| Juego | Dirección | Cómo anota |
|---|---|---|
| FLIP 7 | <https://volkoteca.vercel.app/#/anotador/flip7> | Calcula solo: se tocan las cartas que cada uno tiene delante |
| TORITO | <https://volkoteca.vercel.app/#/anotador/torito> | Quién agarró el torito y con qué animal: solo esa persona suma (100 a 50) |
| MUNCHKIN (29/12; publicado el 1/1/2027, con su mesa) | <https://volkoteca.vercel.app/#/anotador/munchkin> | No lleva rondas: cada uno lleva en su teléfono su nivel, su equipo y la suma. Tiene su propio doc: [MUNCHKIN.md](MUNCHKIN.md) |

Se llega también desde la ficha de cada juego, con «Anotador».

## Cómo va

1. Se cargan los jugadores (de 2 a 18). Quedan para la partida siguiente.
2. «Anotar la ronda»: en FLIP 7, jugador por jugador; en TORITO, quién agarró el torito y con qué animal.
3. La tabla muestra el total, lo que dio la última ronda y cuánto falta. Quien va adelante queda marcado.
4. Cuando alguien llega a la meta al terminar una ronda, dice quién ganó: el total más alto, no quien llegó primero.
5. «Rondas» abre la tabla entera. Se puede borrar la última ronda y empezar una partida nueva.

Todo queda guardado en el teléfono que anota. No va a la planilla ni al backend: guardar partidas es del Sprint 4.

## FLIP 7

Con el reglamento de The Op (2024):

- Se suman las cartas de número, del 0 al 12, sin repetir.
- «×2» duplica esa suma.
- Las cartas «+2» a «+10» se suman después.
- Siete números distintos dan 15 puntos más.
- Quien se pasó no suma nada, tenga lo que tenga.
- La partida termina al final de la ronda en que alguien llega a 200.

### Cómo se ve

Con los colores del juego (Ángela, 19/12: «me interesa muchísimo que tengan los colores los números; así es más fácil identificarlos»): el turquesa de la caja, el crema de las cartas, amarillo, rojo y azul oscuro. Cada número lleva el color de su carta, tomado de las fotos de Ángela, y los modificadores van en naranja. Una carta elegida se llena de su color. No se copiaron el logo ni el dibujo de las cartas.

## TORITO

Tiene un anotador propio desde el 22/12. La primera versión de ese día estaba mal y Ángela la corrigió: «Solo hay que sumar uno. No sé por qué los demás también suman animales, si no deberían sumar animales: uno solo es el que suma, el que gana el torito. De última hay que decir quién tiene el espantapájaros. Tiene que ser algo más sencillo y más lindo: ponés "Ana ganó el torito" y ahí se le abre para elegir. Y se juega a 300 puntos, que es el oficial.»

**Cómo anota una ronda,** en tres toques:

1. **¿Quién agarró el torito?** Un botón por jugador. El de quien tiene el espantapájaros lo dice.
2. **¿Con qué animal?** Seis fichas, cada una con el color de sus cartas y su valor.
3. La ronda, dicha de vuelta («Ana, Toro, +100»), y **¿quién se queda con el espantapájaros?**, que se puede no anotar. «Guardar la ronda».

| Animal | Puntos | Color de sus cartas |
|---|---|---|
| Toro | 100 | Rojo |
| Conejo | 90 | Naranja |
| Chancho | 80 | Amarillo |
| Oveja | 70 | Verde |
| Gata | 60 | Celeste |
| Ratón | 50 | Rosa |

Solo suma quien agarró el torito. La tabla muestra el total, cuánto falta, cuántos toritos agarró cada uno, cuántas veces se quedó con el espantapájaros y quién lo tiene ahora; «Rondas» lista quién agarró el torito en cada una y con qué animal. Se juega a 300, y la mesa puede cambiarlo (en el Torneo I jugaron a 200).

**El espantapájaros** (Ángela, 22/12: «Yo tengo el espantapájaros. Llego, agarré el torito rojo, y no sumo puntos. Y el espantapájaros pasa para el que no lo agarró. Por eso está bueno marcar quién se queda con el espantapájaros»):

- Al final de cada ronda se lo lleva quien se quedó sin torito. El anotador recuerda quién lo tiene.
- Si quien lo tiene agarra el torito en la ronda siguiente, no suma: al tocar su nombre, el anotador saltea el animal y anota la ronda en cero. El torito igual le cuenta en sus estadísticas.
- Si en una ronda no se anota quién se lo queda, el anotador deja de saber quién lo tiene, y no le quita puntos a nadie.
- No hay un emoji de espantapájaros: es un dibujo propio, en `src/components/Icon.tsx`.

**De dónde salen las reglas.** Claude no tiene el reglamento: no está escrito en la web (la ficha de la editorial y las tiendas solo lo describen, y el link de la ficha es un video) y en las fotos de Ángela están la caja, las fichas y las cartas, no el manual. Lo que se usó:

- Los valores y los colores, de las cartas (fotos del 22/12).
- De Ángela: solo suma quien agarra el torito, el valor de su animal; se juega a 300; quien tiene el espantapájaros y agarra el torito no suma, y el espantapájaros pasa a quien se quedó sin torito.
- Una tienda (Ludogonia) dice que los demás agarran un torito blanco y negro «para no quedarse sin ficha y poder puntuar». De ahí salió el error de la primera versión, que les sumaba un animal a todos. No es así como se juega.

Queda sin saber, hasta ver el manual: para qué sirven los toritos negros. El anotador no lo necesita.

**Cómo se ve:** el negro de la caja con líneas crema, y tarjetas crema con rojo, naranja y celeste. Los animales son pictogramas comunes (emoji), no los dibujos del juego: no se copió el logo, ni las ilustraciones ni las cartas.

## Confeti al ganar (29/12)

Pedido de Ángela: «en todos los juegos y anotadores que tengo, si alguien gana, que haya confeti». Cae en FLIP 7, en TORITO, en el anotador de MUNCHKIN y en La Campaña del Peón, cada uno con sus colores: los de las cartas, los de las fichas o el azul de la birome. Es una sola pieza, `src/components/Confetti.tsx`, dibujada en un lienzo, sin librería: dura unos tres segundos, no tapa los botones y no cae si el dispositivo pide menos movimiento. Se festeja la victoria que pasa delante de quien mira, no una partida que ya estaba ganada al abrir la página.

**BLEFF no tiene:** hoy no hay un momento en que alguien gana (quien creó la sala termina la partida y los puntos vuelven a cero). Para festejar haría falta que «Terminar la partida» muestre primero quién ganó, y eso es un cambio en su backend. Sin decidir.

## Cómo está hecho

- Las cuentas, en `src/domain/score.ts`, con sus pruebas en `tests/score.test.mjs`.
- La pantalla, en `src/screens/Scorer.tsx`: una página aparte que se baja solo cuando se abre.
- Sumar otro juego es una línea en `SCORED_GAMES` y otra en `src/domain/miniApps.ts`.

## Sumar la partida al torneo (1/1/2027)

Con la clave en el teléfono y una edición del torneo abierta, los anotadores de FLIP 7 y de TORITO muestran **«Sumar al torneo»** desde la primera ronda: abre el formulario de una partida ya completo, con lo que sacó cada una y, desde el 1/1 a la noche, con sus rondas como detalle de la partida (en TORITO, cada ronda con su animal). El detalle, en [TORNEO_APP.md](TORNEO_APP.md), «Cómo quedó la segunda tanda» y «Los ajustes del 1/1 a la noche».
