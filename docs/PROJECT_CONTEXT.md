# Project Context - Volkoteca

Estado al 18/12/2026: Sprint 0 cerrado y Sprint 1 casi cerrado. La planilla de Google tiene los 114 juegos, el backend de Apps Script está publicado como web app y la app lo lee. El repo está en GitHub, privado. Falta que Ángela autorice el script y que publique el sitio en Vercel.

## Qué es

Una app web personal con la colección de juegos de mesa de Ángela. Reemplaza a su base de Notion «My Boardgames», que con 113 juegos y 30 columnas se volvió lenta: entrar a un juego, volver y entrar a otro tarda demasiado.

Nombre: Volkoteca, desde el 19/12/2026 (antes, «Volko's Ludoteca»; el nombre lo sugirió la hermana de Ángela). El repo y su carpeta conservan el nombre viejo, `volkos-ludoteca`. Dirección: <https://volkoteca.vercel.app>.

## Para qué, en orden de importancia

1. **Tener la ludoteca ahí.** Es, antes que nada, el inventario: todos los juegos con todos sus datos, a los que se llega rápido.
2. **«¿Qué jugamos?»** Buscar por nombre y combinar filtros: cuántos somos, cuánto tiempo hay, tipo, complejidad, modo, Light e Intenso.
3. **La ficha de cada juego,** con el manual y la companion app a un toque.
4. **Editar** cualquier dato de un juego desde la app.
5. **El anotador:** una planilla de puntos por partida, guardada en el historial del juego. Las partidas se guardan a partir de 2027.
6. **El torneo:** ver [TORNEO.md](TORNEO.md).

Se usa sobre todo desde el celular (Android), muchas veces en la mesa y con gente esperando.

## Lo que la app no hace

- **No tiene botón de agregar juego.** Los juegos nuevos los carga Claude cuando Ángela se lo pide, como hacía el agente de Notion. A mano, ella solo corrige.
- **No tiene editor de campos.** Un campo nuevo lo crea Claude, porque nadie va a completar 113 juegos a mano.
- **No tiene cuentas ni usuarios.**

## Rapidez

Es el motivo del proyecto. Apps Script tarda en cada llamada: volkos-food, antes de guardar su copia en el dispositivo, abría con unos 6 segundos de pantalla vacía. Por eso el diseño no depende de una llamada por pantalla.

- **Un solo pedido** trae campos, opciones, juegos y relacionados, unos 170 KB. Queda guardado en el dispositivo y la app dibuja desde esa copia antes de tocar la red, como volkos-food. Después se actualiza por detrás.
- **La navegación es en memoria.** La ficha se abre sobre la lista, que conserva su lugar. «Atrás» cierra la ficha.
- **Los filtros se calculan en el celular.**
- **Los cambios se ven al instante y se mandan después.** Entran a una cola guardada en el dispositivo, así cerrar la app no pierde nada. En volkos-food y armaduki la cola vive en memoria; acá va un paso más allá.
- **Un reintento no duplica:** cada guardado lleva su id, generado en la app.
- **El anotador funciona entero en el celular,** guarda cada toque y manda una sola escritura al terminar la partida.
- **Los textos largos y las partidas viejas** quedan fuera del pedido inicial.
- **Abrir sin señal** necesita un service worker, que ninguna de las otras dos apps tiene. Decisión abierta: ver el [TODO](../TODO.md).

## Acceso

Ángela (14/12): edita solo ella; sus amigos solo miran. Cerrado el 18/12:

- **Ver:** cualquiera con el link abre la colección entera, puntajes incluidos, sin clave.
- **Editar:** con la clave. Se escribe una vez por dispositivo, desde el lápiz de una ficha, y queda guardada ahí.
- La dirección del backend viaja dentro del sitio, así que el backend rechaza todo guardado que no traiga la clave. La clave vive en las propiedades del script (`WRITE_KEY`), nunca en el código ni en el repo. Sin esa propiedad no se guarda nada.

Sigue abierto qué ve quien entra sin clave cuando haya partidas con nombres.

## Idiomas

Desde el 19/12 la app habla el idioma del navegador: el primero de sus idiomas que sea castellano o inglés y, si no hay ninguno, castellano. Deja de seguirlo cuando alguien toca EN o ES en ese dispositivo.

- La interfaz va en inglés y en castellano rioplatense, con un interruptor, como el portfolio de Ángela y como armaduki. Ella la usa en inglés; sus amigos, probablemente en castellano.
- El código va solo en inglés.
- Estos documentos y las conversaciones, en castellano.
- El nombre de cada juego es el de la copia que tiene Ángela. El nombre original va en un campo aparte.

## Dirección técnica

El mismo stack que volkos-food y armaduki, que están en la misma carpeta de repos (`C:\Users\curzi\Volkova\Coding\Personal\`). Se copian sus convenciones y la estructura de sus docs, no su diseño. Esos dos repos no se modifican. Las carpetas `Volko-s-Food` y `VolkosFood` son viejas y no se usan.

- React, TypeScript y Vite; Zustand para el estado; CSS Modules. Sin librerías de interfaz.
- Google Sheets y Apps Script como base de datos. No apareció ninguna razón de peso para cambiarlo: son 113 filas y una sola persona que edita. Lo único que la planilla no guarda son imágenes, que van en el repo.
- Vercel para publicar, desde `main`. El repo, en el GitHub de Ángela.

Convenciones que se copian de volkos-food:

- **Backend:** `apps-script/`, un archivo `.gs` por responsabilidad, publicado con clasp mediante `npm run backend:release` (prueba en una implementación temporal antes de pasar a producción). El id de la planilla vive en las propiedades del script.
- **Respuesta del backend:** siempre `{ ok, data, errors, meta }`. Una fila mal formada aparece en `errors` sin romper el resto.
- **Columnas leídas por nombre.**
- **Backend local:** `npm run backend:local` corre el backend real en memoria, para probar sin tocar la planilla.
- **Acceso directo a la planilla:** `npm run sheets`, con una cuenta de servicio, para leer, respaldar y corregir, siempre con vista previa y backup.
- **Tests** con el corredor de Node (`node --test`), sin tocar la planilla real.
- **Rutas en la dirección** (`#/…`), para que «atrás» funcione.
- **Fuentes servidas localmente** e instalable como app (manifiesto e íconos).
- **Docs:** `README.md`, `TODO.md` en la raíz como plan vivo, y `docs/` con el contexto, la dirección de diseño y el historial de tandas.

Reglas generales de Ángela para toda pieza web, desde el primer prototipo:

- Título de pestaña por página, descripción, ícono, y vista previa al compartir (Open Graph y tarjeta de Twitter, imagen de 1200 × 630). Los títulos nuevos se anotan en una tabla en los docs, marcados como propuesta.
- Nada queda marcado al tocar: sin recuadro translúcido ni anillo azul; el teclado conserva un anillo con el color de la marca.

## Límites de trabajo

Dichos por Ángela el 11/12/2026:

- El repo de GitHub, la planilla de Google y el proyecto de Vercel los crea ella, cuando se le dice qué hace falta.
- Cada commit se sube a GitHub sin preguntar (desde el 18/12; antes había que preguntar). El sitio está publicado desde el 18/12 y `main` es lo que se ve: Ángela eligió trabajar directo ahí.
- Desde el 18/12 Notion no se usa para la colección: la planilla es la verdad. Los datos de los juegos no entran a git.
- No se modifican volkos-food ni armaduki.
- La carpeta `Notion\` es de solo lectura.
- Los datos raros de la exportación no se corrigen por cuenta propia.
- Es un proyecto personal: nada sale a Claude web (artifacts, Claude Docs, conectores de claude.ai, agentes en la nube). Notion entra como servidor local.
- Sus pendientes los anota en Notion, en Personal / Projects / Volko's Ludoteca (esa página conserva el nombre viejo). Se leen de ahí cuando lo pide y se pasan al TODO. Esa página no se edita, ni ninguna otra parte de Notion, salvo que lo pida; antes de editar algo en Notion se lee su manual «Notion Agent».

## Documentos

- [TODO.md](../TODO.md): el plan vivo, las decisiones cerradas y lo que falta decidir.
- [AGENTS.md](../AGENTS.md): las pautas para cualquier agente que trabaje en el repo, y cómo se carga un juego nuevo.
- [MANUAL_BOARDGAMES.md](MANUAL_BOARDGAMES.md): el manual de Ángela para clasificar un juego, copiado entero de Notion.
- [MODELO_DE_DATOS.md](MODELO_DE_DATOS.md): las pestañas de la planilla y las reglas de los datos.
- [IMPORTACION.md](IMPORTACION.md): la exportación de Notion y las correcciones que decidió Ángela.
- [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md): la dirección de diseño, elegida el 18/12.
- [TORNEO.md](TORNEO.md): el torneo de juegos. Las notas de Ángela del 17/12, enteras, en [TORNEO_NOTAS_2026-12-17.md](TORNEO_NOTAS_2026-12-17.md) y [TORNEO_II.md](TORNEO_II.md). La conversación de donde salió, entera, en [TORNEO_CONVERSACION.md](TORNEO_CONVERSACION.md).
- [TORNEO_APP.md](TORNEO_APP.md): el torneo en la app: el informe del 1/1/2027, lo que decidió Ángela y cómo quedó la primera tanda.
- [ANOTADOR.md](ANOTADOR.md): los anotadores de FLIP 7 y TORITO.
- [TORNEO_I_2026-12-20.md](TORNEO_I_2026-12-20.md): el Torneo I como se jugó: resultados, tiempos y lo que Ángela anotó para la app, con su audio entero.
- [BLEFF.md](BLEFF.md): la mini app de BLEFF, con un teléfono cada uno: cómo va, cómo está hecha y cómo se probó.
- [TITULOS.md](TITULOS.md): títulos, descripciones, ícono y vista previa, como propuesta.
- [HISTORIAL.md](HISTORIAL.md): lo ya hecho, sprint por sprint.
- [RESPUESTAS_2026-12-14.md](RESPUESTAS_2026-12-14.md): lo que Ángela contestó al plan, tal como lo escribió.

## Cómo continuar en una nueva conversación

1. Leer este documento y el [TODO](../TODO.md).
2. Leer el documento del tema que se va a tocar.
3. Si Ángela pide ver sus pendientes, leer su página de Notion y pasarlos al TODO antes de hacerlos.
4. Un ítem nuevo se conversa antes de construirlo. Lo que sugiere Claude se marca como **Propuesta**.
