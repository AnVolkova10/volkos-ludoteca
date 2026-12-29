# El contador de niveles

Pedido de Ángela el 28/12/2026, hecho el 29/12 por Claude desde otra sesión, con su permiso. Es para su mesa: reemplaza las fichas con las que lleva el nivel y el equipo en Munchkin, su juego favorito. **Primera etapa: un solo teléfono, sin backend.** La mesa compartida es la segunda (ver «Qué falta»).

Se abre en `#/niveles`. **Ninguna ficha lo enlaza todavía** (no figura en `src/domain/miniApps.ts`).

## De dónde sale

Ángela lo anota con fichas redondas: rojas o azules para el nivel (rojo mujer, azul varón) y amarillas para el poder del equipo. Lo que le cuesta es tener siempre a mano el total. Con sus palabras: quiere «el nivel, el poder y el total de esas dos, que es el daño que hacés», con «botones fáciles de bajar y subir», en horizontal, ocupando toda la pantalla, con el número de la fuerza bien grande y los botones más chicos.

Eligió entre bocetos, en tres vueltas: la pantalla del total arriba; después acostada; y al final la que lleva la mesa en una tira abajo. Dejó afuera a propósito la pelea (lo que se tira en un combate) y las fichas verdes que usa para las armas que elige sumar o no.

## Cómo va

- **La fuerza** ocupa media pantalla: es el nivel más el equipo, y se lee desde enfrente.
- **El nivel y el equipo** van al lado, cada uno con un «−» y un «+».
- **El género** se cambia tocándolo. El nivel toma su color: rojo o azul, como la ficha.
- **«Morí»** saca el equipo y deja el nivel. Durante diez segundos, en el mismo lugar, se puede deshacer.
- Al llegar al nivel 10 aparece un sello: «¡Ganaste!».
- El botón de los tres puntos abre lo que se usa poco: cómo funciona, partida nueva (pregunta antes), el idioma y la vuelta a Volkoteca.
- Lo que se lleva queda guardado en el dispositivo.
- La pantalla no se apaga mientras la página está abierta, **cuando el navegador lo permite**: solo en una dirección segura (el sitio publicado, o `localhost`). Probando desde el celular con la dirección de la red de casa, se apaga como siempre. El menú lo dice solo cuando es cierto.
- Parado, el teléfono muestra lo mismo apilado: la fuerza arriba, después el nivel y el equipo.

## Cómo se ve

Como las fichas que reemplaza, sobre el pergamino y la tinta negra de un mapa de mazmorra: el nivel en el color de la ficha de quien juega, el equipo en dorado. Los números, en Grenze Gotisch; lo demás, en la letra de la app. Los dibujos (la calavera, los tres puntos) son propios.

**No lleva el nombre, el arte ni ninguna carta de ningún juego.** El título de la página es «Contador de niveles».

Nada se corre de lugar cuando cambia un número: cada cifra tiene su caja, medida desde la pantalla, y solo se vuelve a dibujar el número. Medido el 29/12 en un navegador sin interfaz, en diez tamaños (acostado de 568 × 260 a 1366 × 700 y parado de 320 × 520 a 390 × 760), en los dos idiomas, con una, dos y tres cifras, al morir y con el menú abierto: la página no se desplaza, ningún número toca un botón y las cajas no se mueven. La misma prueba toca los botones y lee los números: suma, muerte, deshacer y lo que queda al recargar. **Lo que esa prueba no ve:** la muesca, las barras del navegador y el giro de un teléfono de verdad; eso lo prueba Ángela con el suyo.

## Las reglas que usa

Están en `LEVEL_RULES`, en `src/domain/levels.ts`, para cambiarlas en un solo lugar. **Claude las escribió de memoria: falta que Ángela las confirme con su reglamento.**

| Regla | Valor | Confirmada |
|---|---|---|
| Nivel con el que se empieza, y el más bajo | 1 | No |
| Nivel que gana la partida | 10 | No |
| Al morir se pierde el equipo y se conserva el nivel | Sí | No |
| En una pelea puede ayudar un solo jugador (para la segunda etapa) | 1 | No |

El equipo va de 0 a 99. El tope es para un dedo distraído, no una regla. Un bono negativo no se lleva.

## Cómo está hecho

- Las cuentas, en `src/domain/levels.ts`, con sus pruebas en `tests/levels.test.mjs`.
- La pantalla, en `src/screens/Levels.tsx`, con su hoja de estilos: una página aparte que se baja solo cuando se abre.
- Los textos, en `src/i18n/levels.en.ts` y `levels.es.ts`: van aparte del diccionario de la app para que viajen solo con esta página.
- Tema `levels` en `src/styles/global.css`.
- Cada toque se resuelve sobre lo que hay en ese momento (un reductor), no sobre lo último que se dibujó: dos toques seguidos cuentan los dos.
- No le pregunta nada al backend.

## Qué falta

1. **Que Ángela lo pruebe** y confirme las cuatro reglas de la tabla.
2. **La mesa** (segunda etapa, sin hacer): una tira abajo con la fuerza de los demás y cuánto suman juntos; se toca a quien ayuda y su fuerza se suma a la propia. Necesita que los teléfonos compartan una sala con código, como BLEFF, y por eso un cambio en el backend.
3. **Decidir si la ficha del juego lo enlaza,** como hacen los anotadores.
4. **Antes de publicarlo,** leer la política de Steve Jackson Games para aportes de fans (<https://sjgames.com/general/online_policy.html>): Munchkin es de ellos y tienen su propio contador.
