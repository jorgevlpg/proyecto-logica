# Aromatica — proyecto de lógica

Cuéntanos un recuerdo («playa, sexy, piña y atardecer») y te recomendamos perfumes reales, explicando qué notas y acordes responden a lo que pediste.

**Sitio en línea:** https://jorgevlpg.github.io/proyecto-logica/

Proyecto final de **Lógica Matemática y Matemáticas Discretas** · Ingeniería en Inteligencia Artificial · Universidad Iberoamericana.
Jorge Velázquez de León, Gabriel Attie y Nathan Marcos.

Sin IA y sin APIs: un diccionario y una base de datos de perfumes. El código Python corre **dentro del navegador** con [Pyodide](https://pyodide.org).

## Cómo está organizado

| Carpeta | Qué contiene |
|---|---|
| `web/` | La página (React + Vite): pantallas, colores, animaciones |
| `diccionario/` | Código Python: diccionario, intérprete, recomendador y pruebas |
| `.github/workflows/pages.yml` | Compila y publica el sitio solo, cada vez que se sube un cambio a `main` |

## Trabajar desde tu computadora

Necesitas [Git](https://git-scm.com) y [Node 20+](https://nodejs.org).

```bash
git clone https://github.com/jorgevlpg/proyecto-logica.git
cd proyecto-logica/web
npm install
npm run dev
```

Abre http://localhost:5173, haz tus cambios y se ven al instante.

Para publicarlos:

```bash
git add .
git commit -m "describe tu cambio"
git push
```

En cerca de un minuto el sitio en línea se actualiza solo.

## Dónde cambiar cada cosa

- **Textos, colores y animaciones:** `web/src/` (estilos en `src/estilos/tokens.css`, pantallas en `src/componentes/`).
- **Palabras del diccionario:** `diccionario/conceptos.py` y `conceptos_extra.py`. Después hay que regenerar `diccionario.json` con `construir_diccionario.py`, que necesita el CSV de Fragrantica (no está en este repositorio).
- **Cómo se calcula la recomendación:** `diccionario/recomendador.py` y `nariz_diccionario.py`. Se copian solos al sitio al compilar.

Datos de perfumes: Fragrantica (versión procesada para uso académico).
