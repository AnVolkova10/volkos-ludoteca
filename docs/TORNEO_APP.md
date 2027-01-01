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
| `#/torneo/E1` | **Una edición:** su tabla (el puesto, cada persona con su color, lo que le dio cada juego y el total) y sus juegos en orden, cada uno con su disciplina y cómo salió. Con la clave: cargar la partida de cada juego, corregirla, cargar una de un juego que no estaba en el plan, editar la edición, cerrarla o abrirla de nuevo |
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
- **La hoja entera del anotador** queda guardada con la partida en la planilla (columna `sheet`), y de qué anotador vino (`source`). Todavía no se muestra en ninguna pantalla.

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

### Lo que sigue

1. **Tercera tanda:** lo visual de toda la app, charlado antes.
2. Lo que quedó afuera de esta versión, más arriba.
