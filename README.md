# Aromatica — proyecto de lógica

Cuéntanos un recuerdo («playa, sexy, piña y atardecer») y te recomendamos perfumes reales, explicando qué notas y
acordes responden a lo que pediste.

Proyecto final de **Lógica Matemática y Matemáticas Discretas** · Ingeniería en Inteligencia Artificial ·
Universidad Iberoamericana. Jorge Velázquez de León, Gabriel Attie y Nathan Marcos.

## Cómo funciona este sitio

Es exactamente la misma aplicación que corre en localhost, pero sin servidor: el código Python del proyecto
(diccionario, intérprete y recomendador) se ejecuta **dentro de tu navegador** con
[Pyodide](https://pyodide.org) (Python compilado a WebAssembly). Sin IA y sin APIs: solo un diccionario y una
base de datos de perfumes que se descargan junto con la página.

- La primera vez tarda unos segundos en preparar el diccionario; después las búsquedas son inmediatas.
- La base incluye los perfumes con al menos 300 votos (12 281 de los 136 213 del proyecto completo).
- Los archivos `nariz_diccionario.py`, `recomendador.py` y `puente.py` son el código del proyecto; `app.js` e
  `index.css` son la interfaz ya compilada.

Datos de perfumes: Fragrantica (versión procesada para uso académico).
