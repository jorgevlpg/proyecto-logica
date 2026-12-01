import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { info } from "../lib/api";
import { formato, lujo } from "../lib/movimiento";
import { limpiarEventos, useVivo, type EventoMotor } from "../lib/vivo";
import "../estilos/diagrama.css";

type Estado = "espera" | "activo" | "hecho";

/** Los pasos del flujo, en el orden en que se ejecutan. */
const NODOS: { id: string; fn: string; que: string }[] = [
  { id: "texto", fn: "Tu texto", que: "hasta 600 caracteres" },
  { id: "lexico", fn: "Lectura del texto", que: "normaliza, corrige ortografía y detecta negaciones" },
  { id: "dic", fn: "Diccionario", que: "cada concepto se traduce a notas y acordes con pesos" },
  { id: "filtros", fn: "Filtros duros", que: "sin notas prohibidas · género · más de 300 votos" },
  { id: "embudo", fn: "Embudo", que: "cuántos perfumes cumplen cada concepto (ajuste ≥ 0,35)" },
  { id: "afinidad", fn: "Afinidad y orden", que: "ajuste = ½ notas + ½ acordes; se ordena por afinidad" },
  { id: "resultado", fn: "Recomendación", que: "el de mayor afinidad y sus alternativas" },
];

const ESTADO_TXT: Record<Estado, string> = { espera: "IDLE", activo: "RUN", hecho: "OK" };
const pct = (x: number) => Math.round(x * 100) + " %";
const kb = (b: number) => (b < 1024 ? b + " B" : (b / 1024).toFixed(1) + " KB");
const kv = (k: string, valor: ReactNode) => (
  <div className="dv-kv" key={k}><span>{k}</span><b>{valor}</b></div>
);

/** Una línea del registro, como saldría en una terminal. */
function linea(e: EventoMotor): string {
  const t = (e.t / 1000).toFixed(3).padStart(8, " ") + "s  ";
  if (e.tipo === "cmd") return t + "→ #" + e.id + " " + e.op + "(" + e.texto + ")";
  if (e.tipo === "resp") {
    return t + "← #" + e.id + " " + e.op + "  " + (e.ms !== undefined ? e.ms + " ms" : "—")
      + (e.bytes !== undefined ? " · " + kb(e.bytes) : "") + (e.rtt !== undefined ? " · rtt " + e.rtt + " ms" : "");
  }
  if (e.tipo === "error") return t + "✕ " + (e.id !== undefined ? "#" + e.id + " " + e.op + ": " : "") + e.texto;
  return t + "· " + e.texto + (e.ms !== undefined ? "  [" + e.ms + " ms]" : "");
}

function contarPendientes(ev: EventoMotor[]): number {
  const cerrados = new Set<number>();
  for (const e of ev) if ((e.tipo === "resp" || e.tipo === "error") && e.id !== undefined) cerrados.add(e.id);
  return ev.filter((e) => e.tipo === "cmd" && e.id !== undefined && !cerrados.has(e.id)).length;
}

/** Botón casi invisible (esquina superior derecha) que abre el diagrama de flujo del motor y reacciona a lo que escribes y buscas. */
export default function DiagramaVivo() {
  const v = useVivo();
  const [abierto, setAbierto] = useState(false);
  const [grande, setGrande] = useState(false);
  const [avance, setAvance] = useState(3);
  const [total, setTotal] = useState<number | null>(null);
  const [verInterpretar, setVerInterpretar] = useState(true);
  const [regAbierto, setRegAbierto] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const pegado = useRef(true);

  // durante la búsqueda los pasos avanzan uno a uno hasta que llega el resultado
  useEffect(() => {
    if (v.fase !== "cargando") return;
    setAvance(3);
    const t = setInterval(() => setAvance((a) => Math.min(a + 1, 6)), 380);
    return () => clearInterval(t);
  }, [v.fase]);

  useEffect(() => {
    if (!abierto) return;
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [abierto]);

  // cuántos perfumes hay en la base web
  useEffect(() => {
    if (!abierto || total !== null) return;
    info().then((d) => setTotal(d.elegibles)).catch(() => {});
  }, [abierto, total]);

  const ev = v.eventos;
  useEffect(() => {
    const el = logRef.current;
    if (el && pegado.current) el.scrollTop = el.scrollHeight;
  }, [ev.length, abierto, verInterpretar, regAbierto]);

  const texto = v.texto.trim();
  const r = v.resultado;
  // el resultado solo cuenta si corresponde al texto actual
  const rv = r !== null && (v.fase === "cargando" || (v.fase === "resultado" && texto === r.texto.trim())) ? r : null;
  const top = rv ? rv.recomendaciones : [];
  const pend = contarPendientes(ev);
  const nCmd = ev.filter((e) => e.tipo === "cmd").length;

  const ultimo = (tipo: EventoMotor["tipo"], op?: string): EventoMotor | undefined => {
    for (let i = ev.length - 1; i >= 0; i--) {
      if (ev[i].tipo === tipo && (!op || ev[i].op === op)) return ev[i];
    }
    return undefined;
  };
  const media = (op: string): number | null => {
    const xs = ev.filter((e) => e.tipo === "resp" && e.op === op && e.ms !== undefined).slice(-20).map((e) => e.ms as number);
    return xs.length > 0 ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
  };

  // cuántos pasos están completos: con resultado todos; si no, lo escrito (texto, lectura y diccionario) o el avance durante la búsqueda
  const paso = v.fase === "error" ? -1
    : rv ? NODOS.length
    : v.fase === "cargando" ? avance
    : texto ? (v.entendido.length > 0 ? 3 : 1)
    : 0;
  const activo = v.fase === "cargando" && !rv ? paso : -1;
  const estadoDe = (i: number): Estado => (i < paso ? "hecho" : i === activo ? "activo" : "espera");
  const progreso = Math.max(0, Math.min(NODOS.length, paso)) / NODOS.length;

  const detalle = (id: string): ReactNode => {
    const pedidos = new Set(v.entendido.filter((e) => !e.negado).map((e) => e.concepto)).size;
    const evitados = new Set(v.entendido.filter((e) => e.negado).map((e) => e.concepto)).size;
    const x = top[0];
    switch (id) {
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
      case "dic":
        return v.entendido.length > 0
          ? pedidos + " conceptos pedidos" + (evitados > 0 ? " · " + evitados + " evitados" : "")
          : "Aún sin conceptos.";
      case "filtros":
        return rv
          ? formato(rv.elegibles) + (total ? " de " + formato(total) : "") + " perfumes elegibles" + (v.para ? " · para " + v.para : "")
          : "calculando…";
      case "embudo": {
        if (!rv) return "calculando…";
        if (rv.embudo.length === 0) return "Sin pasos de embudo.";
        return (
          <>
            {kv("Elegibles", formato(rv.elegibles))}
            {rv.embudo.map((f, i) => <div className="dv-kv" key={"f" + i}><span>{f.etiqueta}</span><b>{formato(f.cuenta)}</b></div>)}
          </>
        );
      }
      case "afinidad":
        if (!rv || !x) return "calculando…";
        return (
          <>
            {kv("perfume", x.marca + " · " + x.nombre)}
            {kv("afinidad", pct(x.afinidad))}
            {kv("cumple", x.cumple + " de " + x.pedidos)}
          </>
        );
      default:
        if (!rv || !x) return "calculando…";
        return rv.recomendaciones.length > 1
          ? "alternativas: " + rv.recomendaciones.slice(1).map((p) => pct(p.afinidad)).join(", ")
          : "sin alternativas";
    }
  };

  const lineas = ev.filter((e) => verInterpretar || e.op !== "interpretar").slice(-150);
  const copiar = () => { void navigator.clipboard?.writeText(lineas.map(linea).join("\n")).catch(() => {}); };
  const rec = ultimo("resp", "recomendar");
  const mInt = media("interpretar");
  const motorTxt = v.motor === "listo" ? "READY" : v.motor === "error" ? "ERROR" : "BOOTING";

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
          <motion.aside id="dv-panel" className={"dv-panel" + (grande ? " grande" : "")} aria-label="Diagrama de flujo" data-lenis-prevent="true"
            initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.3, ease: lujo }}>
            <div className="dv-cab">
              <div>
                <div className="dv-titulo">Cómo piensa el motor</div>
                <div className="dv-sub">Diagrama de flujo en vivo · {total ? formato(total) + " perfumes" : "base web"}</div>
              </div>
              <span className="dv-botones">
                <button className="dv-icono" aria-label={grande ? "Reducir el panel" : "Ampliar el panel"} onClick={() => setGrande((g) => !g)}>
                  <svg viewBox="0 0 24 24" aria-hidden>
                    {grande ? <path d="M9 4v5H4M15 20v-5h5M9 9L4 4M15 15l5 5" /> : <path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6" />}
                  </svg>
                </button>
                <button className="dv-icono" aria-label="Cerrar el diagrama" onClick={() => setAbierto(false)}><X size={18} strokeWidth={1.5} /></button>
              </span>
            </div>
            <div className="dv-progreso" role="progressbar" aria-label="Avance del flujo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progreso * 100)}>
              <i style={{ width: progreso * 100 + "%" }} />
            </div>

            <div className="dv-cuerpo">
              <section className="dv-sec dv-pipe">
                <h3 className="dv-h">Flujo</h3>
                <ol className="dv-flujo">
                  {NODOS.map((n, i) => {
                    const e = estadoDe(i);
                    return (
                      <li key={n.id} className={"dv-nodo " + e} aria-current={e === "activo" ? "step" : undefined}>
                        <div className="dv-riel">
                          <span className="dv-num">{String(i + 1).padStart(2, "0")}</span>
                          <span className="dv-con" aria-hidden />
                        </div>
                        <div className="dv-tarjeta">
                          <div className="dv-fila">
                            <b className="dv-fn dv-fn-plano">{n.fn}</b>
                            <span className="dv-estado">{ESTADO_TXT[e]}</span>
                          </div>
                          <p className="dv-regla">{n.que}</p>
                          {e !== "espera" && <div className="dv-dato">{detalle(n.id)}</div>}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>

              <section className="dv-sec dv-registro">
                <details className="dv-det" onToggle={(e) => setRegAbierto(e.currentTarget.open)}>
                  <summary>Registro de comandos y métricas</summary>
                  <div className="dv-det-cuerpo">
                    <div>
                      <div className="dv-estadobar">
                        <span className="dv-estmotor"><i className={"dv-led " + v.motor} />{motorTxt}</span>
                        <span>boot {v.motorMs !== null ? formato(v.motorMs) + " ms" : "…"}</span>
                        <span>cola {pend}</span>
                        <span>cmds {nCmd}</span>
                      </div>
                      <div className="dv-regcab">
                        <h3 className="dv-h">Comandos</h3>
                        <span className="dv-acciones">
                          <label className="dv-chk"><input type="checkbox" checked={verInterpretar} onChange={(e) => setVerInterpretar(e.target.checked)} />interpretar</label>
                          <button className="dv-mini" onClick={copiar}>copiar</button>
                          <button className="dv-mini" onClick={() => limpiarEventos()}>limpiar</button>
                        </span>
                      </div>
                      <div className="dv-log" ref={logRef} onScroll={(e) => {
                        const el = e.currentTarget;
                        pegado.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
                      }}>
                        {lineas.length === 0 && <div className="dv-log-l boot">sin eventos todavía</div>}
                        {lineas.map((e) => <div key={e.n} className={"dv-log-l " + e.tipo}>{linea(e)}</div>)}
                      </div>
                    </div>
                    <div className="dv-grid">
                      <div><span>recomendar · último</span><b className="num">{rec && rec.ms !== undefined ? rec.ms + " ms" : "—"}</b></div>
                      <div><span>interpretar · media 20</span><b className="num">{mInt !== null ? mInt.toFixed(1) + " ms" : "—"}</b></div>
                      <div><span>payload · recomendar</span><b className="num">{rec && rec.bytes !== undefined ? kb(rec.bytes) : "—"}</b></div>
                      <div><span>ida y vuelta · último</span><b className="num">{rec && rec.rtt !== undefined ? rec.rtt + " ms" : "—"}</b></div>
                    </div>
                  </div>
                </details>
              </section>
            </div>

            {v.fase === "error" && <p className="dv-nota error">El motor no respondió. El diagrama se reanuda en la próxima búsqueda.</p>}
            <p className="dv-nota">Los números salen del motor en vivo. El avance entre pasos mientras se busca es ilustrativo.</p>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
