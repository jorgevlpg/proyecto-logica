"""
recomendador.py — Recomienda perfumes reales a partir de lo que describe el usuario.

Sin IA y sin API: usa el diccionario (nariz_diccionario.py) y la base interna perfumes.db.

    from recomendador import Recomendador
    rec = Recomendador()
    r = rec.recomendar("playa, sexy, piña y atardecer")
    print(rec.formatear(r))

Cómo funciona (el "embudo"):
  1. El diccionario convierte el texto en conceptos (playa, sexy…), con notas, acordes, prohibiciones y pesos.
  2. Se descartan los perfumes con una nota prohibida, con muy pocos votos o muy marcados en un acorde negado.
  3. Para cada perfume y cada concepto pedido se calcula un ajuste entre 0 y 1:
        ajuste = 0.5 · ajuste de notas + 0.5 · ajuste de acordes
        notas   = Σ puntaje del concepto en las notas del perfume / suma de las 3 mejores notas del concepto
        acordes = Σ peso del acorde en el concepto · intensidad del acorde en el perfume / suma de los 3 pesos mayores
     Para "para hombre" o "para mujer" se usa la columna de género.
  4. El puntaje final premia a los perfumes que cumplen TODO lo pedido (entre más dice el usuario, más
     específico es el resultado):
        puntaje = (promedio ponderado de los ajustes) · cobertura · calidad
        cobertura = fracción (ponderada) de conceptos con ajuste ≥ TAU
  5. Se muestra el mejor con su explicación y unas alternativas.
Solo usa la biblioteca estándar de Python.
"""
import collections, math, os, sqlite3

from nariz_diccionario import Interprete

TAU = 0.35            # ajuste mínimo para decir que un perfume "cumple" un concepto
MIN_VOTOS = 300       # no se recomiendan perfumes con menos votos (se puede bajar)
GENERO_ES = {"female": "mujer", "male": "hombre", "unisex": "unisex"}
# para quién es el perfume -> géneros de Fragrantica que se aceptan (hombre y mujer también aceptan unisex)
PARA_QUIEN = {"hombre": {"male", "unisex"}, "mujer": {"female", "unisex"}, "unisex": {"unisex"}}
NIVEL_ES = {"salida": "Salida", "corazon": "Corazón", "fondo": "Fondo", "plana": "Notas"}


class Perfume:
    __slots__ = ("id", "nombre", "marca", "anio", "genero", "rating", "votos", "url", "niveles", "notas", "acordes")


class Recomendador:
    def __init__(self, db="perfumes.db", diccionario="diccionario.json", min_votos=MIN_VOTOS):
        base = os.path.dirname(os.path.abspath(__file__))
        db = db if os.path.isabs(db) else os.path.join(base, db)
        diccionario = diccionario if os.path.isabs(diccionario) else os.path.join(base, diccionario)
        self.nariz = Interprete(diccionario)
        self.es = {n: i.get("es", n) for n, i in self.nariz.info_notas.items()}
        self.min_votos = min_votos
        # parámetros del puntaje (se pueden ajustar)
        self.w_notas = 0.5        # peso de las notas frente a los acordes en el ajuste
        self.peso_cal = 0.15      # peso de la calificación en el factor de calidad
        self.peso_pop = 0.35      # peso de la popularidad (votos) en el factor de calidad
        self.cob_exp = 1.0        # qué tanto se premia cumplir TODOS los conceptos (exponente de la cobertura)
        self.perfumes = self._cargar(db, min_votos)

    # ------------------------------------------------------------------ base de datos
    def _cargar(self, db, min_votos):
        con = sqlite3.connect(db)
        out = []
        cache = {}                                           # para repetir cada nombre de nota una sola vez en memoria
        for fila in con.execute("SELECT id,nombre,marca,anio,genero,rating,votos,url,salida,corazon,fondo,planas,acordes "
                                "FROM perfumes WHERE votos >= ?", (min_votos,)):
            p = Perfume()
            (p.id, p.nombre, p.marca, p.anio, p.genero, p.rating, p.votos, p.url, sal, cor, fon, pla, aco) = fila
            niv = {}
            for nombre, celda in (("salida", sal), ("corazon", cor), ("fondo", fon), ("plana", pla)):
                for n in celda.split("|") if celda else []:
                    n = cache.setdefault(n, n)
                    niv.setdefault(n, nombre)
            p.niveles = niv
            p.notas = frozenset(niv)
            p.acordes = {}
            for par in aco.split("|") if aco else []:
                a, v = par.rsplit(":", 1)
                p.acordes[cache.setdefault(a, a)] = int(v)
            out.append(p)
        con.close()
        return out

    # ------------------------------------------------------------------ ajuste de un perfume a un concepto
    @staticmethod
    def _preparar(c):
        """Datos precalculados de un concepto: normas para notas y acordes."""
        notas = sorted(c["notas"].values(), reverse=True)[:3]
        c["norma_notas"] = max(sum(notas), 1e-9)
        pesos = sorted(c["acordes"].values(), reverse=True)[:3]
        c["norma_acordes"] = sum(pesos) if pesos else 0.0
        return c

    @staticmethod
    def ajuste_notas(p, c):
        return min(1.0, sum(c["notas"].get(n, 0.0) for n in p.notas) / c["norma_notas"])

    @staticmethod
    def ajuste_acordes(p, c):
        if not c["norma_acordes"]:
            return None
        s = sum(w * p.acordes.get(a, 0) / 100.0 for a, w in c["acordes"].items())
        return min(1.0, s / c["norma_acordes"])

    def ajuste(self, p, c):
        if c["tipo"] == "genero":
            g, quiere = p.genero, c["genero"]
            if g == quiere:
                return 1.0
            return 0.6 if g == "unisex" else (0.4 if quiere == "unisex" else 0.0)
        a_n = self.ajuste_notas(p, c)
        a_a = self.ajuste_acordes(p, c)
        return a_n if a_a is None else self.w_notas * a_n + (1 - self.w_notas) * a_a

    # ------------------------------------------------------------------ recomendar
    def recomendar(self, texto, n=5, min_votos=None, para=None):
        r = self.nariz.interpretar(texto)
        res = {"texto": texto, "interpretacion": r, "recomendaciones": [], "embudo": [], "mensaje": None}
        positivos = {c: w for c, w in r["pesos"].items()}
        if r.get("contradicciones"):
            pares = " · ".join(f"«{a}» y «{b}»" for a, b in r["contradicciones"])
            res["mensaje"] = ("Hubo una contradicción en tu texto: pediste " + pares + " a la vez, y no puedo decirte a qué huele eso. "
                              "Elige una de las dos, o cuéntame en qué momento quieres cada una.")
            return res
        if not positivos:
            res["mensaje"] = ("No tengo suficiente información para recomendar. "
                              + (r["avisos"][0] if r["avisos"] else "Cuéntame qué quieres que huela: un lugar, un momento, "
                                                                   "una sensación o un ingrediente."))
            return res
        if r["cobertura"] < 0.34 and len(positivos) < 2:
            res["mensaje"] = ("Entendí muy poco de lo que escribiste. Prueba con palabras como playa, bosque, dulce, "
                              "noche, fresco, vainilla… o describe un recuerdo con más detalle.")
        limite_votos = self.min_votos if min_votos is None else min_votos
        candidatos, conceptos, orden = self._evaluar(r, limite_votos, para, por="afinidad")
        suma_pesos = sum(positivos.values())
        res["elegibles"] = len(candidatos)
        if not candidatos:
            res["mensaje"] = res["mensaje"] or "No encontré perfumes que cumplan lo que pides. Prueba con menos restricciones."
            return res

        # embudo: cuántos perfumes cumplen cada concepto, uno tras otro
        vivos = [x for x in candidatos]
        for c in orden:
            vivos = [x for x in vivos if x[2][c] >= TAU]
            res["embudo"].append((c, len(vivos)))
        # diversidad: como máximo un perfume por marca entre las alternativas
        elegidos, marcas = [], collections.Counter()
        for x in candidatos:
            if len(elegidos) >= n:
                break
            if marcas[x[1].marca] >= (1 if elegidos else 5):
                continue
            elegidos.append(x); marcas[x[1].marca] += 1
        for puntaje, p, ajustes, cobertura in elegidos:
            res["recomendaciones"].append({"perfume": p, "puntaje": puntaje, "ajustes": ajustes,
                                           "cobertura": cobertura,
                                           "afinidad": sum(positivos[c] * ajustes[c] for c in ajustes) / suma_pesos})
        res["conceptos"] = conceptos
        res["pesos"] = positivos
        return res


    def _evaluar(self, r, limite_votos, para=None, por="puntaje"):
        """Puntúa todos los perfumes elegibles. Devuelve (candidatos ordenados, datos de conceptos, orden de conceptos)."""
        positivos = dict(r["pesos"])
        conceptos = {c: self._preparar(dict(r["datos"][c])) for c in positivos}
        negados = {c: self._preparar(dict(r["datos"][c])) for c in r["negados"] if c in r["datos"]}
        prohibidas = set(r["prohibidas"])
        orden = sorted(positivos, key=lambda c: -positivos[c])
        suma_pesos = sum(positivos.values())
        candidatos, afin = [], {}                         # (puntaje, perfume, ajustes, cobertura); afinidad por id
        permitidos = PARA_QUIEN.get(para)                 # filtro de "para quién busca"
        for p in self.perfumes:
            if p.votos < limite_votos:
                continue
            if permitidos is not None and p.genero not in permitidos:
                continue
            if prohibidas and not prohibidas.isdisjoint(p.notas):
                continue
            penal = 1.0
            if negados:
                peor = max(self._ajuste_negado(p, c) for c in negados.values())
                if peor >= 0.75:                          # el perfume es muy de lo que el usuario NO quiere
                    continue
                penal = max(0.05, 1.0 - 1.5 * peor)       # y si lo es un poco, baja en el ranking
            ajustes = {c: self.ajuste(p, cd) for c, cd in conceptos.items()}
            media = sum(positivos[c] * ajustes[c] for c in ajustes) / suma_pesos
            cobertura = sum(positivos[c] for c in ajustes if ajustes[c] >= TAU) / suma_pesos
            if media <= 0:
                continue
            afin[p.id] = media * penal; candidatos.append((media * (cobertura ** self.cob_exp) * self._calidad(p) * penal, p, ajustes, cobertura))
        candidatos.sort(key=(lambda x: (-x[3], -afin[x[1].id], -x[0])) if por == "afinidad" else (lambda x: (-x[0], -x[1].votos)))
        return candidatos, conceptos, orden

    def ranking(self, texto, min_votos=None):
        """Lista completa de perfumes ordenados para un texto (para evaluar)."""
        r = self.nariz.interpretar(texto)
        if not r["pesos"]:
            return []
        limite = self.min_votos if min_votos is None else min_votos
        return self._evaluar(r, limite)[0]

    def _ajuste_negado(self, p, c):
        """Qué tanto el perfume es de lo que el usuario NO quiere (el mayor entre notas y acordes)."""
        if c["tipo"] == "genero":
            return 0.0
        a = self.ajuste_acordes(p, c)
        return max(self.ajuste_notas(p, c), a if a is not None else 0.0)

    def _calidad(self, p):
        """Factor que premia perfumes bien valorados y con muchos votos (sin dominar el resultado)."""
        bayes = (p.votos * p.rating + 50 * 3.9) / (p.votos + 50)
        q = max(0.0, min(1.0, (bayes - 3.0) / 2.0))
        pop = min(1.0, math.log10(max(p.votos, 1)) / 4.5)
        return (1 - self.peso_cal - self.peso_pop) + self.peso_cal * q + self.peso_pop * pop

    # ------------------------------------------------------------------ explicación
    def _etiquetas(self, r):
        """Cómo llamar a cada concepto: la palabra que escribió el usuario."""
        et = {}
        for d in r["entendido"]:
            if d["negado"]:
                continue
            c = d["concepto"]
            if c not in et or (d["palabra"].lower().replace("á","a").replace("é","e").replace("í","i").replace("ó","o")
                               .replace("ú","u").replace("ñ","n") == c):
                et[c] = d["palabra"]
        return et

    def explicar(self, res, i=0):
        """Explicación en texto de la recomendación i: qué notas y acordes de ese perfume responden a qué pedido."""
        r = res["interpretacion"]
        rec = res["recomendaciones"][i]
        p = rec["perfume"]
        et = self._etiquetas(r)
        conceptos = res["conceptos"]
        lineas = []
        cubiertos, faltan = [], []
        for c in sorted(rec["ajustes"], key=lambda c: -res["pesos"][c]):
            etiqueta = et.get(c, c)
            ajuste = rec["ajustes"][c]
            cd = conceptos[c]
            if cd["tipo"] == "genero":
                lineas.append(f"• {etiqueta}: es un perfume para {GENERO_ES.get(p.genero, p.genero)}.")
                (cubiertos if ajuste >= TAU else faltan).append(etiqueta)
                continue
            notas = sorted(((cd["notas"].get(n, 0.0), n) for n in p.notas), reverse=True)
            notas = [(v, n) for v, n in notas if v >= 0.2][:3]
            acordes = sorted(((cd["acordes"].get(a, 0.0) * v / 100.0, a, v) for a, v in p.acordes.items()
                              if cd["acordes"].get(a, 0.0) > 0), reverse=True)[:3]
            acordes = [(a, v) for s, a, v in acordes if s >= 0.15]
            partes = []
            if notas:
                partes.append("notas " + ", ".join(self.es.get(n, n) for _, n in notas))
            if acordes:
                partes.append("acordes " + ", ".join(f"{a} ({v})" for a, v in acordes))
            if ajuste >= TAU and partes:
                lineas.append(f"• {etiqueta}: " + "; ".join(partes) + f"  [{round(100*ajuste)} %]")
                cubiertos.append(etiqueta)
            else:
                lineas.append(f"• {etiqueta}: no aparece de forma clara en este perfume"
                              + (f" (lo más cercano: {'; '.join(partes)})" if partes else "") + f"  [{round(100*ajuste)} %]")
                faltan.append(etiqueta)
        return lineas, cubiertos, faltan

    def formatear(self, res, alternativas=4):
        r = res["interpretacion"]
        out = []
        # ---- recapitulación
        out.append("LO QUE ME PEDISTE")
        pos, neg = [], []
        for d in r["entendido"]:
            txt = d["palabra"]
            if d["negado"]:
                neg.append(txt)
            else:
                matiz = " (mucho)" if d["peso"] > 1.2 else " (un poco)" if d["peso"] < 0.8 else ""
                pos.append(txt + matiz)
        if pos:
            out.append("  Quieres: " + ", ".join(pos))
        if neg:
            out.append("  No quieres: " + ", ".join(neg))
        if r["no_reconocidas"]:
            out.append("  No entendí: " + ", ".join(r["no_reconocidas"]))
        for a in r["avisos"]:
            out.append("  Aviso: " + a)
        if not res["recomendaciones"]:
            out.append("")
            out.append(res["mensaje"] or "No encontré recomendaciones.")
            return "\n".join(out)
        if res["mensaje"]:
            out.append("  " + res["mensaje"])
        # ---- embudo
        if len(res["embudo"]) > 1:
            et = self._etiquetas(r)
            pasos = " → ".join(f"{('+ ' if k else '')}{et.get(c, c)}: {n:,}".replace(",", " ")
                               for k, (c, n) in enumerate(res["embudo"]))
            out.append("")
            out.append("EMBUDO (perfumes que cumplen cada paso): " + pasos)
        # ---- recomendación principal
        top = res["recomendaciones"][0]
        p = top["perfume"]
        out.append("")
        out.append(f"TE RECOMIENDO: {p.nombre}, de {p.marca}")
        meta = [GENERO_ES.get(p.genero, p.genero)]
        if p.anio:
            meta.insert(0, str(p.anio))
        meta.append(f"calificación {p.rating:.2f} con {p.votos:,} votos".replace(",", " "))
        out.append("  " + " · ".join(meta))
        out.append(f"  Afinidad con lo que pediste: {round(100*top['afinidad'])} %  "
                   f"(cumple {sum(1 for v in top['ajustes'].values() if v >= TAU)} de {len(top['ajustes'])} conceptos)")
        out.append("")
        out.append("NOTAS")
        et_notas = self._notas_con_concepto(res, p)
        for nivel in ("salida", "corazon", "fondo", "plana"):
            ns = [n for n, niv in p.niveles.items() if niv == nivel]
            if ns:
                ns.sort(key=lambda n: (n not in et_notas, ))           # primero las que responden al pedido
                extra = f" … (+{len(ns) - 10} más)" if len(ns) > 10 else ""
                out.append(f"  {NIVEL_ES[nivel]}: " + ", ".join(self._nota_txt(n, et_notas) for n in ns[:10]) + extra)
        out.append("")
        out.append("ACORDES (intensidad 0 a 100)")
        acs = sorted(p.acordes.items(), key=lambda x: -x[1])[:8]
        et_ac = self._acordes_con_concepto(res)
        out.append("  " + ", ".join(f"{a} {v}" + (f" ← {et_ac[a]}" if a in et_ac else "") for a, v in acs))
        lineas, cubiertos, faltan = self.explicar(res, 0)
        out.append("")
        out.append("POR QUÉ ENCAJA CON LO QUE PEDISTE")
        out += ["  " + l for l in lineas]
        if faltan:
            out.append("")
            out.append("LO QUE NO CUBRE BIEN: " + ", ".join(faltan))
        # ---- alternativas
        if len(res["recomendaciones"]) > 1:
            out.append("")
            out.append("OTRAS OPCIONES")
            et = self._etiquetas(r)
            for k, alt in enumerate(res["recomendaciones"][1:1 + alternativas], start=1):
                q = alt["perfume"]
                cumple = [et.get(c, c) for c, v in sorted(alt["ajustes"].items(), key=lambda x: -x[1]) if v >= TAU]
                out.append(f"  {k}. {q.nombre}, de {q.marca}" + (f" ({q.anio})" if q.anio else "")
                           + f" · afinidad {round(100*alt['afinidad'])} %"
                           + (f" · cumple: {', '.join(cumple)}" if cumple else ""))
        return "\n".join(out)

    # ------------------------------------------------------------------ ayudas de formato
    def _notas_con_concepto(self, res, p):
        et = self._etiquetas(res["interpretacion"])
        marca = collections.defaultdict(list)
        for c, cd in res["conceptos"].items():
            for n in p.notas:
                if cd["notas"].get(n, 0.0) >= 0.25 and et.get(c, c) not in marca[n]:
                    marca[n].append(et.get(c, c))
        return marca

    def _acordes_con_concepto(self, res):
        et = self._etiquetas(res["interpretacion"])
        marca = collections.defaultdict(list)
        for c, cd in res["conceptos"].items():
            for a, w in cd["acordes"].items():
                if w >= 0.3 and et.get(c, c) not in marca[a]:
                    marca[a].append(et.get(c, c))
        return {a: ", ".join(v) for a, v in marca.items()}

    def _nota_txt(self, n, marca):
        es = self.es.get(n, n)
        return es + (f" ({', '.join(marca[n])})" if marca.get(n) else "")
