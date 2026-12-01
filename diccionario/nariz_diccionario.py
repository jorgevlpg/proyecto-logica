"""
nariz_diccionario.py (v2) — Traduce la descripción del usuario a conceptos, notas y acordes.

Sin IA y sin API: solo el diccionario (diccionario.json), calculado con los perfumes de Fragrantica.

    from nariz_diccionario import Interprete
    nariz = Interprete("diccionario.json")
    r = nariz.interpretar("algo dulce de playa al atardecer, sin cítricos")

El resultado trae:
    entendido        lista de conceptos detectados (palabra, concepto, peso, negado, corregida)
    no_reconocidas   palabras con contenido que el diccionario no entendió
    cobertura        fracción de las palabras con contenido que sí se entendieron (0 a 1)
    avisos           cosas que el usuario debe saber (contradicciones, correcciones, etc.)
    notas            ranking de notas con puntaje
    todas_notas      dict nota -> puntaje (para el recomendador)
    prohibidas       notas que el usuario no quiere
    perfil_acordes   dict acorde -> peso (0 a 1), completo (para el recomendador)
    por_nivel        mejores notas de salida, corazón y fondo

Cómo combina conceptos (el embudo: entre más describe, más específico):
    suma(n)      = Σ w_c · p_c(n) / Σ w_c
    cobertura(n) = Σ w_c [p_c(n) > 0] / Σ w_c
    final(n)     = suma(n) · cobertura(n)
"""
import json, re, sys, unicodedata, collections, difflib

PALABRAS_VACIAS = set("""a al algo ante como con contra de del desde el ella ellos en entre es esa ese eso esta este esto
estos estas hacia hasta la las le les lo los me mi mis muy o oler olor olores para pero por que quiero quisiera quiere
se sea su sus tenga tengo tipo un una uno unos unas y e u ya yo ser soy eres somos tu tus olorcito aroma aromas perfume
perfumes fragancia fragancias colonia colonias locion cuando donde mas recuerda recuerde recuerdo recuerdos recuerdame
gustaria gusta gustan busco buscando necesito necesitaba dame damelo recomienda recomiendame recomendar favor porfa
porfavor algun alguna alguno algunos onda vibra estilo hay estar estaba estoy estan fue iba era tambien tener tiene
tenia despues antes mojada mojado luego mientras huela huele huelo huelen oliera pues entonces asi ademas aunque
porque si sobre segun cosa cosas parecido parecida parezca parece tal vez quizas cual cuales mismo misma voy va vas
van vamos hago hace hacer hizo ir ver veo vi dia dias veces te tarde llego llegar llegue siento sentir sentia
imagino imaginar pienso pensar puedo poder prefiero preferir decir digo dices ando traigo traer lleva llevar
salgo ponerme ponga pongan quisiera queria gustaria quiero hacia nuevo nueva nuevos nuevas recien pleno plena
alguien especial hecho hecha prepara preparar preparando casa familia caminata caminar paseo pasear sentado sentada junto
bajo luz ceremonia leyendo leer viendo mirando estando estar""".split())

# Palabras que cortan una negación o un modificador
CORTES_PALABRA = {"pero", "aunque", "con", "sino", "quiero", "busco", "necesito", "quisiera", "ademas",
                  "tambien", "que", "donde", "cuando", "mientras", "porque"}
# Negaciones que se extienden por una lista ("sin cítricos y dulces", "odio el humo ni el cuero")
NEG_FUERTES = {"sin", "nada de", "nada", "evitar", "evita", "odio", "cero", "ni", "no quiero",
               "no me gusta", "no me gustan"}
CONECTORES_LISTA = {"y", "e", "o", "u"}

# Palabras ambiguas: solo cuentan como concepto si el contexto lo confirma.
# funcion(anterior, siguiente) -> True si se debe tomar como concepto.
PREP_TE = {"de", "con", "y", "e", "un", "una", "el", "del", "al", "a", "sin", "ni", "tipo", "olor", "aroma", "sabor"}
TIPOS_TE = {"verde", "negro", "blanco", "rojo", "chai", "matcha", "earl", "grey", "de", "con", "y", "e", "o"}
SAL_PREV = {"a", "de", "con", "y", "e", "la", "una", "olor", "sabor", "tipo", "sin", "ni", None}
SAL_SIG_NO = {"de", "a", "para", "conmigo", "ya", "y"}
AMBIGUAS = {
    "te": lambda p, n: p in PREP_TE and (n is None or n in TIPOS_TE or n in ",.;:!?"),
    "tarde": lambda p, n: p in {"la", "una", "esa", "esta", "en", "por", "de", "toda", "cada", "al", "las", "mi"},
    "sal": lambda p, n: p in SAL_PREV and n not in SAL_SIG_NO,
}
SIGNOS = set(",.;:!?")


def normalizar(texto):
    # "té" con acento es la bebida; "papá" con acento es el padre (sin acento se confunden con te y papa)
    texto = re.sub(r"\bté\b", "tea", texto, flags=re.I)
    texto = re.sub(r"\bpapá\b", "padre", texto, flags=re.I)
    t = unicodedata.normalize("NFD", texto.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    t = re.sub(r"[^a-z0-9ñ,.;:!?\s]", " ", t)
    t = re.sub(r"([,.;:!?])", r" \1 ", t)
    return t.split()


def crudos(texto):
    """Mismas palabras que normalizar() pero con la ortografía original (acentos y ñ), para mostrarlas al usuario."""
    t = re.sub(r"[^a-záéíóúüñ0-9,.;:!?\s]", " ", texto.lower())
    t = re.sub(r"([,.;:!?])", r" \1 ", t)
    return t.split()


def variantes(tok):
    """Formas alternativas para plurales, femeninos, diminutivos y superlativos."""
    v = []
    if tok.endswith("es"): v.append(tok[:-2])
    if tok.endswith("s"): v.append(tok[:-1])
    if len(tok) >= 5:                                  # cambio de género solo en palabras de 5+ letras ("cara" no es "caro")
        if tok.endswith("a"): v += [tok[:-1] + "o", tok[:-1]]
        if tok.endswith("as"): v += [tok[:-2] + "o", tok[:-2]]
        if tok.endswith("os"): v.append(tok[:-2] + "o")
    for dim, base in (("ito", "o"), ("ita", "a"), ("itos", "os"), ("itas", "as"), ("cito", ""), ("cita", ""),
                      ("isimo", "o"), ("isima", "a")):
        if tok.endswith(dim): v.append(tok[: -len(dim)] + base)
    return v


# Pares de conceptos opuestos: pedir los dos a la vez (sin negar ninguno) es una contradiccion.
OPUESTOS = [("dulce", "amargo"), ("calido", "frio"), ("dia", "noche"), ("verano", "invierno"),
            ("juvenil", "maduro"), ("suave", "intenso"), ("relajante", "energetico")]


class Interprete:
    def __init__(self, ruta="diccionario.json"):
        d = json.load(open(ruta, encoding="utf-8"))
        self.vacias = PALABRAS_VACIAS | set(d.get("relleno", []))
        self.conceptos = d["conceptos"]
        self.info_notas = d["notas"]
        self.indice = {}                      # frase -> concepto
        for cid, c in self.conceptos.items():
            for s in c["sinonimos"]:
                self.indice[" ".join(normalizar(s))] = cid
        self.neg = {" ".join(normalizar(x)) for x in d["negaciones"]}
        self.intens = {" ".join(normalizar(k)): v for k, v in d["intensificadores"].items()}
        self.atenua = {" ".join(normalizar(k)): v for k, v in d["atenuadores"].items()}
        notas_es = d.get("notas_es", {})
        # En los conceptos que agrupan ingredientes, el nombre de una nota específica va directo a esa nota.
        for f, cid in list(self.indice.items()):
            c = self.conceptos[cid]
            if c["tipo"] == "ingrediente" and f != cid.replace("_", " ") and f in notas_es:
                del self.indice[f]
        self.indice_notas = {f: ns for f, ns in notas_es.items()
                             if f not in self.indice and f not in self.vacias
                             and f not in self.neg and f not in self.intens and f not in self.atenua}
        self._tmp = {}
        self.max_ng = max(len(k.split()) for k in list(self.indice) + list(self.neg) + list(self.intens)
                          + list(self.atenua) + list(self.indice_notas))
        # vocabulario de una sola palabra, para corregir errores de ortografía
        self.vocab = sorted({k for k in list(self.indice) + list(self.indice_notas) + list(self.intens)
                             + list(self.atenua) if " " not in k and len(k) >= 5})

    # ------------------------------------------------------------------ utilidades
    def concepto(self, cid):
        return self.conceptos[cid] if cid in self.conceptos else self._tmp[cid]

    def _nota_nombrada(self, frase):
        cid = "nota:" + frase
        ns = self.indice_notas[frase]
        self._tmp[cid] = {"tipo": "ingrediente", "acordes": {},
                          "notas": {n: {"puntaje": 1.0, "origen": "semilla"} for n in ns}}
        return cid

    def _buscar(self, frase):
        """Devuelve (tipo, valor) si la frase es concepto, nota, negación o modificador."""
        if frase in self.indice:
            return "concepto", self.indice[frase]
        if frase in self.indice_notas:
            return "concepto", self._nota_nombrada(frase)
        if frase in self.neg:
            return "neg", None
        if frase in self.intens:
            return "mod", self.intens[frase]
        if frase in self.atenua:
            return "mod", self.atenua[frase]
        return None

    def _permitido(self, frase, ant, sig):
        """Las palabras ambiguas solo cuentan si el contexto lo confirma."""
        return frase not in AMBIGUAS or AMBIGUAS[frase](ant, sig)

    @staticmethod
    def _distancia(a, b, tope):
        """Distancia de Damerau-Levenshtein (con transposiciones); corta si pasa de `tope`."""
        if abs(len(a) - len(b)) > tope:
            return tope + 1
        prev2, prev = None, list(range(len(b) + 1))
        for i in range(1, len(a) + 1):
            cur = [i] + [0] * len(b)
            for j in range(1, len(b) + 1):
                costo = 0 if a[i - 1] == b[j - 1] else 1
                cur[j] = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + costo)
                if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                    cur[j] = min(cur[j], prev2[j - 2] + 1)
            prev2, prev = prev, cur
        return prev[len(b)]

    def _corregir(self, tok):
        """Corrige errores de ortografía: distancia 1 en palabras de 4 a 6 letras, hasta 2 en palabras largas.
        Devuelve la palabra del diccionario o None (si hay empate entre dos palabras distintas, no corrige)."""
        if len(tok) < 6 or not tok.isalpha():            # palabras cortas: demasiado riesgo de "corregir" bien escrito
            return None
        tope = 1 if len(tok) <= 8 else 2
        mejores, mejor_d = [], tope + 1
        for c in self.vocab:
            if c[0] != tok[0] and c[1:2] != tok[0:1]:     # la primera letra casi siempre se escribe bien
                continue
            d = self._distancia(tok, c, tope)
            # en palabras de hasta 8 letras una sola letra distinta suele ser otra palabra real (salido/salado)
            if d == 1 and len(tok) <= 8 and len(tok) == len(c) and sum(x != y for x, y in zip(tok, c)) == 1:
                continue
            if d < mejor_d:
                mejores, mejor_d = [c], d
            elif d == mejor_d and d <= tope:
                mejores.append(c)
        if mejor_d > tope or not mejores:
            return None
        if len(mejores) == 1:
            return mejores[0]
        conceptos = [m for m in mejores if m in self.indice]       # gana el que es un concepto
        if len(conceptos) == 1:
            return conceptos[0]
        destinos = {str(self._buscar(m)) for m in mejores}
        return mejores[0] if len(destinos) == 1 else None          # si siguen empatados y distintos, no corrige

    # -------------------------------------------------------------- 1. detectar conceptos
    def detectar(self, texto):
        toks = normalizar(texto)
        raw = crudos(texto)
        if len(raw) != len(toks):
            raw = toks
        i, eventos, no_rec, avisos = 0, [], [], []
        contenido = entendidas = 0
        n = len(toks)
        while i < n:
            ant = toks[i - 1] if i > 0 else None
            encontrado = None
            for L in range(min(self.max_ng, n - i), 0, -1):
                frase = " ".join(toks[i:i + L])
                r = self._buscar(frase)
                if not r:
                    continue
                sig = toks[i + L] if i + L < n else None
                if L == 1 and not self._permitido(frase, ant, sig):
                    continue
                encontrado = (r[0], r[1], frase, L, False)
                # Si es el nombre de una nota pero una variante (plural, femenino) es un concepto, gana el concepto:
                # "dulces" es el concepto dulce y no la nota "caramelos".
                if L == 1 and r[0] == "concepto" and frase in self.indice_notas and frase not in self.indice:
                    plurales = [frase[:-1]] if frase.endswith("s") else []
                    plurales += [frase[:-2]] if frase.endswith("es") else []
                    for v in plurales:
                        if v in self.indice and self._permitido(v, ant, sig):
                            encontrado = ("concepto", self.indice[v], frase, L, False)
                            break
                break
            tok = toks[i]
            sig1 = toks[i + 1] if i + 1 < n else None
            if not encontrado and tok not in self.vacias and tok not in SIGNOS:
                for v in variantes(tok):
                    r = self._buscar(v)
                    if r and r[0] == "concepto" and self._permitido(v, ant, sig1):
                        encontrado = (r[0], r[1], tok, 1, False)
                        break
            if not encontrado and tok not in self.vacias and tok not in SIGNOS \
                    and tok not in CORTES_PALABRA and not tok.isdigit():
                fix = self._corregir(tok)
                if fix is None and tok.endswith("s"):
                    fix = self._corregir(tok[:-1])
                if fix:
                    r = self._buscar(fix)
                    if r and self._permitido(fix, ant, sig1):
                        avisos.append(f"Corregí '{tok}' como '{fix}'.")
                        encontrado = (r[0], r[1], fix, 1, True)
            if encontrado:
                if encontrado[0] == "concepto":                 # la palabra tal como la escribió el usuario
                    encontrado = encontrado[:2] + (" ".join(raw[i:i + encontrado[3]]),) + encontrado[3:]
                eventos.append(encontrado)
                if encontrado[0] == "concepto":
                    contenido += 1; entendidas += 1
                i += encontrado[3]
            else:
                if tok in SIGNOS or tok in CORTES_PALABRA:
                    eventos.append(("corte", None, tok, 1, False))
                elif tok in CONECTORES_LISTA:
                    eventos.append(("conector", None, tok, 1, False))
                elif tok not in self.vacias and not tok.isdigit():
                    no_rec.append(tok); contenido += 1
                i += 1

        # ---- negaciones y modificadores (una sola pasada)
        detectados = []
        negar = fuerte = lista = debil_activa = False
        factor = 1.0
        for tipo, val, frase, _, corr in eventos:
            if tipo == "corte":
                negar = fuerte = lista = debil_activa = False; factor = 1.0
            elif tipo == "neg":
                if frase == "ni" and (debil_activa or (negar and not fuerte)):
                    negar = True; fuerte = False; lista = False   # "no sea ni muy fuerte ni muy suave": sigue siendo débil
                    continue
                negar = True; fuerte = frase in NEG_FUERTES; lista = False
                debil_activa = not fuerte
            elif tipo == "conector":
                if lista and fuerte:            # "sin cítricos y dulces": la negación sigue
                    negar = True
            elif tipo == "mod":
                factor *= val
            elif tipo == "concepto":
                if negar and not fuerte and factor > 1:     # "no muy dulce" = un poco dulce
                    detectados.append({"concepto": val, "palabra": frase, "peso": 0.4, "negado": False,
                                       "corregida": corr})
                else:
                    detectados.append({"concepto": val, "palabra": frase, "peso": round(factor, 2),
                                       "negado": negar, "corregida": corr})
                if negar and fuerte:
                    lista = True
                negar = False
                factor = 1.0

        # ---- contradicciones: el mismo concepto pedido y negado
        pos = {d["concepto"] for d in detectados if not d["negado"]}
        neg = {d["concepto"] for d in detectados if d["negado"]}
        for c in pos & neg:
            avisos.append(f"Pediste y negaste '{c}' a la vez; lo tomé como algo moderado.")
            detectados = [d for d in detectados if not (d["concepto"] == c and d["negado"])]
            for d in detectados:
                if d["concepto"] == c:
                    d["peso"] = round(min(d["peso"], 0.6), 2)
        cobertura = (entendidas / contenido) if contenido else 1.0
        return detectados, no_rec, avisos, cobertura

    # -------------------------------------------------------------- 2. combinar notas
    def interpretar(self, texto, top=15, umbral_prohibir=0.4):
        self._tmp = {}
        detectados, no_rec, avisos, cobertura_palabras = self.detectar(texto)
        pos = collections.Counter()
        veces = collections.defaultdict(list)
        neg = set()
        for d in detectados:
            c = d["concepto"]
            peso = d["peso"] * (0.6 if self.concepto(c)["tipo"] == "genero" else 1.0)
            if d["negado"]:
                neg.add(c)
            else:
                veces[c].append(peso)
        for c, ws in veces.items():                      # repetir el concepto refuerza, pero poco
            ws = sorted(ws, reverse=True)
            pos[c] = round(min(ws[0] + 0.3 * sum(ws[1:]), 2.0), 3)

        # notas que el usuario nombró directamente (ingredientes) nunca se prohíben ni se castigan
        nombradas = {}
        maxw = max(pos.values()) if pos else 1
        for c, w in pos.items():
            if self.concepto(c)["tipo"] == "ingrediente":
                for n, v in self.concepto(c)["notas"].items():
                    if v["origen"] == "semilla":
                        nombradas[n] = max(nombradas.get(n, 0), w / maxw)

        prohibidas = set()
        for c in neg:
            ingrediente = self.concepto(c)["tipo"] == "ingrediente"
            for n, v in self.concepto(c)["notas"].items():
                if ingrediente and v["origen"] not in ("semilla", "nombre"):
                    continue
                if v["puntaje"] >= umbral_prohibir:
                    prohibidas.add(n)
        prohibidas -= set(nombradas)                     # "rosa blanca, sin rosa": la rosa blanca se queda

        total = sum(pos.values())
        puntajes = collections.defaultdict(float)
        cubre = collections.defaultdict(float)
        aportes = collections.defaultdict(list)
        for c, w in pos.items():
            for n, v in self.concepto(c)["notas"].items():
                if n in prohibidas:
                    continue
                puntajes[n] += w * v["puntaje"]
                cubre[n] += w
                aportes[n].append(c)
        ranking = []
        for n, s in puntajes.items():
            final = (s / total) * (cubre[n] / total)
            if n in nombradas:
                final = max(final, nombradas[n])
            ranking.append({"nota": n, "es": self.info_notas[n].get("es", n),
                            "puntaje": round(final, 4), "nivel": self.info_notas[n]["nivel"],
                            "conceptos": sorted(aportes[n]), "cobertura": round(cubre[n] / total, 2)})
        ranking.sort(key=lambda r: (-r["puntaje"], -self.info_notas[r["nota"]]["frecuencia"]))

        por_nivel = {L: [r for r in ranking if r["nivel"] == L][:5] for L in ("salida", "corazon", "fondo")}

        perfil = collections.Counter()
        for c, w in pos.items():
            for a, wa in self.concepto(c).get("acordes", {}).items():
                perfil[a] += w * wa
        mx = max(perfil.values()) if perfil else 1
        perfil_completo = {a: round(v / mx, 3) for a, v in perfil.most_common()}

        # contradicciones entre conceptos opuestos (p. ej. dulce y amargo pedidos a la vez)
        palabra = {d["concepto"]: d["palabra"] for d in detectados if not d["negado"]}
        contradicciones = []
        for x, y in OPUESTOS:
            if x in pos and y in pos:
                contradicciones.append([palabra.get(x, x), palabra.get(y, y)])
                avisos.append(f"Pediste '{palabra.get(x, x)}' y '{palabra.get(y, y)}' a la vez, y se contradicen.")

        if neg and not pos:
            avisos.append("Solo dijiste lo que no quieres; dime también qué buscas.")
        if not detectados and not no_rec:
            avisos.append("Escribe qué quieres que huela (un lugar, un momento, una sensación, un ingrediente).")
        if not detectados and no_rec:
            avisos.append("No entendí ninguna palabra. Prueba con: playa, bosque, dulce, noche, fresco, vainilla…")

        datos = {}
        for c in set(pos) | neg:
            cd = self.concepto(c)
            datos[c] = {"tipo": cd["tipo"], "genero": cd.get("genero"), "acordes": cd.get("acordes", {}),
                        "notas": {n: v["puntaje"] for n, v in cd["notas"].items()}}
        return {"texto": texto, "entendido": detectados, "conceptos": detectados,
                "pesos": dict(pos), "negados": sorted(neg), "datos": datos,
                "no_reconocidas": no_rec, "cobertura": round(cobertura_palabras, 2), "avisos": avisos,
                "notas": ranking[:top], "todas_notas": {r["nota"]: r["puntaje"] for r in ranking},
                "por_nivel": por_nivel, "prohibidas": sorted(prohibidas),
                "acordes": dict(list(perfil_completo.items())[:8]), "perfil_acordes": perfil_completo,
                "nombradas": sorted(nombradas), "contradicciones": contradicciones,
                "cubren_todo": [r["nota"] for r in ranking if r["cobertura"] == 1.0][:10]}


def mostrar(r):
    print(f"\nTexto: {r['texto']}")
    partes = []
    for d in r["entendido"]:
        txt = ("NO " if d["negado"] else "") + d["concepto"]
        if d["peso"] != 1:
            txt += f" (x{d['peso']})"
        partes.append(f"{txt} ← '{d['palabra']}'")
    print("Entendí:", ", ".join(partes) or "nada")
    if r["no_reconocidas"]:
        print("No entendí:", ", ".join(r["no_reconocidas"]))
    for a in r["avisos"]:
        print("Aviso:", a)
    if r["prohibidas"]:
        print(f"Prohibidas: {len(r['prohibidas'])} notas, por ejemplo {', '.join(r['prohibidas'][:6])}")
    print("Notas:")
    for x in r["notas"][:10]:
        print(f"  {x['puntaje']:.3f}  {x['es']:<26} ({x['nota']})  {x['nivel']:<8} {'+'.join(x['conceptos'])}")
    print("Pirámide sugerida:", {L: [x['nota'] for x in v[:3]] for L, v in r["por_nivel"].items()})
    print("Acordes:", r["acordes"])


if __name__ == "__main__":
    nariz = Interprete()
    textos = sys.argv[1:] or ["dulce"]
    for t in textos:
        mostrar(nariz.interpretar(t))
