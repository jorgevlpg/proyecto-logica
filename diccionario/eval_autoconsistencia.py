"""
eval_autoconsistencia.py — ¿El recomendador encuentra un perfume real si lo describo con sus propias notas o acordes?

  A) 3 notas del perfume, dichas en español ("bergamota, vainilla y sándalo")
  B) sus 3 acordes más intensos, dichos con palabras del diccionario ("amaderado, dulce y vainilla")
Mide el lugar del perfume entre todos los elegibles. Es una prueba objetiva del mecanismo (palabras → notas y
acordes → perfumes), sin depender de cómo interprete cada persona un recuerdo.
"""
import random, statistics, sys
from recomendador import Recomendador

ACORDE_PALABRA = {"woody": "amaderado", "citrus": "cítrico", "sweet": "dulce", "floral": "floral", "fruity": "afrutado",
                  "musky": "almizcle", "white floral": "flores blancas", "vanilla": "vainilla", "fresh": "fresco",
                  "green": "verde", "rose": "rosa", "earthy": "tierra", "leather": "cuero", "amber": "ámbar",
                  "powdery": "polvoso", "aquatic": "agua", "tropical": "tropical", "smoky": "ahumado",
                  "tobacco": "tabaco", "coffee": "café", "caramel": "caramelo", "cinnamon": "canela",
                  "lavender": "lavanda", "coconut": "coco", "oud": "oud", "iris": "iris", "violet": "violeta",
                  "patchouli": "pachuli", "honey": "miel", "almond": "almendra", "cherry": "cereza", "marine": "mar",
                  "herbal": "herbal", "mossy": "musgo", "balsamic": "incienso", "warm spicy": "especiado"}

rec = Recomendador()
rng = random.Random(7)
pool = [p for p in rec.perfumes if p.votos >= 1000 and len(p.notas) >= 5 and len(p.acordes) >= 5]
rng.shuffle(pool)
muestra = pool[:100]


def lugar(texto, objetivo):
    rk = rec.ranking(texto)
    return next((i + 1 for i, x in enumerate(rk) if x[1].id == objetivo.id), None), len(rk)


def informe(nombre, lugares):
    n = len(lugares)
    pct = lambda k: 100 * sum(1 for l in lugares if l and l <= k) / n
    med = statistics.median([l if l else 10**6 for l in lugares])
    print(f"{nombre}: {n} perfumes | top1 {pct(1):.0f} % | top5 {pct(5):.0f} % | top10 {pct(10):.0f} % | "
          f"top50 {pct(50):.0f} % | lugar mediano {med:.0f}")


A, B = [], []
for p in muestra:
    # A: notas con nombre en español que el diccionario conoce como notas
    notas = [n for n in p.notas if n in rec.es]
    rng.shuffle(notas)
    if len(notas) >= 3:
        texto = ", ".join(rec.es[n] for n in notas[:3])
        A.append(lugar(texto, p)[0])
    # B: acordes con palabra
    top = [a for a, v in sorted(p.acordes.items(), key=lambda x: -x[1]) if a in ACORDE_PALABRA][:3]
    if len(top) == 3:
        texto = ", ".join(ACORDE_PALABRA[a] for a in top)
        B.append(lugar(texto, p)[0])
informe("A) 3 notas dichas en español   ", A)
informe("B) 3 acordes dichos en palabras", B)
