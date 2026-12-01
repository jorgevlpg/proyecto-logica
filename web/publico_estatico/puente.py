"""puente.py - Une el Recomendador con la pagina cuando corre dentro del navegador (Pyodide).
El serializador (a_json) es el mismo de web/servidor.py."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from recomendador import Recomendador, TAU, GENERO_ES

with open("acordes_estilo.json", encoding="utf-8") as fh:
    ESTILO = json.load(fh)
ESTILO_DEFECTO = {"es": None, "color": "#C9B8A3", "texto": "#3B2A20"}
REC = Recomendador(db="perfumes_web.db", diccionario="diccionario.json")
with open("info.json", encoding="utf-8") as fh:
    INFO = json.load(fh)


def _entendido(r, etiquetas):
    out = []
    for d in r["entendido"]:
        out.append({"palabra": d["palabra"], "concepto": d["concepto"],
                    "etiqueta": etiquetas.get(d["concepto"], d["palabra"]),
                    "peso": d["peso"], "negado": d["negado"], "corregida": d["corregida"]})
    return out


def _r(x, k=3):
    return round(x, k)


def a_json(res):
    r = res["interpretacion"]
    et = REC._etiquetas(r)
    sal = {"texto": res["texto"], "entendido": _entendido(r, et),
           "no_reconocidas": r["no_reconocidas"], "avisos": r["avisos"], "mensaje": res["mensaje"],
           "elegibles": res.get("elegibles", 0),
           "embudo": [{"etiqueta": et.get(c, c), "cuenta": n} for c, n in res["embudo"]],
           "recomendaciones": []}
    if not res["recomendaciones"]:
        return sal
    conceptos = res["conceptos"]
    pesos = res["pesos"]
    for rec in res["recomendaciones"]:
        p = rec["perfume"]
        # acordes (ordenados, máx. 10)
        acordes = []
        for a, v in sorted(p.acordes.items(), key=lambda kv: -kv[1])[:10]:
            st = ESTILO.get(a, ESTILO_DEFECTO)
            resp = [et.get(c, c) for c, cd in conceptos.items() if cd["acordes"].get(a, 0) >= 0.3]
            acordes.append({"acorde": a, "es": st.get("es") or a, "valor": v, "color": st["color"],
                            "texto": st["texto"], "responde_a": resp})
        # pirámide
        pir = {"salida": [], "corazon": [], "fondo": [], "plana": []}
        for n, nivel in p.niveles.items():
            resp = [et.get(c, c) for c, cd in conceptos.items() if cd["notas"].get(n, 0) >= 0.25]
            pir.setdefault(nivel, []).append({"nota": n, "es": REC.es.get(n, n), "responde_a": resp})
        # explicación estructurada (misma lógica que Recomendador.explicar)
        expl, cumple = [], 0
        for c in sorted(rec["ajustes"], key=lambda c: -pesos[c]):
            ajuste = rec["ajustes"][c]
            cd = conceptos[c]
            ok = ajuste >= TAU
            cumple += ok
            if cd["tipo"] == "genero":
                expl.append({"etiqueta": et.get(c, c), "ajuste": _r(ajuste), "cumple": ok, "notas": [], "acordes": [],
                             "genero": GENERO_ES.get(p.genero, p.genero)})
                continue
            notas = sorted(((cd["notas"].get(n, 0.0), n) for n in p.notas), reverse=True)
            notas = [REC.es.get(n, n) for v, n in notas if v >= 0.2][:3]
            ac = sorted(((cd["acordes"].get(a, 0.0) * v / 100.0, a, v) for a, v in p.acordes.items()
                         if cd["acordes"].get(a, 0.0) > 0), reverse=True)[:3]
            ac = [{"es": ESTILO.get(a, ESTILO_DEFECTO).get("es") or a, "valor": v} for s, a, v in ac if s >= 0.15]
            expl.append({"etiqueta": et.get(c, c), "ajuste": _r(ajuste), "cumple": ok, "notas": notas, "acordes": ac})
        sal["recomendaciones"].append({
            "id": p.id, "nombre": p.nombre, "marca": p.marca, "anio": p.anio,
            "genero": GENERO_ES.get(p.genero, p.genero), "rating": _r(p.rating, 2), "votos": p.votos, "url": p.url,
            "puntaje": _r(rec["puntaje"]), "afinidad": _r(rec["afinidad"]), "cobertura": _r(rec["cobertura"]),
            "cumple": cumple, "pedidos": len(rec["ajustes"]),
            "acordes": acordes, "piramide": pir, "explicacion": expl})
    return sal


def recomendar_json(texto, para=""):
    para = para if para in ("hombre", "mujer", "unisex") else None
    res = REC.recomendar(str(texto)[:1000], n=5, para=para)
    return json.dumps(a_json(res), ensure_ascii=False)


def interpretar_json(texto):
    r = REC.nariz.interpretar(str(texto)[:1000])
    et = REC._etiquetas(r)
    return json.dumps({"entendido": _entendido(r, et), "no_reconocidas": r["no_reconocidas"],
                       "avisos": r["avisos"]}, ensure_ascii=False)


def info_json():
    return json.dumps(INFO)


# ---------------------------------------------------------------- buscador de una fragancia
_BUSCADOR = None


def _buscador():
    global _BUSCADOR
    if _BUSCADOR is None:
        from buscador import Buscador
        _BUSCADOR = Buscador(REC.perfumes)
    return _BUSCADOR


def _resumen(p):
    return {"id": p.id, "nombre": p.nombre, "marca": p.marca, "anio": p.anio,
            "genero": GENERO_ES.get(p.genero, p.genero), "rating": _r(p.rating, 2), "votos": p.votos}


def _acordes(p, k=10):
    out = []
    for a, v in sorted(p.acordes.items(), key=lambda kv: -kv[1])[:k]:
        st = ESTILO.get(a, ESTILO_DEFECTO)
        out.append({"acorde": a, "es": st.get("es") or a, "valor": v, "color": st["color"],
                    "texto": st["texto"], "responde_a": []})
    return out


def buscar_json(texto):
    return json.dumps([_resumen(p) for p in _buscador().buscar(str(texto)[:80])], ensure_ascii=False)


def ficha_json(pid):
    b = _buscador()
    p = b.por_id.get(int(pid))
    if p is None:
        return json.dumps(None)
    pir = {"salida": [], "corazon": [], "fondo": [], "plana": []}
    for n, nivel in p.niveles.items():
        pir.setdefault(nivel, []).append({"nota": n, "es": REC.es.get(n, n), "responde_a": []})
    similares = []
    for sim, q in b.similares(p):
        d = _resumen(q)
        d["similitud"] = _r(sim)
        d["acordes"] = _acordes(q, 3)
        similares.append(d)
    d = _resumen(p)
    d["url"] = p.url
    d["acordes"] = _acordes(p)
    d["piramide"] = pir
    d["similares"] = similares
    return json.dumps(d, ensure_ascii=False)
