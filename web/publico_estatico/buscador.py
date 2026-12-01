"""buscador.py - Busca una fragancia por nombre o marca y encuentra las mas parecidas.

Sin IA y sin API: usa la misma base interna de perfumes del recomendador (solo biblioteca estandar).

Parecido entre dos perfumes:
    similitud = 0.6 * coseno(acordes) + 0.4 * jaccard(notas)
    coseno  : que tanto se parecen sus acordes (vectores de intensidad 0 a 100)
    jaccard : notas en comun / notas totales
"""
import math, re, unicodedata
from collections import Counter

PESO_ACORDES = 0.6
PESO_NOTAS = 0.4


def normalizar(texto):
    """Minusculas, sin acentos ni signos: 'Chanel Nº5' -> 'chanel n 5'."""
    t = unicodedata.normalize("NFD", str(texto).lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


class Buscador:
    def __init__(self, perfumes):
        self.perfumes = list(perfumes)
        self.por_id = {p.id: p for p in self.perfumes}
        self._texto = [(normalizar((p.marca or "") + " " + (p.nombre or "")), normalizar(p.nombre or ""))
                       for p in self.perfumes]
        self._norma = {p.id: (math.sqrt(sum(v * v for v in p.acordes.values())) or 1.0) for p in self.perfumes}

    def buscar(self, consulta, n=8):
        """Perfumes cuyo nombre o marca contienen todas las palabras escritas; primero los que mejor coinciden."""
        palabras = normalizar(consulta).split()
        if not palabras:
            return []
        frase = " ".join(palabras)
        res = []
        for p, (completo, nombre) in zip(self.perfumes, self._texto):
            if not all(w in completo for w in palabras):
                continue
            if nombre == frase:
                s = 4
            elif nombre.startswith(frase):
                s = 3
            elif frase in nombre:
                s = 2
            else:
                s = 1
            res.append((s, p.votos, p))
        res.sort(key=lambda x: (-x[0], -x[1]))
        return [x[2] for x in res[:n]]

    def similitud(self, a, b):
        """(similitud, coseno de acordes, jaccard de notas) entre dos perfumes."""
        dot = 0
        ab = b.acordes
        for ac, v in a.acordes.items():
            w = ab.get(ac)
            if w:
                dot += v * w
        cos = dot / (self._norma[a.id] * self._norma[b.id]) if dot else 0.0
        comun = len(a.notas & b.notas)
        total = len(a.notas) + len(b.notas) - comun
        jac = comun / total if total else 0.0
        return PESO_ACORDES * cos + PESO_NOTAS * jac, cos, jac

    def similares(self, p, n=8, max_por_marca=2):
        """Los n perfumes mas parecidos a p (como mucho max_por_marca de la misma marca). Devuelve [(similitud, perfume)]."""
        pun = []
        for q in self.perfumes:
            if q.id == p.id:
                continue
            pun.append((self.similitud(p, q)[0], q.votos, q))
        pun.sort(key=lambda x: (-x[0], -x[1]))
        out, marcas = [], Counter()
        for s, _, q in pun:
            if marcas[q.marca] >= max_por_marca:
                continue
            out.append((s, q))
            marcas[q.marca] += 1
            if len(out) >= n:
                break
        return out
