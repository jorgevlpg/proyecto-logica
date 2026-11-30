"""
preparar_base.py — Crea la base interna de perfumes (SQLite) a partir del CSV de Fragrantica.

    python preparar_base.py perfumes-fragrantica-con-notas-por-marca.csv sinonimos.csv

Hace lo mismo que el diccionario: minúsculas, sinónimos de notas unificados y, si dos filas tienen el mismo
nombre y marca, se queda la que tiene más votos. Resultado: perfumes.db (se usa sin el CSV).
Solo usa la biblioteca estándar de Python.
"""
import csv, re, sqlite3, sys, os

CSV = sys.argv[1] if len(sys.argv) > 1 else "../perfumes-fragrantica-con-notas-por-marca.csv"
SIN = sys.argv[2] if len(sys.argv) > 2 else "sinonimos.csv"
SALIDA = "perfumes.db"


def norm(x):
    return re.sub(r"\s+", " ", x.strip().lower())


mapa = {}
with open(SIN, encoding="utf-8") as fh:
    for row in csv.DictReader(fh):
        for v in row["variantes_unificadas"].split(" | "):
            if v:
                mapa[v] = row["nombre_que_se_usa"]


def canon(x):
    x = norm(x)
    return mapa.get(x, x)


def lista(celda):
    """Notas canónicas de una celda 'a|b|c', sin repetir y en orden."""
    out = []
    for x in (celda or "").split("|"):
        if x.strip():
            c = canon(x)
            if c not in out:
                out.append(c)
    return out


with open(CSV, encoding="utf-8") as fh:
    filas = sorted(csv.DictReader(fh), key=lambda r: -int(r["vote_count"] or 0))

if os.path.exists(SALIDA):
    os.remove(SALIDA)
db = sqlite3.connect(SALIDA)
db.execute("""CREATE TABLE perfumes (
    id INTEGER PRIMARY KEY, nombre TEXT, marca TEXT, anio INTEGER, genero TEXT,
    rating REAL, votos INTEGER, url TEXT,
    salida TEXT, corazon TEXT, fondo TEXT, planas TEXT, acordes TEXT)""")

vistos, n = set(), 0
for r in filas:
    clave = (r["name"].strip().lower(), r["brand"].strip().lower())
    if clave in vistos:
        continue
    vistos.add(clave)
    salida, corazon, fondo = lista(r["top_notes"]), lista(r["heart_notes"]), lista(r["base_notes"])
    planas = lista(r["notes_flat"])
    if not (salida or corazon or fondo or planas):
        continue
    acordes = []
    for par in (r["accords_intensidad"] or "").split("|"):
        if ":" in par:
            a, v = par.rsplit(":", 1)
            try:
                acordes.append(f"{norm(a)}:{int(float(v))}")
            except ValueError:
                pass
    anio = int(float(r["year"])) if r["year"] and 1500 < float(r["year"]) < 2100 else None
    db.execute("INSERT INTO perfumes VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
               (int(r["id"]), r["name"].strip(), r["brand"].strip(), anio, r["gender"],
                float(r["rating_avg"] or 0), int(float(r["vote_count"] or 0)), r["url"],
                "|".join(salida), "|".join(corazon), "|".join(fondo), "|".join(planas), "|".join(acordes)))
    n += 1
db.execute("CREATE INDEX idx_votos ON perfumes(votos)")
db.commit()
db.close()
print(f"{SALIDA}: {n} perfumes ({os.path.getsize(SALIDA)/1e6:.0f} MB)")
