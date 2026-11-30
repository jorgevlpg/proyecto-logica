"""Exporta el diccionario a una tabla para revisarlo en Excel o Google Sheets."""
import csv, json
d = json.load(open("diccionario.json", encoding="utf-8"))
with open("diccionario_legible.csv", "w", newline="", encoding="utf-8") as fh:
    w = csv.writer(fh)
    w.writerow(["concepto", "tipo", "num_palabras", "palabras que lo activan", "acordes (peso)", "num_notas", "mejores notas (puntaje)"])
    for cid, c in d["conceptos"].items():
        ac = ", ".join(f"{a} ({p})" for a, p in c.get("acordes", {}).items())
        top = sorted(c["notas"].items(), key=lambda x: -x[1]["puntaje"])[:12]
        nt = ", ".join(f"{d['notas'][n]['es']} / {n} ({v['puntaje']})" for n, v in top)
        w.writerow([cid, c["tipo"], len(c["sinonimos"]), ", ".join(c["sinonimos"]), ac, len(c["notas"]), nt])
print("diccionario_legible.csv:", len(d["conceptos"]), "conceptos")
