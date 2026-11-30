"""
construir_diccionario.py — Genera diccionario.json a partir del CSV de Fragrantica y de conceptos.py.

Uso:  python construir_diccionario.py perfumes-fragrantica-con-notas-por-marca.csv sinonimos.csv

Qué calcula:
  1. Limpia las notas (minúsculas, espacios, sinónimos de sinonimos.csv).
  2. Calcula frecuencia y nivel típico de cada nota (moda; empate -> fondo > corazón > salida).
  3. Calcula qué tan asociada está cada nota con cada acorde y con cada género usando NPMI
     (información mutua puntual normalizada, entre -1 y 1).
  4. Para cada concepto calcula un puntaje 0..1 para cada nota y guarda las mejores.
"""
import csv, json, math, re, sys, unicodedata, collections
from conceptos import CONCEPTOS, NEGACIONES, INTENSIFICADORES, ATENUADORES, RELLENO

CSV = sys.argv[1] if len(sys.argv) > 1 else "../datos.csv"
SIN = sys.argv[2] if len(sys.argv) > 2 else "../salida/sinonimos.csv"
TRAD = sys.argv[3] if len(sys.argv) > 3 else "trad_todas.txt"

K_MIN = 5          # una nota debe estar en al menos 5 perfumes para usarse
K_ASOC = 20        # para calcular asociación con acordes se piden al menos 20 perfumes
MIN_JUNTOS = 10    # y al menos 10 perfumes con la nota y el acorde a la vez
TOP = 300          # notas que se guardan por concepto (v2: cientos, no 40)
MIN_PUNTAJE = 0.04

def sin_acentos(t):
    return "".join(c for c in unicodedata.normalize("NFD", t) if unicodedata.category(c) != "Mn")

def norm_nota(x):
    return re.sub(r"\s+", " ", x.strip().lower())

# ---------- sinónimos de notas ----------
mapa = {}
with open(SIN, encoding="utf-8") as fh:
    for row in csv.DictReader(fh):
        rep = row["nombre_que_se_usa"]
        for v in row["variantes_unificadas"].split(" | "):
            if v:
                mapa[v] = rep
def canon(x):
    x = norm_nota(x)
    return mapa.get(x, x)

# ---------- leer perfumes ----------
vistos = set()
perfumes = []   # (notas:set, niveles:dict, acordes:set, genero)
with open(CSV, encoding="utf-8") as fh:
    filas = sorted(csv.DictReader(fh), key=lambda r: -int(r["vote_count"] or 0))
for r in filas:
    clave = (r["name"].strip().lower(), r["brand"].strip().lower())
    if clave in vistos:
        continue
    vistos.add(clave)
    niv = {}
    for col, L in (("top_notes", "salida"), ("heart_notes", "corazon"), ("base_notes", "fondo")):
        for x in (r[col] or "").split("|"):
            if x.strip():
                niv.setdefault(canon(x), L)
    flat = {canon(x) for x in (r["notes_flat"] or "").split("|") if x.strip()}
    notas = set(niv) | flat
    if not notas:
        continue
    acordes = {norm_nota(a) for a in (r["accords"] or "").split("|") if a.strip()}
    perfumes.append((notas, niv, acordes, r["gender"]))
T = len(perfumes)

frec = collections.Counter()
nivel_cnt = collections.defaultdict(collections.Counter)
for notas, niv, _, _ in perfumes:
    frec.update(notas)
    for n, L in niv.items():
        nivel_cnt[n][L] += 1
ORD = {"fondo": 0, "corazon": 1, "salida": 2}
def nivel_tipico(n):
    c = nivel_cnt.get(n)
    if not c:
        return None
    m = max(c.values())
    return sorted([L for L in c if c[L] == m], key=ORD.get)[0]
U = {n for n in frec if frec[n] >= K_MIN and nivel_tipico(n)}

# ---------- NPMI nota-acorde y nota-género ----------
def npmi(c_xy, c_x, c_y, N):
    if c_xy == 0:
        return -1.0
    p_xy, p_x, p_y = c_xy / N, c_x / N, c_y / N
    if p_xy >= 1:
        return 1.0
    return math.log(p_xy / (p_x * p_y)) / -math.log(p_xy)

con_acordes = [(n, a) for n, _, a, _ in perfumes if a]
NA = len(con_acordes)
frec_na = collections.Counter()
frec_a = collections.Counter()
junt_na = collections.defaultdict(collections.Counter)
for notas, acordes in con_acordes:
    frec_a.update(acordes)
    for n in notas:
        if n in U:
            frec_na[n] += 1
            junt_na[n].update(acordes)

frec_g = collections.Counter(g for *_, g in perfumes)
junt_ng = collections.defaultdict(collections.Counter)
for notas, _, _, g in perfumes:
    for n in notas:
        if n in U:
            junt_ng[n][g] += 1

def confiable(n):
    return min(1.0, math.log10(frec[n]) / 3)   # 1000 perfumes o más -> 1

def asoc_acorde(n, a):
    c = junt_na[n].get(a, 0)
    if frec_na[n] < K_ASOC or c < MIN_JUNTOS:
        return 0.0
    return max(0.0, npmi(c, frec_na[n], frec_a[a], NA))

def asoc_genero(n, g):
    c = junt_ng[n].get(g, 0)
    if frec[n] < K_ASOC or c < MIN_JUNTOS:
        return 0.0
    return max(0.0, npmi(c, frec[n], frec_g[g], T))

# ---------- revisar conceptos ----------
errores, avisos = [], []
dueño = {}
for cid, c in CONCEPTOS.items():
    for s in c["sinonimos"]:
        s2 = sin_acentos(s.lower()).strip()
        if s2 in dueño and dueño[s2] != cid:
            errores.append(f"'{s2}' está en {dueño[s2]} y en {cid}")
        dueño[s2] = cid
    for a in c.get("acordes", {}):
        if a not in frec_a:
            errores.append(f"{cid}: el acorde '{a}' no existe")
    for n in c.get("semillas", []):
        if n not in U:
            avisos.append(f"{cid}: la semilla '{n}' no está en las notas usables (se ignora)")
if errores:
    print("\n".join(errores)); sys.exit(1)

# ---------- puntajes por concepto ----------
dicc = {"meta": {"perfumes": T, "notas_usables": len(U), "perfumes_con_acordes": NA,
                 "parametros": {"K_MIN": K_MIN, "K_ASOC": K_ASOC, "MIN_JUNTOS": MIN_JUNTOS, "TOP": TOP}},
        "conceptos": {}, "notas": {}, "negaciones": NEGACIONES,
        "intensificadores": INTENSIFICADORES, "atenuadores": ATENUADORES, "relleno": RELLENO}

for cid, c in CONCEPTOS.items():
    p = collections.Counter()
    origen = {}
    if c["tipo"] == "genero":
        g = c["genero"]
        for n in U:
            v = asoc_genero(n, g) * confiable(n)
            if v > 0:
                p[n] = v; origen[n] = "genero"
    else:
        ac = c.get("acordes", {})
        tot = sum(ac.values()) or 1
        for n in U:
            v = sum(w * asoc_acorde(n, a) for a, w in ac.items()) / tot * confiable(n)
            if v > 0:
                p[n] = v; origen[n] = "acordes"
        maxv = max(p.values()) if p else 1
        for n in p:
            p[n] = 0.8 * p[n] / maxv            # lo calculado por acordes queda entre 0 y 0.8
        for pat in c.get("patrones", []):
            rx = re.compile(pat)
            for n in U:
                if rx.search(n):
                    v = 0.85 if frec[n] >= 50 else 0.6
                    if v > p[n]:
                        p[n] = v; origen[n] = "nombre"
        for n in c.get("semillas", []):
            if n in U:
                p[n] = 1.0; origen[n] = "semilla"
    maxv = max(p.values()) if p else 1
    top = [(n, round(v / maxv, 3)) for n, v in p.most_common() if v / maxv >= MIN_PUNTAJE][:TOP]
    dicc["conceptos"][cid] = {
        "tipo": c["tipo"],
        "sinonimos": sorted({sin_acentos(s.lower()) for s in c["sinonimos"]}),
        "acordes": c.get("acordes", {}),
        "notas": {n: {"puntaje": v, "origen": origen[n]} for n, v in top},
    }
    if c["tipo"] == "genero":
        dicc["conceptos"][cid]["genero"] = c["genero"]

# ---------- todas las notas usables, con su nombre en español ----------
trad = {}
with open(TRAD, encoding="utf-8") as fh:
    for linea in fh:
        p = linea.rstrip("\n").split("|")
        if len(p) == 3:
            trad[p[0]] = (p[1], [x.strip() for x in p[2].split(";") if x.strip()])
sin_trad = [n for n in U if n not in trad]
if sin_trad:
    avisos.append(f"{len(sin_trad)} notas sin traducción, por ejemplo {sin_trad[:5]}")

def frase(t):
    t = sin_acentos(t.lower())
    t = re.sub(r"[^a-z0-9ñ\s]", " ", t)
    return " ".join(t.split())

usadas = {n for c in dicc["conceptos"].values() for n in c["notas"]} | U
for n in sorted(usadas):
    es, sins = trad.get(n, (n, []))
    dicc["notas"][n] = {"nivel": nivel_tipico(n), "frecuencia": frec[n], "es": es, "sinonimos_es": sins}

# índice frase -> notas (español, sinónimos e inglés). Una frase puede dar varias notas.
indice_notas = collections.defaultdict(set)
for n in U:
    es, sins = trad.get(n, (n, []))
    for f in [es] + sins + [n]:
        f2 = frase(f)
        if f2:
            indice_notas[f2].add(n)
# nombres en inglés que se unificaron como sinónimos (vanille, cedarwood...) apuntan a su nota canónica
for variante, rep in mapa.items():
    if rep in U:
        indice_notas[frase(variante)].add(rep)
dicc["notas_es"] = {f: sorted(ns, key=lambda n: -frec[n]) for f, ns in sorted(indice_notas.items())}

json.dump(dicc, open("diccionario.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"Perfumes: {T} | notas usables: {len(U)} | conceptos: {len(CONCEPTOS)} | "
      f"palabras de conceptos: {len(dueño)} | notas en el diccionario: {len(usadas)} | "
      f"frases para pedir notas por nombre: {len(dicc['notas_es'])}")
for a in avisos:
    print("AVISO:", a)
