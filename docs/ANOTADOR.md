# Los anotadores

Un anotador lleva los puntos de una partida en un solo teléfono, ronda por ronda. Los pidió Ángela el 19/12 para el 20/12: «Si no llegamos a hacer todo lo de torneo, quiero llegar a hacer los anotadores de estos juegos. El anotador de Flip 7. El anotador de Torito. Del Wingspan no, lo puedo hacer a mano.»

| Juego | Dirección | Cómo anota |
|---|---|---|
| FLIP 7 | <https://volkoteca.vercel.app/#/anotador/flip7> | Calcula solo: se tocan las cartas que cada uno tiene delante |
| TORITO | <https://volkoteca.vercel.app/#/anotador/torito> | Se escriben los puntos de cada uno, que pueden ser negativos |

Se llega también desde la ficha de cada juego, con «Anotador».

## Cómo va

1. Se cargan los jugadores (de 2 a 18). Quedan para la partida siguiente.
2. «Anotar la ronda»: en FLIP 7, jugador por jugador; en TORITO, todos en una pantalla.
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

El puntaje de TORITO (Neptuno Games, 2025) no está escrito en ningún lugar que se pueda leer: ni en la página de la editorial ni en las tiendas, y el link de la ficha es un video. Por eso no calcula: se anotan los puntos que dice el reglamento de la caja. La meta se escribe al cargar los jugadores; vacía, la mesa decide cuándo termina.

Cuando Ángela diga cómo se puntúa, el anotador puede calcularlo solo, como el de FLIP 7.

## Cómo está hecho

- Las cuentas, en `src/domain/score.ts`, con sus pruebas en `tests/score.test.mjs`.
- La pantalla, en `src/screens/Scorer.tsx`: una página aparte que se baja solo cuando se abre.
- Sumar otro juego es una línea en `SCORED_GAMES` y otra en `src/domain/miniApps.ts`.
