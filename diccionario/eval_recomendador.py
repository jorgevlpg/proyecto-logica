"""
eval_recomendador.py — ¿Aparece el perfume Replica correcto entre las recomendaciones?

    python eval_recomendador.py dev|test|todo [-v]

Para cada descripción se calcula el ranking completo y se mira en qué lugar queda el perfume que inspiró el
recuerdo. Métricas: % en el primer lugar, en el top 5, top 10, top 50, lugar mediano y MRR (1/lugar promedio).
"""
import sys, statistics
from recomendador import Recomendador
import replica_casos as RC


def evaluar(casos, rec, verbose=False, etiqueta=""):
    lugares = []
    for nombre, texto in casos:
        rk = rec.ranking(texto)
        lugar = next((i + 1 for i, x in enumerate(rk) if x[1].nombre.lower() == nombre.lower()
                      and RC.MARCA.lower() in x[1].marca.lower()), None)
        lugares.append(lugar)
        if verbose:
            top = ", ".join(f"{x[1].nombre} ({x[1].marca})" for x in rk[:3])
            print(f"  {nombre:<26} lugar {str(lugar):>5} de {len(rk):>5} | top: {top}")
    n = len(casos)
    pct = lambda k: 100 * sum(1 for l in lugares if l and l <= k) / n
    mrr = sum(1 / l for l in lugares if l) / n
    med = statistics.median([l for l in lugares if l] or [0])
    print(f"\n{etiqueta}: {n} casos | top1 {pct(1):.0f} % | top5 {pct(5):.0f} % | top10 {pct(10):.0f} % | "
          f"top50 {pct(50):.0f} % | top200 {pct(200):.0f} % | lugar mediano {med:.0f} | MRR {mrr:.3f}")
    return lugares


if __name__ == "__main__":
    modo = sys.argv[1] if len(sys.argv) > 1 else "dev"
    v = "-v" in sys.argv
    rec = Recomendador()
    if modo in ("dev", "todo"):
        evaluar(RC.DEV, rec, v, "DEV ")
    if modo in ("test", "todo"):
        evaluar(RC.TEST, rec, v, "TEST")
