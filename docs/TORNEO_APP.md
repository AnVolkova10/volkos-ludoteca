# El torneo en la app: primera versión

**Propuesta de Claude, del 1/1/2027. Ángela la aprobó ese mismo día** y pidió empezar por la primera tanda: lo que contestó está en «[Lo que contestó Ángela](#lo-que-contestó-ángela)». Es el informe que pidió ese día, para charlarlo antes de construir. Cómo quedó construido se anota al final y en el [TODO](../TODO.md).

Lo que ya estaba definido del torneo está en [TORNEO.md](TORNEO.md); cómo salió la primera edición, en [TORNEO_I_2026-12-20.md](TORNEO_I_2026-12-20.md).

## El pedido

Ángela, 1/1/2027:

> Preparame un informe de cómo anotar los torneos o unir los torneos a la Volkoteca. Mañana podemos hacer la carga en vivo y hoy puedo cargar los del torneo pasado. También que haya una cuestión dentro de los juegos, onda historial; que cada persona tenga su id. Hagamos algo grande pero manejable mañana. Quiero dejarte trabajando haciendo todo este feature de agregar torneo. Incluso también podríamos, desde los anotadores que vamos a usar, preguntar si querés sumarlo al torneo, ¿se entiende? Así no tenemos que subir a mano (algunos serán a mano porque no tienen anotadores todavía). Charlemos una primera versión y después podemos ver qué features le agregamos.

## La idea en una línea

**Una partida es la pieza de todo.** Una partida guardada dice qué juego, cuándo, quiénes y cómo salió cada uno. Con eso sola ya hay historial en la ficha del juego. Si además lleva el nombre de un torneo, suma a la tabla de ese torneo. El torneo no guarda puntos propios: la tabla se calcula de sus partidas, así corregir una partida corrige la tabla.

## Qué se guarda

Tres pestañas nuevas en la planilla.

| Pestaña | Una fila es | Qué lleva |
|---|---|---|
| `People` | una persona | Su id (`P1`, `P2`…, fijo, que no se reusa), el nombre con que se la anota, su color y si sigue activa |
| `Events` | una edición del torneo | Su id, el nombre («Torneo II»), la fecha, quiénes participan, los juegos en orden con su disciplina, y si está abierta o cerrada |
| `Plays` | una partida | Su id, el juego, la fecha, el torneo (vacío si es una partida suelta), y por cada persona: su resultado en el juego, su puesto y sus puntos de torneo. Además, de dónde vino (a mano o de un anotador) y, si vino de un anotador, la hoja entera |

- **Cada persona con su id.** El nombre se puede corregir después (Ailo → Aylo) sin tocar ninguna partida.
- **Una partida tiene sus propios jugadores.** Si un día hay dos mesas del mismo juego, son dos partidas del mismo torneo, cada una con su gente.
- **La disciplina va en el torneo,** elegida de las nueve, y no como dato nuevo de cada juego. Es menos trabajo y alcanza para esta versión.

## Los puntos de torneo

- **Por defecto, como en el Torneo I:** con cuatro en la mesa, 4 / 3 / 2 / 1; con cinco, 5 / 4 / 3 / 2 / 1. El primero se lleva tantos puntos como jugadores hay.
- **Empate:** los empatados se reparten los puntos de sus puestos, como hicieron Ant y Yani en 5 TORRES (3,5 cada una).
- **Siempre se pueden corregir a mano** antes de guardar: lo que la mesa acuerde es lo que vale.

## Las pantallas

1. **Torneo** (`#/torneo`): las ediciones. Cada una abre su tabla general, sus juegos en orden y cómo salió cada uno.
2. **Nueva edición:** nombre, fecha, quiénes vienen (se eligen de las personas, o se suma una nueva ahí mismo) y los juegos con su disciplina.
3. **Cargar una partida a mano:** se elige el juego y, para cada persona, lo que sacó en el juego o directamente su puesto. La app propone los puestos y los puntos de torneo; se corrigen si hace falta y se guarda.
4. **«Sumar al torneo» desde un anotador:** al terminar una partida de FLIP 7 o de TORITO, si hay una edición abierta y el teléfono tiene la clave, aparece el botón. Empareja los nombres del anotador con las personas (pregunta por los que no reconoce) y guarda la partida con su hoja. En BLEFF, desde el teléfono de quien creó la sala, con los puntos que la sala muestra en ese momento.
5. **Historial en la ficha de cada juego:** sus partidas, con fecha, quién ganó, los resultados y de qué torneo fueron.
6. **Personas:** la lista, con su color, para sumar, renombrar o dar de baja.

Cargar y corregir pide la clave, como editar un juego.

## Qué queda afuera de esta versión

Para después, cuando esto ande: las insignias y los premios digitales, el Wrapped, la vista para la tele, el perfil de habilidades de cada persona, la final conjunta con su escala propia, armar las mesas y la rotación, las convocatorias, y la disciplina como dato de cada juego de la colección. MUNCHKIN dice quién ganó pero no ordena al resto: sus partidas se cargan a mano.

## Cómo se haría, en dos tandas

1. **Primera, para cargar el Torneo I:** las tres pestañas, el backend que las lee y las guarda, personas, ediciones, la carga a mano, la tabla general y el historial en la ficha.
2. **Segunda, para el 2/1:** «Sumar al torneo» desde FLIP 7, TORITO y BLEFF. Si no llega, ese día se carga todo a mano con la primera tanda.

Las dos piden publicar el backend otra vez, con el mismo procedimiento de siempre: probado antes en una dirección temporal, con una mesa de BLEFF de prueba, y con la vuelta atrás a un comando.

## Lo que contestó Ángela

Ángela, 1/1/2027, después de leer el informe:

> Sí, el 1 me parece bien. Mañana probablemente seamos 6, así que no pasa nada. Es una sola mesa, sí. El torneo 1 lo cargo yo. Empecemos por la primera tanda. Y agregamos una tercera tanda que quiero un poco cambiar lo visual porque siento que no me gustó cómo quedó. Haría una mezcla de cómo quedó ahora. Modo azul, espacio, con la prolijidad que usamos en el blef. Siento que lo quiero más sobrio, más moderno. Ahora quedó muy hecho con IA el diseño. Pero bueno, vamos para la tercera tanda. Empezar la primera tanda. Incluso si querés, hagamos lo siguiente. Hagámoslo en otra rama. Igual vos subilo porque no voy a estar en casa. Entonces cuando hagas todos los cambios quiero verlo reflejado en producción. Así lo veo desde mi casa. […] Hacé otra rama así que se llame torneo o bueno, lo que sea. Porque bueno, estamos haciendo una feature muy grande que es anexar todo el tema torneo. Pero subirlo igual y de última hacemos rollback.

| Qué | Qué decidió |
|---|---|
| Quién ve el torneo sin la clave | **Se ve sin clave,** con los nombres cortos con que se anotan. Cargar y corregir, solo con clave |
| Cómo es el encuentro del 2/1 | **Probablemente seis personas, en una sola mesa.** Los juegos no los dijo |
| Quién carga el Torneo I | **Ella, a mano.** Los datos están en [TORNEO_I_2026-12-20.md](TORNEO_I_2026-12-20.md) |
| Los empates | No dijo nada en contra: se reparten los puntos, y se pueden corregir a mano |
| Por dónde se empieza | Por la primera tanda |
| Una tercera tanda | **Cambiar lo visual de la app:** no le gustó cómo quedó, lo siente «muy hecho con IA». Quiere una mezcla de lo de ahora: el modo azul, el espacio, con la prolijidad de BLEFF; más sobrio, más moderno. **Se charla antes de tocar nada** |
| Cómo se trabaja | En una rama aparte, `torneo`. Se sube igual, y cuando está todo se publica, para que lo vea sin estar en su casa. Si algo sale mal, se vuelve atrás |

Lo que hace Claude con eso: el trabajo va en la rama `torneo`, subida a GitHub commit por commit; cuando la primera tanda pasa todas las pruebas, se une a `main` con una sola unión, que es lo que se publica. La vuelta atrás es deshacer esa unión y volver el backend a la versión anterior; lo que Ángela haya cargado queda en la planilla.
