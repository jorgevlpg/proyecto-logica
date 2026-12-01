import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { info } from "../lib/api";
import { formato, lujo } from "../lib/movimiento";
import { useVivo } from "../lib/vivo";
import "../estilos/diagrama.css";

type Estado = "espera" | "activo" | "hecho";
type Clave = "texto" | "lexico" | "dic" | "filtros" | "embudo" | "afinidad" | "resultado";

const NODOS: { clave: Clave; titulo: string; regla: string }[] = [
  { clave: "texto", titulo: "Tu texto", regla: "hasta 600 caracteres" },
  { clave: "lexico", titulo: "Lectura del texto", regla: "normaliza, corrige ortografía y detecta negaciones" },
  { clave: "dic", titulo: "Diccionario", regla: "cada concepto se traduce a notas y acordes con pesos" },
  { clave: "filtros", titulo: "Filtros duros", regla: "sin notas prohibidas · género · más de 300 votos" },
  { clave: "embudo", titulo: "Embudo", regla: "cuántos perfumes cumplen cada concepto (ajuste ≥ 0,35)" },
  { clave: "afinidad", titulo: "Afinidad y orden", regla: "ajuste = ½ notas + ½ acordes; se ordena por afinidad" },
  { clave: "resultado", titulo: "Recomendación", regla: "el de mayor afinidad y sus alternativas" },
];

const ETIQUETA: Record<Estado, string> = { espera: "en espera", activo: "procesando", hecho: "listo" };
const pct = (x: number) => Math.round(x * 100) + " %";
const mezcla = (t: number) => {
  const a = [239, 230, 216], b = [110, 30, 46];
  return "rgb(" + a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(",") + ")";
};

/** Icono propio de cada paso del flujo. */
function Icono({ k }: { k: Clave }) {
  let d: ReactNode;
  switch (k) {
    case "texto": d = <path d="M4 6h16M4 12h10M4 18h13" />; break;
    case "lexico": d = <><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.2-4.2" /></>; break;
    case "dic": d = <><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M5 17a3 3 0 0 1 3-3h10" /></>; break;
    case "filtros": d = <path d="M4 5h16l-6 8v6l-4-2v-4z" />; break;
    case "embudo": d = <path d="M4 6h16M7 12h10M10 18h4" />; break;
    case "afinidad": d = <><circle cx="12" cy="12" r="8" /><path d="M12 12l4-3" /></>; break;
    default: d = <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />;
  }
  return <svg viewBox="0 0 24 24" aria-hidden>{d}</svg>;
}

/** Medidor circular de afinidad que se llena al aparecer. */
function Anillo({ valor }: { valor: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setV(Math.max(0, Math.min(1, valor))), 60);
    return () => clearTimeout(t);
  }, [valor]);
  const r = 30, c = 2 * Math.PI * r;
  return (
    <svg className="dv-anillo" viewBox="0 0 80 80" width="84" height="84" role="img" aria-label={"Afinidad " + Math.round(valor * 100) + " por ciento"}>
      <circle cx="40" cy="40" r={r} className="dv-anillo-fondo" />
      <circle cx="40" cy="40" r={r} className="dv-anillo-valor" strokeDasharray={c} strokeDashoffset={c * (1 - v)} transform="rotate(-90 40 40)" />
      <text x="40" y="46" textAnchor="middle" className="dv-anillo-txt">{Math.round(valor * 100)}</text>
    </svg>
  );
}

/** Botón casi invisible (esquina superior derecha) que abre un diagrama de flujo que reacciona a lo que escribes y buscas. */
export default function DiagramaVivo() {
  const v = useVivo();
  const [abierto, setAbierto] = useState(false);
  const [grande, setGrande] = useState(false);
  const [avance, setAvance] = useState(2);
  const [total, setTotal] = useState<number | null>(null);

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

  // cuántos perfumes hay en total (para dibujar cuánto queda tras los filtros)
  useEffect(() => {
    if (!abierto || total !== null) return;
    info().then((d) => setTotal(d.elegibles)).catch(() => {});
  }, [abierto, total]);

  const texto = v.texto.trim();
  const r = v.resultado;
  // el resultado solo cuenta si corresponde al texto actual
  const rv = r !== null && (v.fase === "cargando" || (v.fase === "resultado" && texto === r.texto.trim())) ? r : null;
  const top = rv ? rv.recomendaciones[0] : undefined;

  const paso = v.fase === "error" ? -1
    : v.fase === "cargando" ? avance
    : v.fase === "resultado" && rv ? NODOS.length
    : texto ? (v.entendido.length > 0 ? 2 : 1)
    : 0;
  const estadoDe = (i: number): Estado => (i < paso ? "hecho" : i === paso ? "activo" : "espera");
  const progreso = Math.max(0, Math.min(NODOS.length, paso)) / NODOS.length;

  const detalle = (k: Clave): ReactNode => {
    switch (k) {
      case "texto":
        return texto ? (
          <span className="dv-texto">«{texto.length > 90 ? texto.slice(0, 89) + "…" : texto}»{v.fase === "inicio" && <i className="dv-caret" />}</span>
        ) : "Esperando tu recuerdo…";
      case "lexico":
        if (v.entendido.length + v.no.length === 0) return "Sin palabras reconocidas todavía.";
        return (
          <span className="dv-chips">
            {v.entendido.map((e, i) => (
              <span key={e.concepto + e.palabra + i} className={"dv-chip" + (e.negado ? " neg" : "")}>
                {e.negado ? "sin " : ""}{e.palabra}
                {e.peso !== 1 && !e.negado ? <em>×{e.peso}</em> : null}
                {e.corregida ? <em>corregida</em> : null}
              </span>
            ))}
            {v.no.map((p) => <span key={"no" + p} className="dv-chip no">{p}</span>)}
          </span>
        );
      case "dic": {
        const conceptos = Array.from(new Set(v.entendido.filter((e) => !e.negado).map((e) => e.concepto)));
        if (conceptos.length === 0) return "Aún sin conceptos.";
        return (
          <>
            <span className="dv-chips">
              {conceptos.map((c) => <span key={c} className="dv-tag">{c.split("_").join(" ")}</span>)}
            </span>
            {top && (
              <>
                <small className="dv-sub">Acordes del perfume ganador</small>
                <div className="dv-acs">
                  {top.acordes.slice(0, 6).map((a) => (
                    <div key={a.acorde} className="dv-ac" title={a.responde_a.length > 0 ? "Responde a: " + a.responde_a.join(", ") : a.es}>
                      <div className="dv-ac-barra" style={{ width: Math.max(a.valor, 14) + "%", background: a.color, color: a.texto }}>{a.es}</div>
                      <span className="num">{a.valor}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        );
      }
      case "filtros": {
        const prohibidos = v.entendido.filter((e) => e.negado);
        return (
          <>
            <span className="dv-chips">
              <span className="dv-pildora">{v.para ? "para " + v.para : "para todos"}</span>
              <span className="dv-pildora">+300 votos</span>
              {prohibidos.map((e, i) => <span key={e.palabra + i} className="dv-pildora neg">sin {e.palabra}</span>)}
            </span>
            {rv ? (
              <>
                <div className="dv-medidor">
                  <div className="dv-medidor-relleno" style={{ width: (total ? Math.max(3, Math.min(100, (rv.elegibles / total) * 100)) : 100) + "%" }} />
                </div>
                <small className="dv-sub">{formato(rv.elegibles)} de {total ? formato(total) : "…"} perfumes siguen en juego</small>
              </>
            ) : "calculando…"}
          </>
        );
      }
      case "embudo": {
        if (!rv) return "calculando…";
        const filas = [{ etiqueta: "Elegibles", cuenta: rv.elegibles }, ...rv.embudo];
        const maxL = Math.log(rv.elegibles + 1) || 1;
        return (
          <div className="dv-emb">
            {filas.map((f, i) => {
              const t = filas.length > 1 ? i / (filas.length - 1) : 0;
              const ancho = Math.max(26, (Math.log(f.cuenta + 1) / maxL) * 100);
              return (
                <div key={i} className="dv-emb-barra" style={{ width: ancho + "%", background: mezcla(t * 0.95 + 0.05), color: t < 0.45 ? "var(--cacao)" : "var(--marfil)", animationDelay: i * 0.12 + "s" }}>
                  <span>{f.etiqueta}</span><b className="num">{formato(f.cuenta)}</b>
                </div>
              );
            })}
          </div>
        );
      }
      case "afinidad":
        if (!rv || !top) return "calculando…";
        return (
          <>
            <div className="dv-afin">
              <Anillo valor={top.afinidad} />
              <div className="dv-afin-txt">
                <b>{top.marca} · {top.nombre}</b>
                <small>cumple {top.cumple} de {top.pedidos} cosas que pediste</small>
              </div>
            </div>
            <small className="dv-sub">Orden por afinidad</small>
            <div className="dv-rank">
              {rv.recomendaciones.map((p, i) => (
                <div key={p.id} className={"dv-rank-fila" + (i === 0 ? " primero" : "")} title={p.marca + " · " + p.nombre}>
                  <span className="dv-rank-n">{i + 1}</span>
                  <div className="dv-rank-barra" style={{ width: Math.max(6, p.afinidad * 100) + "%" }} />
                  <span className="dv-rank-v num">{pct(p.afinidad)}</span>
                </div>
              ))}
            </div>
          </>
        );
      default:
        if (!rv || !top) return "calculando…";
        return (
          <>
            <div className="dv-franja">
              {top.acordes.slice(0, 4).map((a) => <i key={a.acorde} style={{ background: a.color, flex: a.valor }} />)}
            </div>
            <b className="dv-ganador">{top.nombre}</b>
            <small className="dv-sub">{top.marca}{rv.recomendaciones.length > 1 ? " · " + (rv.recomendaciones.length - 1) + " alternativas" : ""}</small>
          </>
        );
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
          <motion.aside id="dv-panel" className={"dv-panel" + (grande ? " grande" : "")} aria-label="Diagrama de flujo en vivo"
            initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.35, ease: lujo }}>
            <div className="dv-cab">
              <span className="etiqueta">Cómo piensa el motor</span>
              <span className="dv-botones">
                <button className="dv-icono" aria-label={grande ? "Reducir el panel" : "Ampliar el panel"} onClick={() => setGrande((g) => !g)}>
                  <svg viewBox="0 0 24 24" aria-hidden>
                    {grande ? <path d="M9 4v5H4M15 20v-5h5M9 9L4 4M15 15l5 5" /> : <path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6" />}
                  </svg>
                </button>
                <button className="dv-icono" aria-label="Cerrar diagrama" onClick={() => setAbierto(false)}><X size={18} strokeWidth={1.25} /></button>
              </span>
            </div>
            <div className="dv-progreso" role="progressbar" aria-label="Avance del motor" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progreso * 100)}>
              <i style={{ width: progreso * 100 + "%" }} />
            </div>
            <ol className="dv-flujo">
              {NODOS.map((n, i) => {
                const e = estadoDe(i);
                return (
                  <li key={n.clave} className={"dv-nodo " + e} aria-current={e === "activo" ? "step" : undefined}>
                    <div className="dv-riel">
                      <span className="dv-ico"><Icono k={n.clave} /></span>
                      <span className="dv-con" aria-hidden />
                    </div>
                    <div className="dv-tarjeta">
                      <div className="dv-fila">
                        <b className="dv-titulo">{n.titulo}</b>
                        <span className="dv-estado">{ETIQUETA[e]}</span>
                      </div>
                      <small className="dv-regla">{n.regla}</small>
                      {e !== "espera" && (
                        <motion.div className="dv-dato" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                          {detalle(n.clave)}
                        </motion.div>
                      )}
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
