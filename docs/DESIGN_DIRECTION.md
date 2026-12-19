# Volkoteca — El estante

Dirección vigente desde el 18/12/2026. Ángela probó dos direcciones (el estante sobre azul noche y un mazo de cartas sobre papel) y eligió el estante, con los colores claros: el azul no le gustó.

## Idea

Abrir la app es pararse frente al estante de los juegos. Cada caja está ahí, parada en su lugar, y se ven todas de un vistazo.

## Decisiones

- **Todo a la vista.** Los 114 juegos entran en poco más de tres pantallas de teléfono, cada caja en su estante de madera, en el orden de la colección.
- **Cada juego, su caja.** Ángela quiere que cada juego tenga su caja dibujada, parecida a la real. Mientras no la tenga, muestra su emoji sobre una caja lisa. Así se ve la app el primer día.
- **Azul oscuro, bajo un cielo** (Ángela, 19/12: «al final volví al azul oscuro, pero me gustaría un fondo re esotérico, galaxiano, universo»). El 18/12 había elegido los colores claros, sobre papel crema; un día después pidió la app en azul oscuro con una galaxia de fondo. El azul noche plano del Sprint 0 sigue descartado: este lleva cielo.
- **Dos vistas.** La de entrada es el estante. La otra es una lista de texto, una línea por juego, con número, emoji, nombre, jugadores, minutos y complejidad.
- **Lo visual no le saca rapidez.** La lista aparece con lo guardado en el dispositivo y ninguna vista espera a la red.
- **Los nombres no se transforman.** Nunca se pasan a mayúsculas: las de cada nombre son parte del dato. Un nombre largo se achica un poco para entrar en su caja antes de cortarse.
- **La ficha en vez de la tabla.** Tocar una caja la saca del estante: la caja, el nombre como está escrito y los cuatro datos del dorso de toda caja (jugadores, minutos, edad y complejidad). El reglamento y la companion app son dos botones grandes, a un toque. Después vienen lo personal, cómo se juega, la edición, las piezas y los relacionados, cada uno con su estado como un sello.
- **De una ficha a la otra sin volver.** Las flechas, o deslizar el dedo, pasan al juego anterior o siguiente de la lista en pantalla. «Atrás» cierra la ficha y la lista sigue donde estaba.
- **«¿Qué jugamos?» al alcance del pulgar.** Abajo están la búsqueda, los filtros y un dado que elige un juego. El panel sube desde abajo: «somos N» en meeples, el tiempo por tramos, el peso, Light, Intenso, tipo y modo. Su botón dice cuántos juegos quedan y cambia con cada toque.

## Lenguaje visual

- **Color:** azul muy oscuro de fondo, superficies en azul un poco más claro, letras en blanco cálido, rojo para la acción principal y madera para los estantes.
- **El cielo:** detrás de todo está la Vía Láctea, dibujada por la propia app, sin imágenes (`src/app/sky.ts`): una franja de estrellas que cruza el cielo, con el centro cálido. Ángela la eligió entre cinco el 19/12; las otras cuatro (nebulosa, aurora, constelaciones, eclipse) quedaron en el historial del repo.
- **La biblioteca es de madera azul oscuro,** con sus vetas, y está parada sobre una base cuadriculada medio transparente que se desvanece hacia los bordes. Los estantes de la vista 2D son del mismo azul.
- **Un juego prestado** se ve en su lugar, casi sin color y algo transparente, y dice quién lo tiene.
- **Modesta y moderna** (Ángela, 19/12: «sin tanto color fuerte», «que no sea tan colorinche»). El color está en las cajas, que son las de verdad; la interfaz no compite con ellas. Las etiquetas usan los tonos apagados que Notion da en fondo oscuro. Hay un solo acento, arena, y lo que está elegido se marca con un velo claro. Los paneles son vidrio esmerilado sobre el cielo.
- **La vista 2D es la misma biblioteca, de frente y plana:** las cajas de la 3D acostadas en pilas, en estantes del ancho de la pantalla.
- **Tipografía:** Bricolage Grotesque, variable, que se angosta para los nombres largos. Números tabulares.
- **Tres maneras de mirar la misma colección:** la biblioteca en 3D, entera en la pantalla y sin scroll, que es la que abre una compu; el estante en 2D, que abre un teléfono; y la lista. En la 3D cada caja tiene el color y el tamaño de la de verdad, con su nombre en el lomo; se agarra manteniéndola apretada, y con el botón derecho se gira una caja (clic) o la cámara (arrastrando).
- **El teclado nunca tapa lo que se está escribiendo.** El buscador, el panel de la clave y el formulario están pegados abajo, al alcance del pulgar, y suben con el teclado.
- **Pictogramas propios:** el meeple, el reloj de arena, la torta de la edad, la pesa, la pluma (Light) y la llama (Intenso).
- **Emojis:** son los del sistema. En Android se ven distinto que en Windows, y una bandera puede verse como dos letras.
- **Movimiento:** la ficha y el panel suben al abrirse y una caja se levanta al tocarla. Todo se apaga con «reducir movimiento».
- **Nada queda marcado al tocar:** sin recuadro ni anillo; quien navega con teclado conserva un anillo rojo.
- **Dos idiomas:** inglés y castellano, con un interruptor que cada dispositivo recuerda.

## Las cajas

Son 114 y se hacen por tandas. La primera son los cinco juegos del Torneo I: BLEFF, TORITO, Wingspan, FLIP 7 y 5 TORRES.

- **Hoy esas cinco están dibujadas en código, de memoria:** un color, el título y un motivo. No son las tapas reales ni salen de fotos.
- **Las otras 109** muestran su emoji sobre una caja lisa. El color de una caja lisa no significa nada: reparte la paleta para que dos vecinas no se parezcan.
- **El tipo de caja** (chica y alta, mediana, grande y cuadrada) se adivina por el formato del juego: solo cartas, chica; con tablero, grande. Tiene que pasar a ser un dato de cada juego.
- **Cómo se hacen las de verdad** está por definir. En volkos-food los dibujos salen de fotos de los productos de la casa, con una indicación fija para que todos combinen, y un script los recorta y arma un atlas. Acá hace falta la foto de cada caja, de frente y de lomo.

## Las mini apps llevan los colores de su juego (19/12)

Una mini app puede dejar el cielo de la app y vestirse como su juego: es un nombre de tema en la raíz de la página, que cambia las variables de color, las esquinas y la letra (`src/app/theme.ts`, y el final de `src/styles/global.css`).

- **BLEFF:** papel de diario `#e7e0ce`, tinta `#1b1917`, rojo `#b5261e`. Letra de diccionario (Georgia) y, para lo que se escribe a mano, Caveat.
- **FLIP 7:** turquesa `#0f9c99`, crema `#f6ead6`, amarillo `#ffd23f`, rojo `#dd3b27`, azul oscuro `#2a2466`. Un color por número, del 0 al 12, tomado de las cartas.
- **Regla:** se toman colores y se arman formas propias. No se copia el logo, ni un dibujo, ni una carta ni un tablero.

## Lo que se descartó

- **El fondo azul noche** del primer estante.
- **El mazo:** una carta por juego, con jugadores y minutos. Decía más de cada juego sin abrirlo, pero eran unas siete pantallas contra tres.

## Lo que se probó

En un navegador sin ventana (Edge): capturas a 360 × 780 y a 1280 × 760, y un recorrido como un teléfono Android simulado, con toques. Ángela lo probó después y eligió esta dirección. Lo que nadie midió todavía es cómo se ve con las cajas reales.

## Más adelante

- Al abrir un juego, sus piezas salen de la caja: dados, meeples, cartas o fichas, según su formato y sus extras (Ángela, 14/12).
