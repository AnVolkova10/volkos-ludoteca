# La Campaña del Peón, versión web de prueba

Una muestra, hecha el 28/12/2026 a pedido de Ángela, para mostrarle a la editorial Yovosgalo cómo se vería en la web uno de sus juegos de imprimir: La Campaña del Peón, un juego para una persona, de tirar un dado y anotar. La hizo Claude desde otra sesión, con su permiso. **Desde el 29/12 la ficha del juego la enlaza,** a pedido de Ángela, para acordarse de que existe (`src/domain/miniApps.ts`). El link de la ficha no lleva la llave: quien entra por ahí ve que no hay ninguna hoja, salvo en un dispositivo que ya la abrió con su link.

Se abre en `#/peon`. En esta computadora lee la hoja de `.data/peon/`. Publicada, solo abre con el link que lleva la llave (ver «Cómo se muestra»).

## De quién es cada cosa

- **El juego, sus reglas y sus hojas son de la editorial.** La hoja (el tablero de la Campaña N.º 1) nunca va a git tal cual: vive en `.data/peon/`, que git ignora.
- **Lo que hay en el repo es nuestro:** el motor de reglas escrito con nuestras palabras, la pantalla, los dibujos y las pruebas, que usan tableros inventados.
- **Publicar esta página hace público** el nombre del juego, el crédito a sus autores y el resumen de reglas del botón «?»: esos textos viajan en el archivo de la página aunque no haya hoja. El tablero no.

## Cómo se ve

Como lo que es, sin copiarlo: una hoja blanca impresa, jugada con birome.

- **Lo impreso, en tinta negra:** tablero reglado con las casillas oscuras rayadas, signos propios de un solo trazo (`src/screens/PawnArt.tsx`), letra Bodoni Moda. No hay emojis ni dibujos del juego.
- **Lo que hace quien juega, en azul birome:** una cruz en cada casilla usada, una raya sobre lo que se agarró, la línea del recorrido del turno, las vidas y las monedas escritas a mano (el número viejo se tacha y el nuevo se escribe en el mismo lugar) y lo que pasó, anotado al pie. Letra Caveat.
- **Se mueve:** el dado es un cubo que salta, rueda y cae en el número, que ya estaba decidido; el peón camina casilla por casilla; la batalla y el cofre se tiran cuando el peón llega (primero el dado propio, después el del rival, que es negro); los caminos posibles son flechas azules a lo largo de todo el recorrido, y se puede tocar cualquier casilla del camino. Con «menos movimiento» activado en el sistema no hay esperas.
- **Entra entera en la pantalla,** sin scrollear: apilada en el celular; en una pantalla ancha, el tablero a la izquierda y lo demás al costado. Nada se corre de lugar cuando cambia un número o se tira el dado.
- Tema `peon` en `src/styles/global.css`. Los textos, en `src/i18n/pawn.en.ts` y `pawn.es.ts`: van aparte del diccionario de la app para que viajen solo con esta página.

## Las reglas, como quedaron

El motor está en `src/domain/pawn.ts`, sin pantalla, y cada regla tiene su prueba en `tests/pawn.test.mjs`. Una hoja es solo datos (`PawnLevel`): sumar otra es cargar un archivo.

- Con 1, 3 o 5 el peón avanza esa cantidad en línea recta; con 4 o 6, en diagonal; con 2, un salto de caballo.
- Se elige una dirección y se sigue en ella. En el borde, con pasos por dar, se gira.
- Todo lo que se pisa cuenta. El caballo salta: cuenta solo donde cae.
- Volver a pisar una casilla usada se paga: tres veces una moneda, dos veces una vida, y una sexta no se puede.
- Hay que liberar a la pieza enjaulada, con la llave o con 8 monedas, y llegar a la salida o a una casilla de al lado.
- No hay «deshacer», a propósito: es lo que hace que una partida ganada valga.

### Lo que el reglamento no dice, o deja abierto

Son decisiones, casi todas constantes con nombre en `PAWN_RULES`, para cambiarlas en un solo lugar. **Hay que preguntárselas a la editorial.**

| Duda | Cómo quedó | Dónde |
|---|---|---|
| ¿Hay que elegir una dirección que complete el movimiento, si la hay? | No: cualquier dirección vale (aclaración del autor) | `mustCompleteWhenPossible` |
| Con el 2, ¿un salto de caballo o dos? | Uno, en L | `knightJumps` |
| ¿Las cinco pasadas por casillas usadas son por hoja o por casilla? | Por hoja | `revisits` |
| Al girar en el borde, ¿se puede volver por donde se vino? | No, salvo que sea la única salida | `directions` |
| La jaula, sin llave y con menos de 8 monedas | No pasa nada; se puede volver | `land` |
| Una casilla usada en el camino y sin monedas para pagarla | Esa dirección no se ofrece | `reach` |
| Lo mismo, pero las monedas se perdieron en una batalla de ese mismo movimiento | El peón se detiene antes de la casilla y el movimiento termina | `runPawn` |
| Quedarse sin vidas a mitad de un movimiento | Se pierde ahí | `land` |
| Perder monedas que no se tienen | Quedan en cero | `land` |
| Comprar vidas con monedas entre hojas | No está: la muestra es una sola hoja | |

El detalle de cada una está en `.data/peon/REGLAS.md`, fuera de git.

## Cómo se muestra

La hoja no se sube tal cual. Se **sella**: se cifra en un archivo que nadie puede leer sin la llave, y la llave viaja solo dentro del link.

```
node scripts/seal-pawn.mjs --hasta AAAA-MM-DD   # cifra .data/peon/*.json en public/peon/hojas.sealed
node scripts/seal-pawn.mjs --quitar             # borra el archivo sellado
```

- El link queda escrito en `.data/peon/link.txt` y no se imprime en pantalla. La llave se guarda en `.data/peon/llave.txt` para que el link no cambie al volver a sellar.
- Para que el link funcione hay que commitear `public/peon/hojas.sealed` y publicar. **Es un push y lo decide Ángela.**
- Sin la llave, la página dice que no hay ninguna hoja. Con una llave equivocada, lo mismo.
- **La fecha de `--hasta` es un cartel, no un candado.** Pasado ese día (por el calendario de Buenos Aires) la página avisa que la muestra ya no está, pero quien tenga el link y sepa cómo puede seguir abriendo el archivo. **Lo que la baja de verdad es `--quitar` y publicar.**
- El archivo sellado queda en el historial de git aunque después se borre; sin la llave es ilegible.
- **Nunca publicar una carpeta `dist` armada en esta computadora:** el build local lee `.data/peon/` y lleva la hoja adentro, sin cifrar. El sitio se publica solo desde git.
- La vista previa al compartir el link es la de Volkoteca, como en cualquier dirección del sitio.

## Qué falta

- Ángela comparó el tablero con su hoja impresa, confirmó el crédito a los autores con el reglamento y lo jugó en su celular (28/12).
- Las dudas de reglas de la tabla de arriba, para la editorial.
- Si la editorial dice que sí: las demás hojas, comparar puntajes de la hoja de la semana y comprar vidas con monedas entre hojas.
- Bajar la muestra cuando corresponda: `node scripts/seal-pawn.mjs --quitar`, y publicar.
