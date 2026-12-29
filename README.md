# 11M Medical · Galería de productos

La página reúne 133 productos y 399 imágenes. Cada ficha permite ver y descargar la presentación, el contenido y los beneficios. El botón **Descargar 3 fotos** genera un ZIP en el navegador con los tres JPG originales.

## Uso

Busca por nombre, marca o número de producto. Puedes elegir una categoría y alternar entre la cuadrícula y la lista. El corazón guarda los favoritos en el navegador actual.

## Estructura

- `index.html` contiene la portada de la galería.
- `datos.js` contiene los productos por número, con su nombre, categoría, términos de búsqueda y nombre de archivo.
- `galeria.js` controla la navegación, los filtros, los favoritos y las descargas.
- `estilos.css` define la presentación para celulares y computadoras.
- `fotos/` conserva tres archivos JPG por producto. Por ejemplo, `025-1.jpg`, `025-2.jpg` y `025-3.jpg` corresponden al mismo producto.
- `vistas/` agrupa las miniaturas en láminas WebP de 4 × 4 ordenadas por número de producto. Cada celda mide 420 × 269 píxeles.

## Prueba local

Ejecuta `python -m http.server 8000` en la raíz del proyecto y abre [la galería local](http://localhost:8000/). La descarga conjunta requiere servir los archivos mediante HTTP o HTTPS.

La publicación en GitHub Pages usa la raíz de la rama principal. Todas las rutas del sitio son relativas.
