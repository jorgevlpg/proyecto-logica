import itertools, statistics, sys
from recomendador import Recomendador
import replica_casos as RC
rec = Recomendador(min_votos=50)
def correr(casos, **kw):
    for k, v in kw.items():
        if k != "min_votos": setattr(rec, k, v)
    lugares = []
    for nombre, texto in casos:
        rk = rec.ranking(texto, min_votos=kw.get("min_votos"))
        lugares.append(next((i + 1 for i, x in enumerate(rk) if x[1].nombre.lower() == nombre.lower() and "margiela" in x[1].marca.lower()), None))
    n = len(casos)
    mrr = sum(1 / l for l in lugares if l) / n
    med = statistics.median([l if l else 10**6 for l in lugares])
    t = lambda k: sum(1 for l in lugares if l and l <= k)
    return mrr, med, t(10), t(50), t(200)
res = []
for wn, cal, pop, ce, mv in itertools.product([0.3, 0.5, 0.7], [0.15], [0.05, 0.25], [1.0, 2.0], [50, 300]):
    r = correr(RC.DEV, w_notas=wn, peso_cal=cal, peso_pop=pop, cob_exp=ce, min_votos=mv)
    res.append((r, (wn, cal, pop, ce, mv)))
    print(f"w_notas={wn} pop={pop} cob_exp={ce} min_votos={mv} -> MRR {r[0]:.3f} mediana {r[1]:.0f} top10 {r[2]} top50 {r[3]} top200 {r[4]}", flush=True)
