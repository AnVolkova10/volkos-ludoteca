# Títulos, descripciones y vista previa

Estado: el nombre, **Volkoteca**, lo decidió Ángela el 19/12/2026. El formato de los títulos y la descripción siguen siendo **propuesta de Claude, sin aprobar**: la descripción se reescribió ese día para llevar el nombre nuevo. No había textos aprobados de dónde armarlos. Las otras dos apps usan su nombre solo como título («volkosfood», «armaduki»); acá el nombre va como está escrito en el proyecto.

## Formato

- **Marca:** Volkoteca.
- **Título de una página interior:** `<lo que se ve> · Volkoteca`. El separador es el punto medio, con la marca al final.
- **El nombre de un juego va tal cual**, con sus mayúsculas.

## Páginas

| Página | Dirección | Título de pestaña | Descripción |
|---|---|---|---|
| La colección | `#/` | Volkoteca | Volkoteca, la ludoteca de Volko: todos sus juegos de mesa, para elegir qué jugar. |
| Ficha de un juego | `#/game/<id>` | `<nombre del juego>` · Volkoteca, por ejemplo «Wingspan · Volkoteca» | La de la colección |
| Panel de filtros, en castellano | `#/?panel=filters` | ¿Qué jugamos? · Volkoteca | La de la colección |
| Panel de filtros, en inglés | `#/?panel=filters` | What are we playing? · Volkoteca | La de la colección |
| Editar un juego, en castellano | `#/game/<id>?panel=edit` | Editar: `<nombre del juego>` · Volkoteca | La de la colección |
| Editar un juego, en inglés | `#/game/<id>?panel=edit` | Edit: `<nombre del juego>` · Volkoteca | La de la colección |
| La clave, en castellano | `?panel=key` | Editar la colección · Volkoteca | La de la colección |
| La clave, en inglés | `?panel=key` | Edit the collection · Volkoteca | La de la colección |
| Anotador de un juego, en castellano (19/12) | `#/anotador/flip7`, `#/anotador/torito` | Anotador de `<juego>` · Volkoteca, por ejemplo «Anotador de FLIP 7 · Volkoteca» | La de la colección |
| Anotador de un juego, en inglés (19/12) | `#/anotador/flip7`, `#/anotador/torito` | `<juego>` scorekeeper · Volkoteca | La de la colección |
| BLEFF, la mini app (19/12) | `#/bleff`, `#/bleff/<código>` y `#bleff` | BLEFF · Volkoteca | La de la colección |
| La Campaña del Peón, la muestra (28/12), en los dos idiomas | `#/peon`, y `#/peon?llave=…` publicada | La Campaña del Peón · Volkoteca | La de la colección |
| El anotador de MUNCHKIN (29/12), en castellano | `#/anotador/munchkin` | Anotador de MUNCHKIN · Volkoteca | La de la colección |
| El anotador de MUNCHKIN (29/12), en inglés | `#/anotador/munchkin` | MUNCHKIN scorekeeper · Volkoteca | La de la colección |
| El torneo (1/1/2027), en castellano | `#/torneo` | Torneo · Volkoteca | La de la colección |
| El torneo, en inglés | `#/torneo` | Tournament · Volkoteca | La de la colección |
| Las estadísticas de todos los torneos (2/1/2027), en castellano | `#/torneo/estadisticas` | Estadísticas · Volkoteca | La de la colección |
| Las estadísticas, en inglés | `#/torneo/estadisticas` | Statistics · Volkoteca | La de la colección |
| Una edición del torneo, en los dos idiomas | `#/torneo/T1` | `<nombre de la edición>` · Volkoteca, por ejemplo «Torneo I · Volkoteca» | La de la colección |
| Las personas del torneo, en castellano | `#/torneo/personas` | Personas · Volkoteca | La de la colección |
| Las personas del torneo, en inglés | `#/torneo/personas` | People · Volkoteca | La de la colección |
| Armar o editar una edición, en castellano | `#/torneo/edicion`, `#/torneo/edicion?id=T1` | Nueva edición · Volkoteca, o Editar la edición · Volkoteca | La de la colección |
| Armar o editar una edición, en inglés | `#/torneo/edicion`, `#/torneo/edicion?id=T1` | New edition · Volkoteca, o Edit the edition · Volkoteca | La de la colección |
| Cargar o corregir una partida, en castellano | `#/torneo/partida` | Cargar una partida · Volkoteca, o Corregir la partida · Volkoteca | La de la colección |
| Cargar o corregir una partida, en inglés | `#/torneo/partida` | Load a play · Volkoteca, o Correct the play · Volkoteca | La de la colección |
| Sumar al torneo una partida de un anotador, en los dos idiomas | `#/torneo/partida?from=anotador` | Los de cargar o corregir una partida, también mientras pregunta «¿Quién es quién?» | La de la colección |

Los títulos del torneo son **propuesta de Claude, del 1/1/2027, sin aprobar**, con el mismo formato que el resto.

La app es una sola página: el título cambia mientras se navega, pero la descripción y la vista previa al compartir son las mismas para cualquier dirección, porque quien las lee (WhatsApp, por ejemplo) no ejecuta la app.

## Vista previa al compartir

| Dato | Valor |
|---|---|
| Título | Volkoteca |
| Descripción | Volkoteca, la ludoteca de Volko: todos sus juegos de mesa, para elegir qué jugar. |
| Imagen | `public/og.jpg`, de 1200 × 630: cajas de colores en un estante azul, sobre el azul oscuro de la app con estrellas, y el nombre |
| Texto alternativo de la imagen | Cajas de juegos en un estante y el nombre Volkoteca |
| Sitio | Volkoteca |
| Idioma | `es_AR`, con `en_US` como alternativo |
| Dirección | `https://volkoteca.vercel.app`, desde el 19/12 (antes, `volkos-ludoteca.vercel.app`). La variable del build `VITE_SITE_URL` la cambia; sin ella, el build usa esa |
| Tarjeta de Twitter | `summary_large_image`, con el mismo título, descripción e imagen |
| Buscadores | `noindex, nofollow`: es una app personal |

La descripción va en castellano porque los links se los manda Ángela a sus amigos. La interfaz sí cambia de idioma.

## Ícono

Provisorio y propuesto por Claude: un meeple rojo, de los colores de la dirección de diseño elegida el 18/12. En la pestaña del navegador va sin fondo, como pidió Ángela el 18/12. El ícono de la app instalada y la imagen para compartir lo llevan sobre el azul oscuro de la app (desde el 19/12; antes, sobre papel crema): un ícono transparente, iOS lo pinta de negro. Está dibujado en `scripts/brand.mjs`, que también arma la imagen para compartir (`npm run brand`). Ángela no tiene todavía un ícono propio para esta app.

| Archivo | Uso |
|---|---|
| `public/icons/volkoteca.ico` y `volkoteca.svg` | Pestaña del navegador |
| `public/icons/volkoteca-180.png` | Pantalla de inicio en iPhone |
| `public/icons/volkoteca-192.png` y `volkoteca-512.png` | App instalada (manifiesto) |
