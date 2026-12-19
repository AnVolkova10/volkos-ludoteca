# Títulos, descripciones y vista previa

Estado: **propuesta de Claude (14/12/2026), sin aprobar.** No había textos aprobados de dónde armarlos. Las otras dos apps usan su nombre solo como título («volkosfood», «armaduki»); acá el nombre va como está escrito en el proyecto.

## Formato

- **Marca:** Volko's Ludoteca.
- **Título de una página interior:** `<lo que se ve> · Volko's Ludoteca`. El separador es el punto medio, con la marca al final.
- **El nombre de un juego va tal cual**, con sus mayúsculas.

## Páginas

| Página | Dirección | Título de pestaña | Descripción |
|---|---|---|---|
| La colección | `#/` | Volko's Ludoteca | La ludoteca de Volko: todos sus juegos de mesa, para elegir qué jugar. |
| Ficha de un juego | `#/game/<id>` | `<nombre del juego>` · Volko's Ludoteca, por ejemplo «Wingspan · Volko's Ludoteca» | La de la colección |
| Panel de filtros, en castellano | `#/?panel=filters` | ¿Qué jugamos? · Volko's Ludoteca | La de la colección |
| Panel de filtros, en inglés | `#/?panel=filters` | What are we playing? · Volko's Ludoteca | La de la colección |
| Editar un juego, en castellano | `#/game/<id>?panel=edit` | Editar: `<nombre del juego>` · Volko's Ludoteca | La de la colección |
| Editar un juego, en inglés | `#/game/<id>?panel=edit` | Edit: `<nombre del juego>` · Volko's Ludoteca | La de la colección |
| La clave, en castellano | `?panel=key` | Editar la colección · Volko's Ludoteca | La de la colección |
| La clave, en inglés | `?panel=key` | Edit the collection · Volko's Ludoteca | La de la colección |

La app es una sola página: el título cambia mientras se navega, pero la descripción y la vista previa al compartir son las mismas para cualquier dirección, porque quien las lee (WhatsApp, por ejemplo) no ejecuta la app.

## Vista previa al compartir

| Dato | Valor |
|---|---|
| Título | Volko's Ludoteca |
| Descripción | La ludoteca de Volko: todos sus juegos de mesa, para elegir qué jugar. |
| Imagen | `public/og.jpg`, de 1200 × 630: cajas de colores en un estante azul, sobre el azul oscuro de la app con estrellas, y el nombre |
| Texto alternativo de la imagen | Cajas de juegos en un estante y el nombre Volko's Ludoteca |
| Sitio | Volko's Ludoteca |
| Idioma | `es_AR`, con `en_US` como alternativo |
| Dirección | `https://volkos-ludoteca.vercel.app`, desde el 18/12. La variable del build `VITE_SITE_URL` la cambia; sin ella, el build usa esa |
| Tarjeta de Twitter | `summary_large_image`, con el mismo título, descripción e imagen |
| Buscadores | `noindex, nofollow`: es una app personal |

La descripción va en castellano porque los links se los manda Ángela a sus amigos. La interfaz sí cambia de idioma.

## Ícono

Provisorio y propuesto por Claude: un meeple rojo, de los colores de la dirección de diseño elegida el 18/12. En la pestaña del navegador va sin fondo, como pidió Ángela el 18/12. El ícono de la app instalada y la imagen para compartir lo llevan sobre el azul oscuro de la app (desde el 19/12; antes, sobre papel crema): un ícono transparente, iOS lo pinta de negro. Está dibujado en `scripts/brand.mjs`, que también arma la imagen para compartir (`npm run brand`). Ángela no tiene todavía un ícono propio para esta app.

| Archivo | Uso |
|---|---|
| `public/icons/ludoteca.ico` y `ludoteca.svg` | Pestaña del navegador |
| `public/icons/ludoteca-180.png` | Pantalla de inicio en iPhone |
| `public/icons/ludoteca-192.png` y `ludoteca-512.png` | App instalada (manifiesto) |
