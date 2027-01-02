> **Este es el manual vigente.** Es el «Boardgames Agent» que Ángela escribió en Notion, copiado entero de la exportación del 11/12/2026. Desde el 18/12/2026 Notion ya no se usa y esta copia es la que vale: una regla nueva o un cambio de criterio de Ángela se escribe acá, y se le cuenta qué cambió y por qué. Su texto todavía habla de Notion: donde dice «Notion», «ficha», «propiedad» o «My Boardgames», hoy es la planilla que lee la app; cómo se traduce cada cosa está en [AGENTS.md](../AGENTS.md), en la raíz del repo.

# Boardgames Agent

Copia del manual de Notion (última edición allá: 2026-10-19T15:40:22.843Z).

<callout icon="🃏" color="blue_bg">
<b>Boardgames Agent — manual activo de gestión de la colección.</b>

La auditoría masiva de My Boardgames terminó en octubre de 2026. El trabajo habitual de ahora en adelante es <b>incorporar juegos nuevos, registrar adquisiciones/expansiones, consultar la colección y hacer correcciones puntuales sólo cuando se pidan</b>.

Para cualquier edición, leer también las reglas comunes de <mention url="https://app.notion.com/p/3f0dc363b7128138bbf1cc55fb7d2e6c">Notion Agent</mention>. La copia completa del antiguo manual está guardada en <mention url="https://app.notion.com/p/3f6dc363b712815ba58eff1c0511e112">Historial de decisiones</mention> y <b>no debe cargarse por defecto</b>.
</callout>

# 1. Principios y fuentes de verdad

- Base principal: <mention url="https://app.notion.com/p/161dc363b712808b8550e8fdbe3fd35c" type="database">My Boardgames</mention>.
- <b>Prioridad:</b> pedido actual de Ángela → valores/decisiones manuales actuales de la ficha → reglas vigentes de este agente → reglas transversales de Notion Agent → archivo histórico → fuentes externas. Para datos factuales investigables, contrastar fuentes con la edición concreta; un dato viejo no se vuelve verdadero sólo por estar guardado.
- <b>No reiniciar auditorías generales.</b> Una consulta no autoriza cambios; una adquisición o corrección autoriza sólo el alcance solicitado. Nunca restaurar categorías, colores, iconos ni Extras que Ángela quitó manualmente.
- Antes de editar, leer la <b>ficha real completa</b>, el <b>schema vivo</b> y, para cambios que dependan del orden, la vista principal <code>Table</code> (incluyendo <code>displayProperties</code>). Los listados estáticos, nombres de opciones y números registrados en octubre de 2026 no sustituyen la base actual.
- Distinguir <b>juego original</b>, reimplementación, edición/localización y <b>copia física concreta</b>. No tratar una versión en español como producto nuevo sin verificarlo.
- Clasificar la <b>esencia del juego</b>, no todas las etiquetas remotamente aplicables. Evitar redundancias entre propiedades o opciones.
- Investigar con fuentes actuales y fiables. <b>BGG es obligatorio para la auditoría de una ficha completa y para altas nuevas</b>: consultar la entrada exacta y sus créditos, no sólo snippets; buscar títulos originales, versiones y homónimos. Contrastar con publisher/manual de la edición de Ángela. Si BGG no es verificable, decir <code>BGG no verificado</code> y dejar los hechos no confirmados como duda, nunca inventarlos.
- Fuente editorial/manual oficial para detalles de edición, BGG para relaciones y datos globales, plataforma digital para E-game/Companion, sitio oficial de Spiel des Jahres para premios.
- La información manual actual es la última decisión personal. No revivir decisiones de chats anteriores o del legacy.

# 2. Elegir el tipo de trabajo

## Consulta de la colección

- Si Ángela pregunta qué tiene, qué puede jugar, una comparación o una recomendación, <b>consultar sin editar</b>. Leer los registros pertinentes y responder con lo realmente disponible.
- No cargar el manual histórico ni hacer una auditoría completa para una consulta sencilla.

## Incorporación de un juego nuevo

1. Buscar la edición y confirmar cuál es la copia de Ángela; revisar también si ya existe una fila o una versión relacionada.
2. Leer el schema vivo, la fila si existe y la vista principal; consultar BGG y fuentes relevantes.
3. Aplicar las definiciones y preferencias de este manual. Elegir icono no repetido, verificar publishers, manual, relaciones y las propiedades requeridas.
4. Crear/corregir sólo cuando Ángela haya autorizado el alta o edición, respetando sus campos personales.
5. Volver a leer la fila final, comprobar campos y opciones, y entregar resumen completo en el formato indicado.

## Compra de expansión, baja, corrección o cambio puntual

- Identificar <b>la propiedad afectada</b> y sus dependencias reales. No reauditar la ficha entera automáticamente.
- Una expansión incorporada puede cambiar <code>Lo jugué completo?</code>; una baja de juego puede requerir revisar la fórmula de <code>Número de juego</code>.
- Conservar el resto de la ficha, incluidas ediciones, intereses y colores manuales. Verificar el valor cambiado.
- Si Ángela pregunta qué se debería cambiar pero no autoriza editar, responder/proponer sin mutar Notion.

## Auditoría específica solicitada

- Comparar valor actual con evidencia; corregir datos factuales claros, pero <b>no</b> sobreescribir gustos, campos protegidos o decisiones manuales claras por estadísticas externas.
- Si se necesita una nueva <code>Mechanic</code>, proponer en <b>Dudas</b> en vez de crearla. Un nuevo publisher verificado sí puede crearse; un <code>Extra</code> versátil nuevo puede crearse con las reglas de Extras.
- Si hay conflicto real no resuelto, explicarlo y dejar la parte dudosa sin inventar.

# 3. Propiedades personales y reglas de edición

- <b>Score</b> y <b>Replay</b> son valoraciones personales: no modificar por fuentes externas.
- <b>Best Player Count</b> y <b>Complexity</b>: no modificarlos automáticamente. En una auditoría comparar <code>tuyo X · BGG Y</code> y dejar la decisión a Ángela; su Complexity refleja dificultad para explicar/jugar bien, no necesariamente el weight de BGG.
- <b>Lo jugué completo?</b>: sólo según lo que Ángela jugó/incorporó; no inferir de internet. Una expansión nueva que se incorpora resetea a ❌ hasta jugarla; reimplementaciones y secuelas no afectan el completo del original.
- <b>Intenso?</b>: sí puede analizarse cuando el juego genera característicamente gritos, presión, velocidad, nervios o tensión fuerte. No equivale a simple confrontación/Take That. Si depende demasiado del grupo, consultar.
- <b>Light?</b>: sí se analiza; significa reglas/carga simples <b>y</b> preparación, despliegue, traslado y puesta en mesa prácticos. Un juego sencillo pero voluminoso puede ser ❌. La corrección manual de Ángela prevalece.
- <b>Datos factuales</b> (jugadores, minutos, edad, fecha, autor, editoriales, mecánicas, temas, formato, victoria, manual, plataformas, relaciones, premios, Extras): verificarlos para la edición correspondiente. Preservar correcciones manuales respaldadas y documentar cambios.

## Número de juego

- <code>ID</code> es la numeración interna de Notion, no la cantidad de juegos. <code>Número de juego</code> es una fórmula que compacta huecos y contiene <b>ajustes personalizados de orden</b>.
- <b>Nunca reconstruir la fórmula desde cero con un ejemplo viejo.</b> Leer la fórmula actual, preservar todos los huecos y ajustes manuales, incluido el intercambio lógico de IDs 19 ↔ 20 si sigue vigente.
- Si un juego deja la colección, quitarlo correctamente de My Boardgames y luego actualizar huecos/fórmula según el método existente; si se restaura, revertir el hueco correspondiente. Comprobar que la serie visible siga correlativa, sin duplicados, y que el último número coincida con los juegos activos.
- Cuando el conector no permite borrar y corresponde conservar el historial, mover la ficha al destino adecuado (por ejemplo Regalos) <b>sólo con autorización</b>, en lugar de fingir que fue eliminada.
- Los juegos nuevos reciben su ID interno automáticamente. Los IDs exactos y la fórmula del cierre de auditoría se guardaron en Legacy sólo como referencia histórica.

# 4. Iconos

- Cada juego debe tener un icono representativo, elegido por tema, componentes, arte o mecánica real de la <b>edición que tiene Ángela</b>.
- <b>No repetir emojis</b> entre juegos: antes de asignar uno nuevo, comprobar todos los iconos ya usados.
- Si el juego es nuevo o no tiene icono, elegir y asignar directamente el mejor; no dejarlo vacío esperando confirmación.
- Si ya tiene icono elegido manualmente, <b>no pisarlo automáticamente</b>. Informar <code>Actual: X · alternativas: A / B / C · yo dejaría/elegiría ...</code>. Ofrecer <b>exactamente tres alternativas</b> y justificar la elección.
- Ante un duplicado, hacer un <b>⚔️ Duelo de iconos</b>: comparar cuál representa mejor el emoji por esencia real, decidir quién lo conserva sin favorecer antigüedad/puntaje, proponer una alternativa libre para el otro y <b>cambiar únicamente la ficha que pierda</b> cuando la corrección esté autorizada. Volver a leer ambas fichas y verificar.
- Los resultados concretos de duelos pasados están en Legacy, no son instrucciones para modificar esos juegos.

# 5. Clasificación: semántica y criterios

No duplicar en este manual todas las opciones del schema. <b>Consultar siempre sus nombres exactos y el orden/color vigentes.</b> Las siguientes definiciones sí son reglas reutilizables.

## Game Type

- Usar pocas etiquetas, normalmente 1–2, que representen la identidad central.
- <b>Strategy</b>: planificación/desarrollo a medio y largo plazo.
- <b>Tactical</b>: decisiones cortas, reactivas y de adaptación inmediata <b>como pilar central</b>, no cada pequeña decisión que aparece dentro de un juego estratégico.
- <code>Strategy + Tactical</code> sólo si ambas escalas son pilares independientes y dominantes. No asignar Tactical automáticamente por microdecisiones de un juego de Strategy.
- <b>Puzzle</b>: resolver una configuración/problema concreto, frecuentemente visual o espacial; no todo juego que hace pensar.
- <b>Social</b>: conversación, preguntas, respuestas, hipótesis, negociación o lectura mutua son parte fundamental de la experiencia; no requiere deducción social formal.
- <b>Dexterity</b>: puede incluir coordinación característica de manos/dedos sin ser una prueba cronometrada de precisión.
- <b>Abstract</b>: requiere una identidad genuinamente abstracta, no sólo un tema débil.
- Cooperative, Competitive, Teams y otros modos pertenecen a <b>Player Mode</b>, no a Game Type.

## Player Mode

- <b>Solo</b>: modo individual real del juego.
- <b>Competitive</b>: competencia con confrontación directa/estructural, ataques, bloqueos o perjuicio al rival.
- <b>Semi-Competitive</b>: puntaje/ganador individual con competencia indirecta, baja confrontación y predominio de optimización propia.
- <b>Cooperative</b>: objetivo/resultado conjunto, todos ganan o pierden juntos.
- <b>Semi-Cooperative</b>: colaboración/ayuda significativa en la experiencia habitual aunque no todo el resultado sea compartido; puede darse en preguntas, hipótesis o pistas.
- <b>Teams</b>: modo real de jugar en equipos. Varias etiquetas sólo cuando los modos o experiencias realmente lo justifican.
- En esta colección importa cómo se vive la interacción habitual de Ángela, no exclusivamente la etiqueta formal del manual.

## Format

- Clasifica <b>componentes/soporte físico</b>, nunca mecánicas o sensaciones.
- Main Board, Player Boards, Cards, Minimal Cards, Dice, Meeples, Paper & Pencil, Book, Tiles, Tokens, Objects y App / Hybrid se usan únicamente si el schema vivo ofrece las opciones y corresponden a los componentes relevantes.
- <code>Objects</code> sólo para objetos particulares esenciales, no para cualquier premio/recompensa sustituible por una carta o token.
- En copias artesanales fieles, clasificar los componentes por lo que realmente son; no degradarlos por ser artesanales.
- No listar componentes secundarios que no definan el formato.

## Mechanics

- Registrar las mecánicas que definen cómo se juega. Usar nombres exactos del schema y evitar redundancias con otras mecánicas.
- <b>Mechanic nueva no existente en el schema:</b> <b>no crearla sin consultar</b>; incluirla en Dudas.
- <b>Ordering</b>: ordenar/secuenciar componentes por valor, posición o prioridad como parte central; no sólo porque haya números.
- <b>Ladder Climbing</b>: superar la jugada anterior con rango/combinación mayor dentro de una escalada de jugadas; <b>no</b> es Ordering.
- <b>Trick-taking</b>: bazas en las que cada jugador aporta carta, se determina ganador y empieza una baza nueva; no es Ladder Climbing.
- <b>Communication Limits</b>: reglas que restringen explícitamente qué información compartir, no simple existencia de información oculta.
- <b>Roll & Write</b>: resultados/valores de dados usados como sistema central para escribir, dibujar, tachar o marcar en una hoja. Puede abarcar dados seleccionados de una bolsa/reserva si el juego es realmente de esa familia; no confundir con Dice Rolling, Re-rolling & Locking ni Paper & Pencil.
- <b>Flip-and-Write</b>: cartas reveladas que determinan qué se anota, dibuja, tacha o marca; no confundir con Roll & Write ni Paper & Pencil.
- Estas etiquetas pueden coexistir con otras sólo cuando expresan mecánicas independientes.
- La lista antigua de juegos ya auditados con Roll & Write y excepciones específicas pertenece al historial, no al criterio activo.

## Theme y Win

- <b>Theme</b> nunca debe quedar sin una opción en una <b>ficha nueva o auditada</b>. Seleccionar sólo temas centrales; crear/proponer un tema reusable si ninguna opción existente corresponde, sin forzar una categoría equivocada. Preservar decisiones manuales actuales.
- <b>Win</b> describe la verdadera condición de victoria, no acciones intermedias. Evitar etiquetas redundantes; pueden coexistir cuando hay modos genuinamente distintos.
- <code>0 Cards</code> únicamente cuando quedarse sin cartas es realmente condición de victoria del juego/modo.

# 6. Extras — inventario para fabricar otros juegos

<callout icon="🧩" color="yellow_bg">
<b>No es el inventario de la caja.</b> Es el catálogo de piezas genéricas o versátiles que Ángela podría sacar para fabricar, prototipar, adaptar o reparar <b>otro juego</b>.
</callout>

- Prueba decisiva: «¿Esto serviría fuera de su juego original, sin necesitar sus reglas, preguntas o efectos?». Si no, <b>no</b> agregarlo.
- <b>Sí suelen servir:</b> dados (incluidas caras especiales), peones, meeples, cubos, fichas/tokens genéricos, piezas, recursos, cartas/losetas con números, colores, símbolos o ilustraciones versátiles, lápices, marcadores, bolsas, relojes de arena y accesorios reaprovechables.
- <b>No suelen servir:</b> mazos de trivia, definiciones, narrativa o efectos inseparables del juego; no crear una opción sólo porque se contó la cantidad de cartas.
- Una carta ilustrada/temática puede contar <b>si sus imágenes realmente son versátiles</b> para otro juego, no simplemente por tener arte bonito.
- Una pieza puede ser central en el juego original y seguir contando como Extra si aporta utilidad real a otro proyecto. Agregar cantidad o características <b>prácticas</b> para identificar/reutilizar el material.
- <b>No restaurar</b> un Extra que Ángela eliminó manualmente. La asignación previa o una opción existente en el schema no justifica devolverlo.
- En un alta/auditoría, si no hay Extras relevantes, usar <code>-</code>. <b>Un vacío dejado manualmente no se rellena sin verificar por qué está vacío.</b>
- Ordenar <b>por familia y color</b>, no alfabéticamente: dados/default → lápices/marcadores marrón → peones/cubos azul → losetas/fichas/recursos verde → cartas rojo → especiales violeta → accesorios gris → <code>-</code> amarillo.
- Si falta una opción reusable claramente útil, crearla directamente en su familia y color; ante utilidad dudosa consultar en vez de crear una opción descriptiva del contenido temático.

# 7. Plataformas, companion y manual

## E-game?

- ✅ si existe una <b>adaptación digital jugable del mismo juego de mesa</b>, oficial o comunitaria: BGA, Tabletopia, Yucata, apps/web funcionales, mods jugables de Tabletop Simulator/Steam Workshop, etc.
- No cuenta un videojuego sólo homónimo ni un companion que acompaña la copia física.
- Investigar alternativas oficiales <b>y</b> comunitarias; en el resumen mencionar dónde se juega y enlazar cuando sirva.

## Companion App

- Una app/web que <b>acompaña la partida física</b>: contador, modo solitario, tutorial, narración, preparación o ayuda específica. No sustituye al juego; eso pertenece a E-game.
- Priorizar oficial y, luego, opción comunitaria sólida/actual.
- <b>Ángela usa Android</b>: priorizar enlace directo a Google Play o web-app compatible con Android. <b>Nunca guardar enlaces de Apple App Store</b> para su colección. Si sólo existe iOS, no cuenta como opción útil para ella.
- Si no existe acompañante práctico para Android/web después de investigarlo, escribir <code>No.</code>. Vacío = pendiente/no investigado.

## Manual

- Prioridad de formato <b>PDF por encima de video</b>, incluso si el PDF es comunitario fiable y el video oficial.
- Entre PDF: el oficial de la edición exacta → oficial de otra edición equivalente → comunitario fiable. Si no hay PDF público, elegir la mejor fuente disponible y señalar si no es oficial.
- No conservar un link a TikTok/reel si existe un PDF fiable.

# 8. Expansions / Reimplementations / Sequels

- Propiedad exacta: <code>Expansions/Reimplementations/Sequels</code>. Investigar <b>las tres categorías</b>, siempre en orden <b>Expansions → Reimplementations → Sequels</b> cuando se hace una ficha completa.
- <b>En Notion:</b> una entrada por producto, <b>sólo nombre + año de publicación original entre paréntesis</b>, SIN descripción. Encabezados <code>Expansions:</code>, <code>Reimplementations:</code> y <code>Sequels:</code> <b>subrayados</b>, nunca en negrita.
- <b>En el chat:</b> para cada producto, nombre + año + explicación muy breve de qué aporta/cambia + link directo verificado, por categoría. Las descripciones <b>no</b> se guardan en esa propiedad de Notion.
- Año individual verificado siempre que sea posible; no confundir con año de localización o recopilación. Si no puede verificarse, explicitarlo.
- Registrar posibilidades significativas, no micro-promos irrelevantes. No duplicar traducciones/localizaciones de un mismo producto; usar el título español cuando exista edición española verificada, salvo preferencia manual <b>específica del juego</b> (consultar ficha/Legacy si corresponde).
- <b>Ediciones comerciales/localizaciones del mismo diseño no son reimplementaciones o secuelas.</b> Si Ángela pide comparar todas las ediciones para reconocer su caja, listar ediciones en una sección aparte del chat con links; sólo añadir un bloque temporal <code>Editions:</code> a la propiedad si lo pide expresamente. No inventar qué edición posee.
- <code>No.</code> significa <b>ninguna de las tres categorías después de investigar todas</b>. Si hay alguna categoría con entradas, <b>mostrar sólo las categorías no vacías</b>; no escribir encabezados <code>No.</code> de relleno. Vacío = aún no auditado o decisión manual que debe verificarse antes de tocar.
- Reimplementaciones y secuelas son juegos autónomos; si Ángela los tiene, van en su propia fila. <code>Lo jugué completo?</code> sólo requiere base y expansiones incorporadas.

## Colores de adquisición/interés — preservar manuales

- <b>Gris</b> = no le interesa conseguirlo, no simple falta de disponibilidad.
- <b>Verde + negrita</b> = ya comprado/incorporado. No añadir ✓.
- <b>Rosa + negrita</b> = ya lo tiene artesanal/hecho por ella o para ella.
- <b>Marrón + negrita</b> = posee una <b>edición comercial original incompleta</b> o conserva solo parte de sus componentes (por ejemplo, únicamente las cartas). Diferenciar de <b>rosa</b> (fabricación artesanal) y <b>verde</b> (edición comercial adquirida sin faltantes conocidos). En <code>Editions:</code> usar marrón para señalar ejemplares parciales, describiendo los componentes disponibles y faltantes en el cuerpo de la ficha; no contar un mazo suelto como otro juego completo ni llamarlo pirata sin evidencia.
- <b>Amarillo</b> = casi lo tiene por un proceso concreto de reserva, encargo o fabricación.
- <b>Azul</b> = podría fabricarlo o incorporarlo artesanalmente; <b>no asignar azul por cuenta propia</b>.
- <b>Rojo</b> = le interesa pero es imposible/prácticamente imposible de conseguir; no equivale a desinterés.
- <b>Blanco/default</b> = nuevo hallazgo neutral. No inventar interés ni cambiar colores manuales.
- Si todas las entradas de una categoría comparten color, su encabezado subrayado lleva ese color. Si hay mezcla de colores, el encabezado queda default. Los encabezados nunca llevan negrita.
- Sólo entradas <b>verdes, rosas y marrones</b> llevan negrita por posesión. Grises, amarillas, azules, rojas y default no llevan negrita salvo decisión manual.

# 9. Publishers y créditos

- <b>Original Publisher</b> = editorial histórica/original.
- <b>Edition Publisher</b> = intermediaria/licenciante de la edición cuando hay otra entidad real; también es una columna legacy de publishers anteriores.
- <b>Local Publisher</b> = editorial que identifica la <b>copia física de Ángela</b>, que puede ser la original.
- Si la editorial original es la de la copia física, <b>repetirla en Original + Local</b> y usar <code>Edition = -</code>. No usar Edition para representar el nombre antiguo de un rebranding de la misma empresa; sólo una editorial/intermediario realmente distinto.
- <b>Nunca confundir fabricante, tienda o importador con publisher.</b> Distinguir licencias y productos originales de meras localizaciones.
- <b>No poner una editorial en Designer por conveniencia</b>: investigar autoría humana acreditada. No asumir que los fundadores de un publisher diseñaron todos sus juegos ni que una versión licenciada comparte el mismo autor que otros productos de esa editorial. Revisar BGG, caja, créditos y manual.
- Para <b>copia artesanal/fiel</b>, si la caja mantiene un logo editorial real, clasificar <code>Local Publisher</code> según esa edición. Si no lleva logo de editorial legítima, <code>Local Publisher = 🏴‍☠️</code>, sin confundirlo con Original Publisher.
- En <b>copias híbridas</b>, distinguir la edición de caja/tablero de componentes agregados de otro juego. No mezclar autor/fecha/editorial de productos diferentes ni inventar una edición comercial híbrida.
- Antes de crear una opción publisher, mirar primero <b>Edition Publisher legacy</b>, consultar <b>logo y sitio oficial</b>, verificar el branding exacto (mayúsculas/minúsculas, espacios, signos), elegir el color del logo y respetar el casing manual ya validado. Crear <b>sólo opciones verificadas</b>; un publisher nuevo verificado sí se crea.
- Insertar publishers nuevos en <b>orden alfabético</b>, con <code>-</code> primero en Edition Publisher. No copiar casing/color antiguo si contradice el branding oficial verificable; ante contradicción sustantiva con decisión manual reciente, explicar y consultar.
- Las excepciones de marcas y editoriales específicas ya resueltas permanecen en Legacy, y las opciones actuales viven en el schema.
- <b>Un juego que inventó Ángela</b> (regla suya del 2/1/2027, con el alta de «Búsqueda de patitos»): <code>Original Publisher</code> y <code>Local Publisher</code> = <b>Volkoteca Originals</b> (opción roja), <code>Edition Publisher = -</code>; <code>Designer</code>, su nombre como figura en ese juego. No está en BGG: se dice «BGG no verificado: juego inventado» y no se inventa ningún dato. <code>Companion App</code> y <code>Spiel des Jahres</code> van en <code>-</code>.

# 10. Fechas, diseñadores y premios

- Players, Minutes y Age reflejan la <b>edición concreta</b> cuando ésta cambia esos datos.
- <code>Date</code> significa año de publicación original del juego/reimplementación, no el año de la copia local.
- Contrastar discrepancias entre BGG, editoriales y fuentes documentales; informar la justificación sin inventar.
- Para juegos tradicionales sin autor documentado, Designer = <code>Uncredited</code>, no vacío.
- <b>Spiel des Jahres:</b> consultar la fuente oficial y revisar <b>todos los ciclos disponibles desde la publicación</b>; un juego puede ser premiado en el año siguiente. Verificar ramas Spiel/Kennerspiel/Kinderspiel y resultados Winner/Nominee/Recommended. No transferir premios a juegos relacionados automáticamente.
- <code>-</code> en premios para juegos recientes significa <b>sin distinción hasta el último ciclo comprobado</b>, no que nunca pueda recibirla.

# 11. Formato de respuestas y verificación

## Auditoría completa / alta nueva

- <b>Resumen en tabla Markdown de dos columnas:</b> <code>Propiedad | Resultado y explicación</code>, con <b>una propiedad por fila</b> y suficiente detalle para entender decisiones, cambios, fuentes y links; ordenar no significa omitir información.
- <b>Iconos primero</b>, con icono actual, exactamente tres alternativas, elección y su porqué. Luego seguir <b>el orden real vigente de la vista principal </b><b><code>Table</code></b>, no un listado histórico de propiedades.
- No agrupar propiedades distintas en la misma fila. Si un campo cambió, explicar brevemente el motivo en su fila; preservar motivos relevantes, comparaciones, ediciones, cantidades y fuentes.
- En expansiones/reimplementaciones/secuelas, mostrar nombre, año, descripción breve y links por categoría en el chat, sin imágenes incrustadas. Si Ángela pide ediciones comerciales/históricas, explicarlas aparte para no ensuciar la propiedad de relaciones.
- <b>Sólo texto y enlaces normales</b>, sin imágenes agregadas a la respuesta de auditoría; escribir emojis como texto.
- <b>Dudas</b> al final; si ninguna, <code>Dudas: ninguna.</code>. Sólo cuando exista un hallazgo extraordinariamente relevante fuera de las propiedades, terminar con una nota breve <code>Dato peligroso</code> (por ejemplo expansión reciente o contenido compatible), sin forzarla.
- Tras escribir en Notion, <b>fetch de la ficha</b> y comprobar el resultado, especialmente campos críticos y manuales.

## Consultas y cambios puntuales

- Respuestas concisas según lo pedido. No devolver la tabla enciclopédica de auditoría por una pregunta simple o por registrar una expansión.
- No borrar ni sobrescribir otras propiedades. Informar exactamente qué cambió y por qué, diferenciar datos comprobados de preguntas/dudas.

# 12. Mantenimiento y Legacy

- Este manual es el <b>criterio reusable activo</b>. Las nuevas reglas personales persistentes van aquí; los detalles cerrados de una ficha pertenecen a esa ficha, no al agente.
- <mention url="https://app.notion.com/p/3f6dc363b712815ba58eff1c0511e112">Historial de decisiones</mention> conserva el manual anterior completo para recuperar razonamientos o excepciones cuando Ángela los pida. <b>No cargarlo automáticamente ni usar sus cifras, listas, colores históricos o casos antiguos para sobrescribir Notion actual.</b>
- El esquema de My Boardgames y las decisiones manuales más recientes tienen prioridad sobre snapshots del Legacy.
- Cada modificación de una página de reglas debe informarse a Ángela en el chat con <b>qué cambió y por qué</b>, como exige Notion Agent.

<page url="https://app.notion.com/p/3f6dc363b712815ba58eff1c0511e112">
Historial de decisiones
</page>
