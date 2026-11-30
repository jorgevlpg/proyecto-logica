"""
evaluar.py — Mide qué tan bien entiende el diccionario un conjunto de descripciones.

    python evaluar.py corpus_dev          # imprime métricas y los casos que fallan
    python evaluar.py corpus_dev -q       # solo métricas

Métricas:
  recall de conceptos   de los conceptos esperados, cuántos detectó
  precisión             de los conceptos que detectó, cuántos eran esperados
  negaciones            casos donde los conceptos negados coinciden exactamente
  notas                 casos donde las notas esperadas salen entre las 30 mejores
  casos perfectos       casos donde todo lo anterior es correcto
"""
import sys, importlib
from nariz_diccionario import Interprete


def evaluar(nombre_corpus, verbose=True):
    mod = importlib.import_module(nombre_corpus)
    nariz = Interprete("diccionario.json")
    tp = fp = fn = 0
    neg_ok = neg_tot = notas_ok = notas_tot = perfectos = 0
    fallos = []
    for texto, pos_esp, neg_esp, notas_esp in mod.CASOS:
        r = nariz.interpretar(texto)
        det_pos = {d["concepto"] for d in r["entendido"] if not d["negado"] and not d["concepto"].startswith("nota:")}
        det_neg = {d["concepto"] for d in r["entendido"] if d["negado"] and not d["concepto"].startswith("nota:")}
        t = len(pos_esp & det_pos); f = len(det_pos - pos_esp); m = len(pos_esp - det_pos)
        tp += t; fp += f; fn += m
        ok_neg = (det_neg == neg_esp)
        neg_tot += 1; neg_ok += ok_neg
        top30 = [n for n, _ in sorted(r["todas_notas"].items(), key=lambda x: -x[1])[:30]]
        faltan_notas = {n for n in notas_esp if n not in top30}
        ok_notas = not faltan_notas
        notas_tot += 1; notas_ok += ok_notas
        perfecto = (f == 0 and m == 0 and ok_neg and ok_notas)
        perfectos += perfecto
        if not perfecto:
            fallos.append((texto, pos_esp, det_pos, neg_esp, det_neg, faltan_notas, r))
    n = len(mod.CASOS)
    rec = tp / (tp + fn) if tp + fn else 1.0
    prec = tp / (tp + fp) if tp + fp else 1.0
    print(f"\n=== {nombre_corpus}: {n} casos ===")
    print(f"recall de conceptos : {100*rec:5.1f} %   ({tp} de {tp+fn})")
    print(f"precisión           : {100*prec:5.1f} %   ({tp} de {tp+fp})")
    print(f"negaciones exactas  : {100*neg_ok/neg_tot:5.1f} %")
    print(f"notas esperadas     : {100*notas_ok/notas_tot:5.1f} %")
    print(f"casos perfectos     : {100*perfectos/n:5.1f} %   ({perfectos} de {n})")
    if verbose:
        for texto, pe, dp, ne, dn, fl, r in fallos:
            print(f"\n✗ {texto}")
            if pe != dp:
                print(f"   conceptos: esperado {sorted(pe)} / detectó {sorted(dp)}   (faltan {sorted(pe-dp)}, sobran {sorted(dp-pe)})")
            if ne != dn:
                print(f"   negados: esperado {sorted(ne)} / detectó {sorted(dn)}")
            if fl:
                print(f"   notas fuera del top 30: {sorted(fl)}")
            if r["no_reconocidas"]:
                print(f"   no reconocidas: {r['no_reconocidas']}")
    return rec, prec


if __name__ == "__main__":
    nombre = sys.argv[1] if len(sys.argv) > 1 else "corpus_dev"
    evaluar(nombre, verbose="-q" not in sys.argv)
