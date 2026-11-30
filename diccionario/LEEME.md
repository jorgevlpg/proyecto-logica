# Nariz digital (v2): recomendador de perfumes sin IA

Describes lo que buscas ("playa, sexy, piña y atardecer", "chimenea en invierno, sin dulce") y la app te
recomienda un perfume real, con una recapitulación de lo que pediste y la explicación de sus notas y acordes.
Solo usa la biblioteca estándar de Python (3.8 o más). No usa IA ni API.

## Uso
    python preparar_base.py ../perfumes-fragrantica-con-notas-por-marca.csv sinonimos.csv   # una sola vez (crea perfumes.db)
    python app.py                                   # modo conversación
    python app.py "bosque después de la lluvia"     # una consulta
    python app.py --votos 100 --n 8 "dulce y cremoso"

## Archivos
| Archivo | Para qué sirve |
|---|---|
| `app.py` | La app de terminal |
| `recomendador.py` | Puntaje de perfumes, embudo y explicación |
| `nariz_diccionario.py` | El intérprete: palabras → conceptos → notas y acordes |
| `conceptos.py`, `conceptos_extra.py` | El vocabulario (147 conceptos, unas 2 600 palabras). Aquí se agregan palabras |
| `construir_diccionario.py` | Calcula `diccionario.json` con el CSV: `python construir_diccionario.py ../perfumes-fragrantica-con-notas-por-marca.csv sinonimos.csv trad_todas.txt` |
| `preparar_base.py` | Crea `perfumes.db` (136 213 perfumes) |
| `diccionario_legible.csv` | El diccionario en tabla para revisarlo (`python exportar_legible.py` lo regenera) |
| `omitidas.txt` | Palabras que se descartaron al ampliar y por qué |
| `evaluar.py` + `corpus_dev.py`, `corpus_test.py` | Mide qué tan bien entiende el diccionario |
| `eval_autoconsistencia.py` | Prueba objetiva del recomendador (describir un perfume con sus propias notas/acordes) |
| `eval_recomendador.py` + `replica_casos.py` | Prueba con los perfumes Replica de Maison Margiela |

## Cómo decide (resumen)
1. El diccionario detecta conceptos, negaciones ("sin"), intensidad ("muy", "un toque de") y corrige errores de ortografía.
2. Se descartan los perfumes con una nota prohibida o con menos de 300 votos (`--votos` lo cambia).
3. Cada perfume recibe un ajuste de 0 a 1 por concepto: 50 % notas y 50 % acordes (con su intensidad).
4. Puntaje = promedio ponderado de ajustes × cobertura (cumplir TODO lo pedido) × calidad (calificación y votos).
   Lo negado penaliza. Entre más palabras da el usuario, más se reduce la lista (embudo).
