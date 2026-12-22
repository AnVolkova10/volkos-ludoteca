# Los anotadores

Un anotador lleva los puntos de una partida en un solo teléfono, ronda por ronda. Los pidió Ángela el 19/12 para el 20/12: «Si no llegamos a hacer todo lo de torneo, quiero llegar a hacer los anotadores de estos juegos. El anotador de Flip 7. El anotador de Torito. Del Wingspan no, lo puedo hacer a mano.»

| Juego | Dirección | Cómo anota |
|---|---|---|
| FLIP 7 | <https://volkoteca.vercel.app/#/anotador/flip7> | Calcula solo: se tocan las cartas que cada uno tiene delante |
| TORITO | <https://volkoteca.vercel.app/#/anotador/torito> | Un toque por jugador: el animal que puntúa (100 a 50) o el espantapájaros |

Se llega también desde la ficha de cada juego, con «Anotador».

## Cómo va

1. Se cargan los jugadores (de 2 a 18). Quedan para la partida siguiente.
2. «Anotar la ronda»: en FLIP 7, jugador por jugador; en TORITO, todos en una pantalla, un toque cada uno.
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

Desde el 22/12 tiene un anotador propio (Ángela: «así como hicimos con el Bleff, personalicemos el anotador de Torito; anotar sabiendo que solo se suma 100, 90, 80, 70, 60 y 50; los colores, los animales»).

**Cómo anota:** todos en una pantalla, un toque por jugador. Cada fila tiene los seis animales con su valor y su color, y el espantapájaros:

| Animal | Puntos | Color de sus cartas |
|---|---|---|
| Toro | 100 | Rojo |
| Conejo | 90 | Naranja |
| Chancho | 80 | Amarillo |
| Oveja | 70 | Verde |
| Gata | 60 | Celeste |
| Ratón | 50 | Rosa |
| Espantapájaros | 0 | No puntúa esa ronda |

Además se puede marcar quién agarró el torito rojo, uno por ronda: no suma puntos, queda anotado. La tabla muestra cuántos toritos rojos lleva cada uno, y la de rondas, quién lo agarró en cada una. La ronda no se guarda hasta que todos tienen un animal o el espantapájaros. La meta la pone la mesa (en el Torneo I jugaron a 200).

**De dónde salen las reglas.** El reglamento no está escrito en ningún lugar que se pueda leer en la web: la ficha de la editorial y las tiendas solo lo describen, y el link de la ficha es un video. Lo que se usó:

- Los valores y los colores, de las cartas de Ángela (sus fotos del 22/12).
- De la descripción de una tienda (Ludogonia): quien junta 9 cartas del mismo animal agarra el torito rojo; los demás tienen que agarrar un torito blanco y negro «para no quedarse sin ficha y poder puntuar»; quien se equivoca o se queda sin ficha se lleva el espantapájaros, «lo que provoca que no puedas puntuar en esta ronda».
- De Ángela: solo se suman 100, 90, 80, 70, 60 y 50.

Lo que no se sabe por escrito, y el anotador no necesita: qué animal puntúa quien agarró un torito negro (se toca el que corresponda) y a cuántos puntos se juega según el reglamento.

**Cómo se ve:** el negro de la caja con líneas crema, y tarjetas crema con rojo, naranja y celeste. Los animales son pictogramas comunes (emoji), no los dibujos del juego: no se copió el logo, ni las ilustraciones ni las cartas.

## Cómo está hecho

- Las cuentas, en `src/domain/score.ts`, con sus pruebas en `tests/score.test.mjs`.
- La pantalla, en `src/screens/Scorer.tsx`: una página aparte que se baja solo cuando se abre.
- Sumar otro juego es una línea en `SCORED_GAMES` y otra en `src/domain/miniApps.ts`.
