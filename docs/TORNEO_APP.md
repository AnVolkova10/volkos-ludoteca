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

## Cómo quedó la primera tanda (1/1/2027)

Hecha en la rama `torneo`. El backend quedó publicado ese día (versión 14), y la app también, al unir la rama a `main` (la unión es el commit `4bb070e`).

### Qué hay

| Dónde | Qué |
|---|---|
| El trofeo de la barra de abajo de la colección, o `#/torneo` | **El torneo:** las ediciones (cada una con su día, cuánta gente, si está abierta o cerrada y quién va ganando o ganó), las personas, y las últimas partidas cargadas |
| `#/torneo/T1` (hasta el 1/1 a la noche, `E1`) | **Una edición:** su tabla (el puesto, cada persona con su color, lo que le dio cada juego y el total) y sus juegos en orden, cada uno con su disciplina y cómo salió. Con la clave: cargar la partida de cada juego, corregirla, cargar una de un juego que no estaba en el plan, editar la edición, cerrarla o abrirla de nuevo |
| `#/torneo/partida` | **Cargar o corregir una partida:** el juego, la edición (o ninguna: partida suelta), el día, y una línea por persona con lo que sacó en el juego, su puesto y sus puntos de torneo. Con la clave. También anula una partida cargada por error |
| `#/torneo/edicion` | **Armar o editar una edición:** nombre, día, quiénes juegan (tocando su nombre; una persona nueva se suma ahí mismo), el color de cada una en esa edición, y los juegos en orden con su disciplina. Con la clave. También la borra |
| `#/torneo/personas` | **Las personas:** cada una con su id (`P1`, `P2`…), su nombre y su color. Con la clave: sumar, corregir el nombre o el color, dar de baja y reactivar |
| La ficha de cada juego | **«Partidas»:** el historial de ese juego, de la más nueva a la más vieja, con el día, la edición (o «Partida suelta»), los puestos y lo que sacó cada una. Con la clave, cargar una partida de ese juego desde ahí. Un juego sin partidas no muestra nada a quien solo mira |

Sin la clave se ve todo y no se puede cambiar nada, como decidió Ángela. La clave es la misma de editar un juego, y se pide desde la misma página.

### Cómo se carga una partida

- **Si el juego tiene puntaje,** se escribe lo que sacó cada una: los puestos y los puntos de torneo se completan solos. Con el mismo puntaje comparten el puesto (dos primeras, nadie segunda) y se reparten los puntos: en 5 TORRES, 40 y 40 dan 3,5 cada una.
- **Si no tiene puntaje,** se deja vacío y se escriben los puestos. Vacío quiere decir «no se anotó»: nunca es 0.
- **Lo que la mesa acuerde vale:** un puesto o un punto se escribe encima, y desde ahí quedan como se escribieron. «Volver a calcular» los devuelve a lo que da la cuenta.
- **«Gana el puntaje más bajo»,** para los juegos en que gana quien menos suma.
- **Una partida de una edición** arranca con toda la gente de esa edición y con el día de la edición; quien no jugó se saca con la cruz.
- **Desde la ficha de un juego** arranca suelta, salvo que haya una edición abierta con fecha de hoy.
- **La nota** es para lo que no entra en un número: «Se jugó a 200».

### Lo que todavía no se deshace desde la pantalla

- **Una partida anulada** deja de contar y de verse, y queda en la planilla con su número. No hay pantalla para traerla de vuelta: se carga de nuevo.
- **Una edición borrada** tampoco vuelve desde la pantalla. Por eso solo se puede borrar una edición sin partidas: con partidas, la página pide anularlas primero.
- **Una persona dada de baja** sí se reactiva, desde Personas.

### Quien mira desde su teléfono

Una página del torneo abierta vuelve a leer sola: cuando se la vuelve a mirar, al pasar de una pantalla a otra, y cada un minuto mientras está a la vista. Una invitada con la tabla abierta ve una partida recién cargada en un minuto, más o menos, sin tocar nada.

### Cómo está hecho

- **La planilla:** las tres pestañas, `People`, `Events` y `Plays`, creadas vacías con `npm run sheets -- add-tournament-tabs`. Sus columnas, en [MODELO_DE_DATOS.md](MODELO_DE_DATOS.md).
- **El backend** (`apps-script/Tournament.gs`): `getTournament` lee todo sin clave, en un pedido aparte del de la colección; `savePerson`, `saveEvent` y `savePlay` guardan con la clave. Una fila se guarda entera y nunca se borra. Lo que lee la app de la colección no cambió.
- **Un guardado que llega dos veces agrega una sola fila.** La app reintenta sola cuando no tuvo respuesta; cada fila nueva lleva un número propio y el backend reconoce la repetida. Sin eso, una partida podía contar dos veces.
- **La app:** las reglas (puestos, puntos, tabla), en `src/domain/tournament.ts`, sin pantalla; lo que se lee y se guarda, en `src/store/useTournament.ts`, con su copia en el dispositivo; las pantallas, en `src/tournament/`, una por archivo, y la página que las une en `src/screens/Tournament.tsx`. El torneo se baja aparte: quien solo mira la colección no lo carga hasta abrir una ficha.
- **Lo visual** usa lo que ya había: el cielo azul de la app y la columna de BLEFF. No se rediseñó nada de lo existente: eso es la tercera tanda, y se charla antes.

### Cómo se probó

- `npm run lint`, `npm test` (244 de 244; 37 son del torneo) y `npm run build`.
- **En un navegador, sobre una copia local de la planilla,** con un teléfono simulado de 360 de ancho, 58 de 58. Se cargó el Torneo I por pantalla, como lo va a cargar Ángela: las cuatro personas (con «Ailo» corregido a «Aylo», que conserva su id), la edición con sus cuatro juegos y disciplinas, Wingspan y BLEFF solo con puestos, TORITO con puntajes y su nota, 5 TORRES con el empate en 40. **La tabla dio 14,5, 10, 9,5 y 6,** como fue. Además: corregir una partida y que la tabla la siga, volver a calcular, anular una partida, cerrar la edición, una segunda edición con seis personas en una mesa (con dos sumadas desde la edición, cada una con un color distinto, y un empate en el tercer puesto), el historial en la ficha de TORITO, una partida suelta cargada desde la ficha, un segundo teléfono sin clave que lee y no puede cambiar nada, y el inglés.
- **Una respuesta perdida:** con la respuesta de un guardado cortada dos veces seguidas, la partida quedó cargada una sola vez.
- **En una copia local, nada de eso tocó la planilla de verdad.**
- **El backend, antes de pasarlo al vivo,** en una dirección temporal: las verificaciones de siempre y 24 del torneo, con personas, una edición y una partida inventadas que se sacan al terminar; una mesa de BLEFF de cuatro, dos rondas. Después, lo mismo sobre el vivo. La planilla quedó como estaba: 114 juegos, y el torneo vacío.
- **En el sitio publicado, solo mirando** (10 de 10): el trofeo está en la barra de abajo y la colección entra en un teléfono de 360; el torneo abre vacío y ofrece la clave; sin clave no se puede armar una edición, sumar una persona ni abrir el formulario de una partida; la ficha de TORITO no muestra «Partidas» ni cómo cargar; los títulos de pestaña son los de la tabla. Y lo que ya había sigue andando ahí: los anotadores 36 de 36, BLEFF con cuatro teléfonos 44 de 44, el anotador de MUNCHKIN 12 de 12 (sin la mesa).
- **No se cargó nada por la pantalla del sitio publicado, a propósito:** habría dejado personas y partidas de prueba en la planilla de verdad, que no se pueden sacar desde la app, y los ids de Ángela habrían empezado después de esos. Que el guardado anda en el backend publicado lo prueban sus verificaciones, con filas que se sacan solas.
- **No probado:** en un teléfono de verdad; la mesa de MUNCHKIN en el backend nuevo (había una persona sentada y no se la tocó; su código no cambió).

### Para volver atrás

- **La app:** deshacer la unión de la rama `torneo` en `main` (`git revert -m 1 4bb070e`), y subir.
- **El backend:** `npm run backend:release -- promote 13 "volver a antes del torneo"`. La versión 14 solo suma acciones: la app vieja anda igual con cualquiera de las dos.
- **Lo que Ángela haya cargado queda en la planilla,** en sus tres pestañas, con cualquiera de las dos vueltas.

## Cómo quedó la segunda tanda (1/1/2027)

«Sumar al torneo» desde los anotadores, para no cargar a mano lo que ya se anotó. No hizo falta publicar el backend otra vez: la versión 14 ya guardaba de dónde vino una partida y su hoja.

### Qué hay

- **En el anotador de FLIP 7 y en el de TORITO,** desde la primera ronda, el botón **«Sumar al torneo»**. Cuando la partida terminó es el botón principal; antes, uno secundario (la mesa puede cortar antes de llegar a los puntos).
- **En BLEFF,** en el teléfono de quien creó la sala, desde que empezó la primera ronda, con los puntos que la sala muestra en ese momento.
- **El botón aparece solo** si ese teléfono tiene la clave y hay una edición abierta. Quien no tiene la clave no lo ve, y su teléfono no le pregunta nada al backend.
- **Al tocarlo se abre el formulario de una partida, ya completo:** el juego, la edición abierta, y cada persona con lo que sacó; los puestos y los puntos de torneo, calculados. Se revisa, se corrige lo que haga falta y se guarda. Al guardar vuelve al anotador, o a la sala.
- **Los nombres del anotador se emparejan solos** con las personas de la edición cuando se llaman igual, sin importar mayúsculas ni acentos («aylo» es Aylo). Si algún nombre no es de nadie, antes del formulario pregunta **«¿Quién es quién?»**: se elige a quién corresponde, o «No la sumo».
- **La misma partida no se suma dos veces.** Después de sumarla el botón dice «Ya está en el torneo. Actualizarla»: tocarlo de nuevo abre esa misma partida con los puntos de ahora y la corrige. «Partida nueva» en el anotador empieza otra, que se suma aparte. Esto lo recuerda el teléfono desde el que se sumó.
- **Una partida anulada desde el torneo y sumada otra vez desde su anotador vuelve a contar,** como la misma partida (arreglado el 1/1: antes quedaba anulada sin avisar).
- **En BLEFF hay que sumar antes de «Terminar la partida»:** terminar pone los puntos en cero, y la sala ya no tiene qué sumar. Otra partida en la misma sala se suma aparte, no corrige la anterior.
- **Va a la edición abierta más nueva.** Con dos ediciones abiertas, a la de fecha más reciente; en el formulario se puede cambiar.
- **De qué anotador vino** queda guardado con la partida (`source`). Desde el 1/1 a la noche, las rondas de FLIP 7 y de TORITO van como el detalle de la partida y se ven en la edición y en la ficha (antes se guardaba la hoja cruda, sin mostrarla).

MUNCHKIN no tiene el botón: su anotador dice quién ganó pero no ordena al resto, y se carga a mano.

### Cómo está hecho

- `src/tournament/SendToTournament.tsx` es el botón, el mismo para los tres; cada anotador le dice su juego, sus jugadores y sus puntos. `src/tournament/handoff.ts` lleva la partida del anotador al formulario y recuerda qué se sumó. `src/tournament/FromScorer.tsx` empareja los nombres y abre el formulario de siempre (`PlayForm.tsx`), ya completo.
- En `src/screens/Scorer.tsx` y `src/screens/Bleff.tsx` se sumaron el botón y, en el anotador, un número por partida (para saber que dos toques son la misma).

### Cómo se probó

- `npm run lint`, `npm test` (245 de 245) y `npm run build`.
- **En un navegador, sobre una copia local,** 30 de 30 (con la anulada que se suma de nuevo y la segunda partida de BLEFF en la misma sala): FLIP 7 terminado con un nombre que no coincide (pregunta quién es, y sigue); el formulario abre con el juego, la edición, los puntajes, un empate en el segundo puesto con 2,5 cada una; guardar vuelve al anotador; sumarla de nuevo con una ronda más corrige la misma partida y sigue habiendo una; «Partida nueva» ofrece sumar otra; TORITO con todos los nombres conocidos va directo al formulario; la tabla cuenta las dos; sin la clave el anotador no ofrece nada ni le pregunta nada al backend; BLEFF desde el teléfono de quien creó la sala, con los tres que están en la sala; con la edición cerrada no ofrece nada.
- Lo que ya había, otra vez sobre la misma versión: la primera tanda 58 de 58, los anotadores 36 de 36, BLEFF con cuatro teléfonos 44 de 44.
- **Publicada el 1/1/2027** (la unión es el commit `26f0e8e`). En el sitio publicado, otra vez solo mirando: el torneo 10 de 10, los anotadores 36 de 36, BLEFF con cuatro teléfonos 44 de 44, el anotador de MUNCHKIN 12 de 12.
- **No probado:** en un teléfono de verdad. **Y el botón «Sumar al torneo» no se vio en el sitio publicado:** aparece solo con una edición abierta, y la planilla de verdad todavía no tiene ninguna; armar una de prueba habría dejado filas que no se pueden sacar desde la app. Se probó en la copia local, con el mismo código.
- **Para volver atrás solo esta tanda:** `git revert -m 1 26f0e8e` y subir. El backend no cambia.

## Los ajustes del 1/1 a la noche

Ángela, 1/1/2027, después de probar lo publicado:

> Bueno, quiero que las personas se pueda agregarle un color secundario. Fíjate que el color sea seleccionable. No sé cómo... Ay, ¿cómo está hecho? O sea, decime cómo está hecho. O ponemos todos los colores posibles que se puedan seleccionar en los juegos. Me parece lo más sensato, un select de un montón de colores que generalmente se seleccionan en un juego. Podemos usar como referencia el Hues and Cues, que tiene 10 colores. Ahí hay 10 colores, hay gris, blanco, negro. Y fijarnos otros colores que suelen estar en los juegos, como ponerle en el Catán está el marrón. Bueno, fíjate que no quede ningún juego afuera. Después, no sé, el Wingspan, si bien hay un celeste en el Wingspan, para mí corresponde al azul, ¿entendés? No inventemos. En el Wingspan hay un celeste, un verde claro, bueno, es azul y verde. Bien. Después yo quiero que cada torneo que anotemos se anote con un ID, o que me dejes ponerle el ID, porque cada torneo, ponele, el torneo 1 le puse T1, le quiero poner de nombre T1. Pero ponele el de mañana, tal vez se llame torneo 2. Entonces quiero que el nombre se mantenga, pero que los ID sean iguales. Torneo 1, torneo 2, o si encontrás una nomenclatura mejor, prefiero usar esa. Tal vez en inglés, pero el tournament es larguísimo. Fijémonos que podemos poner ahí, elegí lo mejor. Ahora voy a cargar el torneo 1. Ponele, a ver si estamos al tanto. Por ejemplo, en el torneo 1, bueno, se anota los puntos por cada uno. Dijimos que se pueden poner puntos con comas si hay empate. Y después, por ejemplo, el torito, si se puede ir anotando cómo fue desarrollándose la partida mejor. Si no, no pasa nada. En el Wingspan también, si es posible, me gustaría que cada uno puedas anotar realmente lo que pasó, ¿viste? Ahora puedo ir a la partida de Wingspan y ver, bueno, sacó tanto en huevo, sacó tanto. Investigar los que se juegan en el torneo 1 y fíjate cómo se anota. Ahora, en el torneo 2 voy a agregar un juego que no tengo en los juegos de mesa, que va a ser buscar el patito. Tal vez lo deberíamos agregar como un juego de mesa, pienso, para que podamos agregarlo. Igual el torneo 2 lo vamos a anotar después probablemente, pero si lo puedo anotar en el mismo momento, joya. Es búsqueda del patito. Voy a tirar 5 patitos a una pileta y vamos a buscarlo, bucear y buscarlo. Me parece un juego de... como es de deporte, de agilidad, ¿viste? Destreza. Sí, era yo. Estuve probando el backend. Si no hiciste la segunda tanda, haz la segunda tanda con estas modificaciones. Y si ya hiciste la segunda tanda, haz estas modificaciones. Y si querés, después de estas modificaciones, charlemos la mejora visual. Incluso podés darme 5 opciones.

### Qué se hizo con cada cosa

| Qué pidió | Cómo quedó |
|---|---|
| Los colores que se eligen en los juegos | **Once:** rojo, naranja, amarillo, verde, azul, violeta, rosa, marrón, negro, blanco y gris. Entraron negro y blanco; salió el turquesa, que era un tono (como ella dijo del celeste de Wingspan: es azul). Negro y blanco llevan un borde, para que se vean sobre el fondo |
| Que no quede ningún juego afuera | Se revisaron las fichas de HUES AND CUES, Catan (con su extensión de 5 y 6), Carcassonne (con la sexta ficha de su primera expansión), Ticket to Ride y Wingspan: todos sus colores están en la lista. **No verificado:** los diez de HUES AND CUES completos; su reglamento dice «diez colores» y nombra seis (gris, amarillo, rojo, blanco, rosa y verde); el azul sale en una reseña; el negro no se pudo confirmar en una fuente |
| Un color secundario para cada persona | Cada persona tiene su color y, si quiere, un segundo. **Cómo lo entendió Claude:** el segundo es el que lleva cuando el suyo no está en el juego o lo tiene otra; al sentarse en una edición con su color ocupado toma el segundo, y si también está ocupado, uno libre. En Personas se ven los dos, el segundo más chico |
| Que el color sea seleccionable | En cada lugar donde hay un color se abre la lista entera, con el nombre del elegido al lado. En la edición, tocar el color de una persona abre sus colores; los que llevan las demás no se pueden elegir. Antes un toque pasaba al siguiente y no se entendía |
| Un id para cada torneo | **`T1`, `T2`…**: la T de torneo y su número, que se lee igual en castellano y en inglés. Al armar una edición se propone el siguiente y se puede escribir otro; después no cambia. El nombre es aparte y se cambia cuando quiera («Torneo I», «T1» o lo que sea). Se muestra junto al día, en la lista y en la edición, y es su dirección: `#/torneo/T1` |
| Anotar cómo se desarrolló una partida | **El detalle:** en el formulario de una partida, «Anotar el detalle» abre líneas, cada una con un valor por persona. Una línea es una ronda o una cosa que cuenta el juego. El resultado de cada persona se completa con la suma de sus líneas, y se puede corregir. Queda plegado debajo de la partida, en la edición y en la ficha del juego |
| Cómo se anota cada juego del Torneo I | **Wingspan:** las seis líneas de su hoja de puntaje: aves, cartas de bonificación, objetivos de final de ronda, huevos, comida en cartas y cartas solapadas (los nombres en castellano son una propuesta: no se pudo ver la hoja de la edición en castellano). **TORITO y FLIP 7:** por rondas; desde su anotador las rondas llegan solas (TORITO, con el animal de cada una). **5 TORRES:** sin hoja propia; su puntaje, según una transcripción del reglamento y no el oficial, suma las cartas de cada torre (doble si tiene remate), una torre principal, y resta por la pila de derribo: se puede anotar con líneas a mano, y la partida siguiente arranca con las líneas de la última cargada a mano. **BLEFF:** la sala guarda solo los puntos, no hay detalle |
| El Torneo I ya jugado | Ángela tiene los totales de TORITO y de 5 TORRES y los puestos de Wingspan y BLEFF: el detalle se puede sumar después, corrigiendo la partida, cuando tenga las fotos de las hojas |
| «Búsqueda del patito» (desde el 2/1, «Búsqueda de patitos») | **Espera su visto bueno.** Está armada la vista previa para sumarlo como juego 115 de la colección, sin escribir nada. Una partida necesita un juego de la colección; sumarlo ahí es lo que ella propuso, y queda para siempre con su número y en la biblioteca |

### Cómo está hecho

- **La planilla:** una columna nueva al final de `People`, `color2`. La agregó `npm run sheets -- add-tournament-tabs`, que ahora también agrega una columna que falta en una pestaña que ya está, con copia antes; lo demás no se movió.
- **El backend, versión 15:** `savePerson` guarda el segundo color; `saveEvent` da a una edición nueva el número que pide, o el siguiente, y rechaza uno ya usado (`id_taken`); `getTournament` contesta el detalle de cada partida. Una edición que hubiera quedado guardada como `E1` se lee y se encuentra como `T1`: no hizo falta tocar ninguna fila.
- **El detalle** va en la columna `sheet` de la partida, que ya existía: un texto con las líneas. Antes ahí iba la hoja cruda del anotador, que no se mostraba.
- **La app:** las reglas nuevas (qué color lleva alguien en una edición, el número siguiente, las líneas y su suma), en `src/domain/tournament.ts`; el selector de colores, en `src/tournament/ColorPicker.tsx`; el detalle, en `PlayForm.tsx` (cargarlo) y `PlayCard.tsx` (verlo).

### Cómo se probó

- `npm run lint`, `npm test` (256 de 256) y `npm run build`.
- **En un navegador, sobre una copia local con el torneo vacío,** 88 de 88: los once colores, el segundo color (se guarda, se agrega después, no puede ser el primero), el Torneo I cargado por pantalla con Wingspan por sus seis líneas (80, 75, 70 y 60, y de ahí los puestos y los puntos), 5 TORRES con una línea que resta (43 y −3 dan 40), la tabla en 14,5, 10, 9,5 y 6; el número de la edición (propone el 1, avisa de uno usado, una de prueba como `T99`, y la siguiente elegida como `T2`); alguien con el color ocupado se sienta con su segundo color; los colores de una persona en la edición se abren y los ocupados no se eligen; el detalle plegado en la edición y en la ficha; la partida siguiente de un juego arranca con las líneas de la anterior; todo entra en un teléfono de 360.
- **«Sumar al torneo»,** 35 de 35: FLIP 7 llega con sus rondas como detalle y al sumarlo de nuevo con una ronda más tiene cuatro; TORITO, con «Ronda 2 · Conejo»; la edición muestra cómo fue, ronda por ronda.
- **El backend, antes de pasarlo al vivo** y después sobre el vivo: todas las verificaciones, con las nuevas del torneo (segundo color, el número que se pide, el detalle); una mesa de BLEFF de cuatro, dos rondas. La planilla quedó como estaba, con el torneo vacío.
- **En el sitio publicado, solo mirando:** el torneo 10 de 10, los anotadores 36 de 36, BLEFF con cuatro teléfonos 44 de 44.
- **No probado:** en un teléfono de verdad. En un iPhone el teclado de números no tiene signo menos: una línea que resta quizá no se pueda escribir ahí. Tampoco se guardó nada por la pantalla del sitio publicado, a propósito.
- **Para volver atrás solo esto,** la app y el backend van juntos: `git revert -m 1 048bcde` y subir, y `npm run backend:release -- promote 14`. **Solo sirve mientras no haya ninguna edición cargada:** el backend anterior no sabe leer una edición `T1` (la daría por fila rota y rechazaría sus partidas), y la app anterior no la sabe abrir ni conoce el negro y el blanco. Con una edición ya cargada no se vuelve atrás: se arregla hacia adelante.

## Los ajustes del 2/1

Ángela, 2/1/2027, después de leer cómo quedaron los del 1/1:

> t1 con minnucula supongo el id no? id con mayuscula??? jaja
> es importante que el torneo aparezca el mes que se hizo, es un dato importante, por ejemplo en enero van a haber 2, entonces era torneo 2 y 3 pero saber q esos se hicieron en enero.
>
> bueno voy a anotar el torneo 1 pero quiero checkear que esto esta asi y sino lo modifcamos:
> wingspan veo que lo hiciste bien. (ahora q lo pienso lo voy a anotar mañana porque el wingspan me quedo alla y ahi estan l,os puntos pero quiero deja todo loisto para naotar alla)
> torito bien con sus rondas el problema es que no usamos el anotador esa vez, lo podria simular ahora y anotarlo. tmb me gustaria esto de que por modificar (solo yo obvio) las cosas, onda, ahora voy a naotar los que tnego aca y mañana anoto el winfspan onda q se pueda de ultima anotar los puestos y losp untos ganados sin poner el detalle y q tmb pueda vovler a naotar eso, ademas ona especie de actualizacion del juego peude ser, o tal ez una vez q gano algtuien no sep uede modificar? como lo tenemos ahora?
> flip 7 lo mismo podria modificarlo igual justo el flip7 no lo jugamos al ifnal, fue un torneo de 4.
> y el bleff tengo uan foto de como quedo todo, jugamos hasta la o hasta el finla, supongo q ahi si solo el resultado xq es ir ganando puntos y no hsta tan marcado los turnos
>
> de esas 5 opciones quiero ejemplos visuales eso te pedi porfa, maso menos pasame unos ejemplos visuales de lo q te parezca del a pagina o como te parezca. no hace falta full implementar pero quiero ver el look and feel.
>
> sobre nbsuqueda del patito: que se llame Búsqueda de patitos. asi como los escribi no full mayus
> podriamos inventar una etiqueta nueva que sea MIA Volkova game o algo asi dame 10 opciones tmb relacionado con ravenna de ultima
> max 6 personas q aparezca onda objeto xq solo son 5 patitos

| Qué dijo | Qué se hizo |
|---|---|
| El mes en que se hizo cada torneo | **Las ediciones se listan bajo su mes** («Enero 2027», «Diciembre 2026»), el mes más nuevo primero. El día se lee con el mes en letras («20 dic 2026») en la lista, en las partidas y en la ficha; la cabecera de una edición lo escribe entero («T1 · 20 de diciembre de 2026»). Sale de la fecha de la edición: ni la planilla ni el backend cambiaron |
| Cargar ahora y completar después | **Ya se podía, y se probó:** una partida se guarda solo con puestos (los puntos de torneo salen solos) y «Corregir» la abre otra vez para sumarle los puntajes o el detalle. Al sumar el detalle los puntajes se completan con la suma y los puestos quedan como estaban; si no coinciden, «Volver a calcular» |
| «¿Una vez que ganó alguien no se puede modificar?» | **Se puede siempre,** con la clave, también con la edición cerrada. Cerrar solo la marca como terminada («ganó» en vez de «va ganando») y hace que los anotadores dejen de ofrecerla; se abre de nuevo con un toque |
| TORITO, que se anotó sin el anotador | **Dos caminos, y se elige uno:** simularlo en el anotador y «Sumar al torneo» (llega con sus rondas), o cargarlo a mano y escribir las rondas como líneas del detalle. Los dos juntos serían dos partidas. Para el primero se arregló un detalle: una partida que se pasa a otra edición en el formulario toma el día de esa edición, mientras nadie haya cambiado el día a mano |
| FLIP 7 y BLEFF | FLIP 7 no se jugó en el Torneo I. BLEFF va a mano, con los puntos finales de su foto |
| «t1 con minúscula… id con mayúscula???» | **No se tocó: se le preguntó qué quiso decir.** El id es `T1`, como `P1` y `M1` |
| Ejemplos visuales de las cinco opciones | **Entregados como capturas,** sin tocar ningún estilo de la app. Ver el [TODO](../TODO.md), «Tercera tanda» |
| «Búsqueda de patitos» | El nombre, así; hasta 6 personas. Sigue en vista previa: faltan el nombre de la etiqueta propia, qué quiso decir con «que aparezca onda objeto» y su sí |
| Una etiqueta para sus propios juegos | Diez nombres propuestos, como una editorial de la lista `publisher`. Falta que elija |

Probado: `npm run lint`, `npm test` (257 de 257) y `npm run build`; en un navegador sobre una copia local con el torneo vacío, 96 de 96 (los meses en el inicio; una partida de BLEFF cargada solo con puestos que recibe su detalle después, con la edición cerrada, y la tabla sigue igual; una partida que cambia de edición toma su día, y un día cambiado a mano se queda) y «Sumar al torneo» 35 de 35. Para volver atrás solo esto: `git revert af67097` y subir; el backend no cambió.

Ángela, 2/1/2027, después de ver los cinco ejemplos:

> a ver vamos a hacer un popurri de estilos me gutaron todos peeeero:
> Volkoteca Originals jajaj amo por ahora ese jajaj en rojo
> […]
> ah ok la mayus su es igual pa todos
>
> bueno estilos me gusta mucho esto de dia y noche
> me gusto la simpleza de carta estelas y las fuentes y el grafico tmb haceme 5 ejemplos mezclando las 2 y tmb mostrame como quedan las pantallas de estantes y 3d las 3 vistas, mientras tanto contentamoe si puedo ir anotando cosas ya que todo esto es solo visual

- **La etiqueta de sus juegos:** «Volkoteca Originals», en rojo. Se crea con el alta de «Búsqueda de patitos».
- **El id:** queda con mayúscula, igual para personas, ediciones y partidas.
- **Lo visual:** le gustan Día y noche, y de Carta estelar la simpleza, la letra y el gráfico. Se le entregaron cinco mezclas de las dos, con las tres vistas, la ficha y el torneo, de día y de noche. Ver el [TODO](../TODO.md), «Tercera tanda».
- **Cargar mientras tanto:** sí; las maquetas están fuera de la app y no tocan los datos ni el sitio.

Ángela, 2/1/2027, después de ver las cinco mezclas:

> cosas:
>
> el grafico me gusta un agregado mas como como se fue dando en el tiempo pero me gusta q la tabla aparezca amo q usemos los iconos para decir el juego la tabla es secundaria/terciaria viene depsues
>
> ahora como esta me gusta mucho incluso podria abrir se onda el detatalle el grafico
>
> quiero que la contelacion sea el dia en el que estamos (osea tenemos que hacer las 12 constelaciones y tomar q dia estamos te va?) y ahi mostrar por ejemplo ahora mismo mostrariamos capri
>
> del 1 me gusta la constalacion, pero no me gustan las pills me gustan las tabs del 2 y en consecuente el 3
> me gusta ria q desde el cel se pueda acercar y alejar con el efecto de dos dedos como en cualquier mapa
>
> el 3 me gusta mas esa fuente y el uso de los pesos yu los colores mucho mas lindo
>
> la bblioteca en claro deberia ser clara. pienso q tal vez podriamos probar otro color claro dame 5 ejemplos el azul esta bien
>
> probaria el fondo cuadriculado pero con mucha mas transparencia tambien probaria 7 fondos distintcos simil esos pero que no molesten mucho
>
> solo eso rescato del 4 probar algun fondo mas piolita modernos loco nuevo pero q no moelste a la vision
>
> ese fondo me gusta del 5!!!!! pero no me gusta el color tercieario ese dorado q le pusiste a vver con estas cosas q te dije dae 5 opciones mas sabiendo tod olo q me gusta
>
> PERO ANTES necesito que agregues y me avises asi ya lo puedo cartar modfica el 5 torres asi como hiciste con el wingspan que sea usando el reglamento, fijate q el link esta leelo de ahiy de ahi salen las 4 formas dep untuar/restar puntos al final del a partida asi como hiciste en el wingspan

| Qué dijo | Qué se hizo |
|---|---|
| 5 TORRES como Wingspan, con su reglamento | **Hecho y publicado primero.** Del reglamento oficial del link de la colección (Deep Print Games, v1.0), las cuatro cuentas del final: 1 punto por carta de una torre sin remate; 2 por carta de una torre con remate (la carta 0); 1 más por cada carta de la torre principal; y la pila de derribo, que resta 1 por la primera carta, 2 por la segunda, 3 por la tercera. En cada línea se escriben los puntos |
| (no lo pidió; hacía falta para lo anterior) | **Una línea puede restar:** marcada «Resta», descuenta lo que se escribe, sin signo menos. La de derribo ya viene marcada. Se guarda como valor negativo y la línea lleva anotado que resta, así que sigue restando aunque no le haya sacado nada a nadie. La planilla y el backend no cambiaron |
| Acercar y alejar con dos dedos, como en un mapa | **Hecho en la biblioteca 3D.** **Cómo lo entendió Claude:** lo dijo hablando de las vistas, y la 3D es la que en un teléfono se ve chica. El estante y la lista ya se agrandan con el gesto del navegador |
| El gráfico, la tabla y los íconos | **Confirmado el 2/1 («primero tabla en torneo»):** el torneo queda como está hoy, con la tabla primero y los íconos de los juegos; el gráfico de cómo se fue dando es un agregado que va después, plegado como el detalle. Está así en las capturas; en la app todavía no está |
| La constelación del día, las pestañas, la letra de la 3, el celeste de la 5, sin dorado, la biblioteca clara, los fondos | Es la base de la tercera ronda de capturas: siete fondos y cinco opciones. Ver el [TODO](../TODO.md), «Tercera tanda» |

Probado: `npm run lint`, `npm test` (259 de 259) y `npm run build`; en un navegador sobre una copia local, el torneo 105 de 105 (5 TORRES abre con sus cuatro líneas y solo la de derribo resta; 4, 24, 15 y 3 dan 40; con «Resta» apagado suma; la partida siguiente recuerda la línea que resta; una pila de derribo en 0, guardada antes de que la línea lo anotara, sigue restando), «Sumar al torneo» 35 de 35, los anotadores 36 de 36, la biblioteca 3D con dos dedos 21 de 21 (con la clave: un segundo dedo junto a una caja agarrada la devuelve a su lugar, y el acomodo guardado queda igual) y con el mouse 5 de 5. En el sitio publicado, solo mirando: el torneo 10 de 10, los anotadores 36 de 36 y la biblioteca 3D con dos dedos 16 de 16. **No probado en un teléfono de verdad.** Para volver atrás: `git revert 9b2b88c 94f5666` (los dos dedos), `git revert 9b2b88c 3dd0698` (la línea que resta) o `git revert ba37dab` (las líneas de 5 TORRES), y subir; el backend no cambió.

La partida de 5 TORRES del Torneo I la cargó Ángela con la primera versión de las líneas, de nombres largos («Torres sin remate (1 por carta)»…), y con el derribo en negativo: está bien sumada. La partida siguiente de 5 TORRES va a abrir con esos nombres largos, que son los de la última cargada a mano; se pueden escribir encima.

Desde el 2/1 el Torneo I está cargado en la planilla (4 personas, 1 edición, 4 partidas): la vuelta atrás de los ajustes del 1/1 a la noche ya no corre, como dice más arriba.

Ángela, 2/1/2027, a la noche, con dos capturas (el torneo con sus dos ediciones, y unas cajas de la mesa de la 3D):

> nuevos cambios:
> en 3d del celu tambien me gustaria q si matenes un dedo sin tocar una caja que cambie el punto de vista se entiende ue pueda girar rotar y eso se entiende? es algo normal que se suele hacer apretando un dedo por fuera de un juego
> ok lo del figurine pero entonces hagamos una cajita chiquita y q la difernecia sea que es chiquita pero vertical
>
> ronda visual nueva:
>
> me gustan los puntos (la tecera) con un poqui mas de transparencia si ahi estan al 100 que esten en un 70
>
> biblioteca celeste!
> me gusta el azul vivo pero con fondo puntitos
> ahora capriocrnio pero ya agregaste el de todos los meses? me gusto como esta podes mostrarme los otros 11?
> en el detalle ademas del grafi o q mas podemos poner?
> primero tabla en torneo
>
> y estas cosas:
>
> tambien necesito que se pueda filtrar muuuuchas mas cosas creo q filtramos por muy pocas, osea en mo notion basicamente podia filtrar por todas las caracteristicas bueno quiero lo mismo incluso me gustaria poder filtrar desde quien tiene mis juegos ponele ahora aldi tiene como 8 me gustaria poder filtrar cuales tiene
> quiero que mejoremos las cajas 3d! que se vean mejores y charlemos tmb como mejorar el apilado mas real y todo mas real tipo a vecesp uedo apilar algo casi en el aire o que si saco algo de abajo se rompe toda la pila, busquemos formas mas reales de la parte 3d propone 5 mejoras como minimo
> tambien no entiendo el color segundario de la caja prefiero x el  momento q tengan un color y de ultima q el secudnario sea una especie de sompbra del primario

Hecho y publicado ese día: girar la 3D con un dedo, la cajita parada para un juego sin caja, cada caja de un solo color y «Más filtros». Mostrado en capturas: cómo queda el diseño con lo que eligió y las doce constelaciones. Charlado, sin construir: qué más va en el detalle del torneo y cómo hacer más reales las cajas y el apilado. El detalle de cada cosa, en el [TODO](../TODO.md). Probado: `npm run lint`, `npm test` (262 de 262) y `npm run build`; la 3D con dedos 26 de 26 y con mouse 5 de 5, los filtros 15 de 15, los anotadores 36 de 36, en la copia local; en el sitio publicado, solo mirando: la 3D 21 de 21, los filtros 15 de 15, el torneo 10 de 10. **No probado en un teléfono de verdad.** Para volver atrás: `git revert 34cc49a` (los filtros) o `git revert b771b55` (los tres cambios de la 3D), y subir.

Ángela, 2/1/2027, más tarde, al ver el diseño elegido, las ideas para el detalle y las propuestas de la 3D:

> siiiiiiiiii me mecnantan todos esos detalles de ltorneo ponelo todo y tmb abramos una seccion de estadisticas totales de todos los torneos.
> ok a las prpuestas de las cajas todas me nencantan hace todas si queres si empeza por alguans pero arma plan y hace todas.
>
> 1. hermoso el diseño si ya hacelo primero esto q todo.
> 2. las dos
> 3. este dejame aca una lsita de todo lo q podemos poner y una lista de todo lo q podemos poner en la nueva seccion de estadistica y tmb quiero un boton para borrar la p1 que soy yo, osea un boton de sacar de las estadisticas generales al p1 peude ser? solo para tener a mano si no quiero q aparezca q gano todo jeje
> 4. exacto tu propuesta me va
> 5. aaa si!!! jajaj que en desktop se veia todo en una columna y no aprovechaba el ancho!!! tiene que ser responsive!!!!

Qué se hizo con eso, y en qué orden (el que ella pidió): primero el diseño nuevo de toda la app ([DESIGN_DIRECTION.md](DESIGN_DIRECTION.md)); después el torneo («Cómo se fue dando», las estadísticas de todos los torneos con el botón para sacarse, y las dos columnas en la compu); y por último las siete mejoras de la 3D, una por una. El detalle y las pruebas de cada cosa, en el [TODO](../TODO.md).

- **Las cuentas del torneo** están en `src/domain/stats.ts`, sin pantalla y con sus pruebas: nada se guarda, todo sale de las partidas, así que corregir una partida corrige cada dato.
- **Las pantallas:** `src/tournament/EventStory.tsx` (lo plegado bajo la tabla), `Chart.tsx` (el gráfico, que sirve para una edición y para todas) y `StatsPage.tsx`.

Ángela, más tarde esa madrugada del 2/1/2027, desde el teléfono, armando el Torneo II:

> veo que falta creatividad (donde pongo el hues and clues sino) se te ocuren alguno mas?
>
> y el redoble o que es un juego medio light? que es el redoblo?
>
> necesito anotador para el cartofgrafos al final de la partida (asi como hicimso con el wingspan y el 5 torres) ya que tienen disititnas formas de puntos, el lidera tu tribu podria ser por rondas como el torito y el redoblo no me acuerdo si hay q hacer algo personalizado lo hacemos el munchkin con la app ya estamos busqueda de patiiso no necesita es rapida
>
> anotador pero solo para el otrneo no app especial como los demas
>
> bueno cuando temrines todo lo que te pedi publica todo asi lo pruebo en el cel desde la cama me voy a dormir muak gracias

Hecho: la décima disciplina, «Creatividad» (backend versión 16), y las seis líneas de Cartógrafos. Contestado: qué es redoblo y cómo se anotan LIDERA TU TRIBU y redoblo. El detalle, en el [TODO](../TODO.md).

Ángela, 2/1/2027, al ver las estadísticas publicadas y la lista de lo que se podía sumar:

> siii suma todo l oque se puede sumar a ambas estadisitcasss y agrega mas si podes
>
> el frafico tiene q empezar la lines en el 0,0 porfa me hace mal q mepeicen flotando
>
> por haora esta bien el boton me hubiera jugstado q lo hagas mas disfrita porfi, hacelo mas discreto
>
> por el momento solo creativdad fisico y deporte es destreza digamos hacelo q tedije

Hecho: los gráficos salen del cero; siete datos más en «Cómo se fue dando»; en las estadísticas, los filtros de año y de disciplina, la ficha de cada persona, el comparador, los premios de cada año y «Para el recuerdo»; y el botón para sacarse pasó a ser un ojito gris al lado de los filtros, sin cartel. No se agregan más disciplinas: lo físico y lo deportivo es «Destreza y reflejos». No se pudo sumar lo que tarda cada juego, porque la hora no se anota. El detalle, en el [TODO](../TODO.md).

- **Las cuentas nuevas** (`eventExtras`, `personCards`, `story`, `yearAwards`, y `totals` mirando un año o una disciplina) están en `src/domain/stats.ts`, con sus pruebas. Mirando una sola disciplina no se cuentan ediciones ganadas: una edición no se gana por disciplina.

### Lo que sigue

1. **«Búsqueda de patitos»** ya es el juego 115 (2/1): se puede cargar su partida en el torneo. Se dibuja como una cajita parada.
2. **Tercera tanda:** lo visual de toda la app. Ya eligió casi todo; falta que confirme que así va para empezar a construir. No se toca ningún estilo antes.
3. Lo que quedó afuera de esta versión, más arriba.
