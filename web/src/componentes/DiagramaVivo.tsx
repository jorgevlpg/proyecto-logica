import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { formato, lujo } from "../lib/movimiento";
import { useVivo } from "../lib/vivo";
import "../estilos/diagrama.css";

type Estado = "espera" | "activo" | "hecho";

const NODOS: { clave: string; titulo: string; regla: string }[] = [
  { clave: "texto", titulo: "Tu texto", regla: "hasta 600 caracteres" },
  { clave: "lexico", titulo: "Lectura del texto", regla: "normaliza, corrige ortografía y detecta negaciones" },
  { clave: "dic", titulo: "Diccionario", regla: "cada concepto se traduce a notas y acordes con pesos" },
  { clave: "filtros", titulo: "Filtros duros", regla: "sin notas prohibidas · género · más de 300 votos" },
  { clave: "embudo", titulo: "Embudo", regla: "cuántos perfumes cumplen cada concepto (ajuste ≥ 0,35)" },
  { clave: "afinidad", titulo: "Afinidad y orden", regla: "ajuste = ½ notas + ½ acordes; se ordena por afinidad" },
  { clave: "resultado", titulo: "Recomendación", regla: "el de mayor afinidad y sus alternativas" },
];

const pct = (x: number) => Math.round(x * 100) + " %";

/** Botón casi invisible (esquina superior derecha) que abre un diagrama de flujo que reacciona a lo que escribes y buscas. */
export default function DiagramaVivo() {
  const v = useVivo();
  const [abierto, setAbierto] = useState(false);
  const [avance, setAvance] = useState(2);

  // durante la búsqueda los pasos avanzan uno a uno hasta que llega el resultado
  useEffect(() => {
    if (v.fase !== "cargando") return;
    setAvance(2);
    const t = setInterval(() => setAvance((a) => Math.min(a + 1, 5)), 380);
    return () => clearInterval(t);
  }, [v.fase]);

  useEffect(() => {
    if (!abierto) return;
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [abierto]);

  const texto = v.texto.trim();
  const r = v.resultado;
  // el resultado solo cuenta si corresponde al texto actual
  const rv = r !== null && (v.fase === "cargando" || (v.fase === "resultado" && texto === r.texto.trim())) ? r : null;
  const top = rv ? rv.recomendaciones[0] : undefined;
  const pedidos = new Set(v.entendido.filter((e) => !e.negado).map((e) => e.concepto)).size;
  const evitados = new Set(v.entendido.filter((e) => e.negado).map((e) => e.concepto)).size;

  const paso = v.fase === "error" ? -1
    : v.fase === "cargando" ? avance
    : v.fase === "resultado" && rv ? NODOS.length
    : texto ? (v.entendido.length > 0 ? 2 : 1)
    : 0;
  const estadoDe = (i: number): Estado => (i < paso ? "hecho" : i === paso ? "activo" : "espera");

  const detalle = (i: number): ReactNode => {
    switch (i) {
      case 0:
        return texto ? "«" + (texto.length > 70 ? texto.slice(0, 69) + "…" : texto) + "»" : "Esperando tu recuerdo…";
      case 1:
        if (v.entendido.length + v.no.length === 0) return "Sin palabras reconocidas todavía.";
        return (
          <span className="dv-chips">
            {v.entendido.map((e, k) => (
              <span key={e.concepto + e.palabra + k} className={"dv-chip" + (e.negado ? " neg" : "")}>{e.negado ? "no " : ""}{e.palabra}</span>
            ))}
            {v.no.map((p) => <span key={"no" + p} className="dv-chip no">{p}</span>)}
          </span>
        );
      case 2:
        return v.entendido.length > 0 ? pedidos + " conceptos pedidos" + (evitados > 0 ? " · " + evitados + " evitados" : "") : "Aún sin conceptos.";
      case 3:
        return rv ? formato(rv.elegibles) + " perfumes elegibles" + (v.para ? " · para " + v.para : "") : "calculando…";
      case 4:
        if (!rv) return "calculando…";
        if (rv.embudo.length === 0) return "Sin pasos de embudo.";
        return (
          <ul className="dv-lista">
            {rv.embudo.map((f, k) => <li key={k}><span>{f.etiqueta}</span><b className="num">{formato(f.cuenta)}</b></li>)}
          </ul>
        );
      case 5:
        return top ? (
          <>
            <b>{top.marca} · {top.nombre}</b>
            <br />afinidad {pct(top.afinidad)} · cumple {top.cumple} de {top.pedidos}
          </>
        ) : "calculando…";
      default:
        return rv && top
          ? (rv.recomendaciones.length > 1 ? "alternativas: " + rv.recomendaciones.slice(1).map((p) => pct(p.afinidad)).join(", ") : "sin alternativas")
          : "calculando…";
    }
  };

  return (
    <>
      <button className={"dv-boton" + (v.fase === "cargando" ? " vivo" : "")} aria-label="Diagrama de flujo en vivo"
        aria-expanded={abierto} aria-controls="dv-panel" onClick={() => setAbierto((a) => !a)}>
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden>
          <circle cx="2.5" cy="2.5" r="1.5" /><circle cx="9.5" cy="6" r="1.5" /><circle cx="2.5" cy="9.5" r="1.5" />
          <path d="M4 2.8 8 5.4M4 9.2 8 6.6" fill="none" />
        </svg>
      </button>
      <AnimatePresence>
        {abierto && (
          <motion.aside id="dv-panel" className="dv-panel" aria-label="Diagrama de flujo en vivo"
            initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.35, ease: lujo }}>
            <div className="dv-cab">
              <span className="etiqueta">Cómo piensa el motor</span>
              <button className="dv-cerrar" aria-label="Cerrar diagrama" onClick={() => setAbierto(false)}><X size={18} strokeWidth={1.25} /></button>
            </div>
            <ol className="dv-flujo">
              {NODOS.map((n, i) => {
                const e = estadoDe(i);
                return (
                  <li key={n.clave} className={"dv-nodo " + e} aria-current={e === "activo" ? "step" : undefined}>
                    <span className="dv-punto" aria-hidden />
                    <div className="dv-cuerpo">
                      <b className="dv-titulo">{n.titulo}</b>
                      <small>{n.regla}</small>
                      {e !== "espera" && <div className="dv-dato" aria-live="polite">{detalle(i)}</div>}
                    </div>
                  </li>
                );
              })}
            </ol>
            {v.fase === "error" && <p className="dv-nota error">El motor no respondió. El diagrama se reanuda en la próxima búsqueda.</p>}
            <p className="dv-nota">Los números salen del motor en vivo. El avance entre pasos mientras se busca es ilustrativo.</p>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
