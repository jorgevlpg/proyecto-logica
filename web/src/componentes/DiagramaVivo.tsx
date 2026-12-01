import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { info } from "../lib/api";
import { formato, lujo } from "../lib/movimiento";
import { limpiarEventos, useVivo, type EventoMotor } from "../lib/vivo";
import "../estilos/diagrama.css";

type Estado = "espera" | "activo" | "hecho";

/** Los pasos reales del motor, en el orden en que se ejecutan (nombres tomados del código fuente). */
const NODOS: { id: string; fn: string; que: string }[] = [
  { id: "ui", fn: "Hero.onChange → debounce 300 ms", que: "captura el texto (máx. 600 caracteres)" },
  { id: "msg", fn: "worker.postMessage({ id, op, args })", que: "la página envía el comando al Web Worker" },
  { id: "puente", fn: "puente.recomendar_json(texto, para)", que: "recorta a 1000 caracteres y valida para ∈ {hombre, mujer, unisex}" },
  { id: "detectar", fn: "Interprete.detectar(texto)", que: "normaliza (NFD), n-gramas con _buscar(), variantes(), _corregir() Damerau-Levenshtein ≤ 2, negaciones y modificadores" },
  { id: "interpretar", fn: "Interprete.interpretar(texto)", que: "peso por concepto (w₀ + 0,3·Σwᵢ, tope 2,0), notas prohibidas (puntaje ≥ 0,4), perfil de acordes" },
  { id: "evaluar", fn: "Recomendador._evaluar(r, 300, para)", que: "filtra y puntúa cada perfume: ajuste = ½ notas + ½ acordes, cobertura (τ = 0,35); ordena por afinidad" },
  { id: "embudo", fn: "vivos = [x for x in vivos if x[2][c] ≥ τ]", que: "cuenta cuántos perfumes cumplen cada concepto, en orden de peso" },
  { id: "salida", fn: "diversidad · a_json() · json.dumps()", que: "una marca por alternativa, n = 5, serializa el resultado" },
  { id: "resp", fn: "postMessage({ tipo: 'resp' }) → JSON.parse", que: "el worker responde y la página actualiza el estado de React" },
];

const ESTADO_TXT: Record<Estado, string> = { espera: "IDLE", activo: "RUN", hecho: "OK" };
const pct = (x: number) => Math.round(x * 100) + " %";
const kb = (b: number) => (b < 1024 ? b + " B" : (b / 1024).toFixed(1) + " KB");
const mezcla = (t: number) => {
  const a = [42, 51, 64], b = [76, 154, 255];
  return "rgb(" + a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(",") + ")";
};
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

/** Botón casi invisible (esquina superior derecha) que abre la consola del motor: pipeline en vivo y registro de comandos. */
export default function DiagramaVivo() {
  const v = useVivo();
  const [abierto, setAbierto] = useState(false);
  const [grande, setGrande] = useState(false);
  const [avance, setAvance] = useState(2);
  const [total, setTotal] = useState<number | null>(null);
  const [verInterpretar, setVerInterpretar] = useState(true);
  const logRef = useRef<HTMLDivElement>(null);
  const pegado = useRef(true);

  // durante la búsqueda los pasos avanzan uno a uno hasta que llega el resultado
  useEffect(() => {
    if (v.fase !== "cargando") return;
    setAvance(2);
    const t = setInterval(() => setAvance((a) => Math.min(a + 1, 8)), 380);
    return () => clearInterval(t);
  }, [v.fase]);

  useEffect(() => {
    if (!abierto) return;
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [abierto]);

  // cuántos perfumes hay en la base web (para dibujar cuánto queda tras los filtros)
  useEffect(() => {
    if (!abierto || total !== null) return;
    info().then((d) => setTotal(d.elegibles)).catch(() => {});
  }, [abierto, total]);

  const ev = v.eventos;
  useEffect(() => {
    const el = logRef.current;
    if (el && pegado.current) el.scrollTop = el.scrollHeight;
  }, [ev.length, abierto, verInterpretar]);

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

  // cuántos pasos están completos: con resultado todos; si no, depende de lo escrito o del avance durante la búsqueda
  const paso = v.fase === "error" ? -1
    : rv ? NODOS.length
    : v.fase === "cargando" ? avance
    : texto ? (v.entendido.length > 0 ? 5 : 2)
    : 0;
  const activo = v.fase === "cargando" && !rv ? paso : -1;
  const estadoDe = (i: number): Estado => (i < paso ? "hecho" : i === activo ? "activo" : "espera");
  const progreso = Math.max(0, Math.min(NODOS.length, paso)) / NODOS.length;

  const detalle = (id: string): ReactNode => {
    const pedidos = Array.from(new Set(v.entendido.filter((e) => !e.negado).map((e) => e.concepto)));
    const evitados = Array.from(new Set(v.entendido.filter((e) => e.negado).map((e) => e.concepto)));
    switch (id) {
      case "ui":
        return <>{kv("texto", texto.length + " / 600 c")}{kv("próxima op", v.fase === "cargando" ? "recomendar" : "interpretar (vista previa)")}</>;
      case "msg": {
        const c = ultimo("cmd");
        if (!c) return "sin comandos todavía";
        return <>{kv("op", c.op)}{kv("id", "#" + c.id)}{kv("args", c.texto)}{kv("pendientes", pend)}</>;
      }
      case "puente":
        return <>{kv("para", v.para ?? "— (todos)")}{kv("texto[:1000]", Math.min(texto.length, 1000) + " c")}</>;
      case "detectar":
        return (
          <>
            {kv("entendidas", v.entendido.length)}{kv("no reconocidas", v.no.length)}
            {kv("corregidas", v.entendido.filter((e) => e.corregida).length)}{kv("negadas", v.entendido.filter((e) => e.negado).length)}
            {v.entendido.length > 0 && (
              <div className="dv-tokens">
                {v.entendido.slice(0, 12).map((e, i) => (
                  <div key={e.concepto + e.palabra + i} className={e.negado ? "neg" : ""}>
                    {e.palabra} → {e.concepto}{e.negado ? " [NEG]" : " ×" + e.peso}{e.corregida ? " [corr]" : ""}
                  </div>
                ))}
                {v.no.map((p) => <div key={"no" + p} className="no">{p} → ∅</div>)}
              </div>
            )}
            {v.avisos.map((a, i) => <div key={"av" + i} className="dv-aviso">{a}</div>)}
          </>
        );
      case "interpretar":
        return (
          <>
            {kv("conceptos pedidos", pedidos.length)}{kv("conceptos evitados", evitados.length)}{kv("umbral prohibir", "0,4")}
            {evitados.length > 0 && <div className="dv-tokens"><div className="neg">sin: {evitados.join(", ")}</div></div>}
          </>
        );
      case "evaluar":
        return (
          <>
            {kv("perfumes en base", total ? formato(total) : "…")}{kv("elegibles", rv ? formato(rv.elegibles) : "calculando…")}
            {rv && total ? (
              <div className="dv-medidor"><div className="dv-medidor-relleno" style={{ width: Math.max(2, Math.min(100, (rv.elegibles / total) * 100)) + "%" }} /></div>
            ) : null}
          </>
        );
      case "embudo": {
        if (!rv) return "calculando…";
        const filas = [{ etiqueta: "elegibles", cuenta: rv.elegibles }, ...rv.embudo];
        const maxL = Math.log(rv.elegibles + 1) || 1;
        return (
          <div className="dv-emb">
            {filas.map((f, i) => {
              const t = filas.length > 1 ? i / (filas.length - 1) : 0;
              const ancho = Math.max(30, (Math.log(f.cuenta + 1) / maxL) * 100);
              return (
                <div key={i} className="dv-emb-barra" style={{ width: ancho + "%", background: mezcla(t), animationDelay: i * 0.1 + "s" }}>
                  <span>{f.etiqueta}</span><b className="num">{formato(f.cuenta)}</b>
                </div>
              );
            })}
          </div>
        );
      }
      case "salida":
        if (!rv || top.length === 0) return "calculando…";
        return (
          <div className="dv-top">
            {top.map((p, i) => (
              <div key={p.id} className="dv-top-fila">
                <span className="dv-top-n">{i + 1}</span>
                <span className="dv-top-nombre" title={p.marca + " · " + p.nombre}>{p.marca} · {p.nombre}</span>
                <b className="num">{pct(p.afinidad)}</b>
                <i style={{ width: Math.max(4, p.afinidad * 100) + "%" }} />
              </div>
            ))}
          </div>
        );
      default: {
        const x = ultimo("resp", "recomendar") ?? ultimo("resp");
        if (!x) return "sin respuestas todavía";
        return <>{kv("op", x.op + " #" + x.id)}{kv("worker", x.ms !== undefined ? x.ms + " ms" : "—")}{kv("payload", x.bytes !== undefined ? kb(x.bytes) : "—")}{kv("ida y vuelta", x.rtt !== undefined ? x.rtt + " ms" : "—")}</>;
      }
    }
  };

  const lineas = ev.filter((e) => verInterpretar || e.op !== "interpretar").slice(-150);
  const copiar = () => { void navigator.clipboard?.writeText(lineas.map(linea).join("\n")).catch(() => {}); };
  const rec = ultimo("resp", "recomendar");
  const mInt = media("interpretar");
  const motorTxt = v.motor === "listo" ? "READY" : v.motor === "error" ? "ERROR" : "BOOTING";

  return (
    <>
      <button className={"dv-boton" + (v.fase === "cargando" ? " vivo" : "")} aria-label="Consola del motor en vivo"
        aria-expanded={abierto} aria-controls="dv-panel" onClick={() => setAbierto((a) => !a)}>
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden>
          <circle cx="2.5" cy="2.5" r="1.5" /><circle cx="9.5" cy="6" r="1.5" /><circle cx="2.5" cy="9.5" r="1.5" />
          <path d="M4 2.8 8 5.4M4 9.2 8 6.6" fill="none" />
        </svg>
      </button>
      <AnimatePresence>
        {abierto && (
          <motion.aside id="dv-panel" className={"dv-panel" + (grande ? " grande" : "")} aria-label="Consola del motor" data-lenis-prevent="true"
            initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.3, ease: lujo }}>
            <div className="dv-cab">
              <div>
                <div className="dv-titulo">Engine trace</div>
                <div className="dv-sub">Pyodide 0.26.4 · Web Worker · SQLite · {total ? formato(total) + " perfumes" : "base web"}</div>
              </div>
              <span className="dv-botones">
                <button className="dv-icono" aria-label={grande ? "Reducir el panel" : "Ampliar el panel"} onClick={() => setGrande((g) => !g)}>
                  <svg viewBox="0 0 24 24" aria-hidden>
                    {grande ? <path d="M9 4v5H4M15 20v-5h5M9 9L4 4M15 15l5 5" /> : <path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6" />}
                  </svg>
                </button>
                <button className="dv-icono" aria-label="Cerrar la consola" onClick={() => setAbierto(false)}><X size={18} strokeWidth={1.5} /></button>
              </span>
            </div>
            <div className="dv-estadobar">
              <span className="dv-estmotor"><i className={"dv-led " + v.motor} />{motorTxt}</span>
              <span>boot {v.motorMs !== null ? formato(v.motorMs) + " ms" : "…"}</span>
              <span>cola {pend}</span>
              <span>cmds {nCmd}</span>
              <span>fase {v.fase}</span>
            </div>
            <div className="dv-progreso" role="progressbar" aria-label="Avance del pipeline" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progreso * 100)}>
              <i style={{ width: progreso * 100 + "%" }} />
            </div>

            <div className="dv-cuerpo">
              <section className="dv-sec dv-pipe">
                <h3 className="dv-h">Pipeline</h3>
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
                            <code className="dv-fn">{n.fn}</code>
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
                <div className="dv-regcab">
                  <h3 className="dv-h">Registro de comandos</h3>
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
              </section>

              <section className="dv-sec dv-metricas">
                <h3 className="dv-h">Métricas</h3>
                <div className="dv-grid">
                  <div><span>recomendar · último</span><b className="num">{rec && rec.ms !== undefined ? rec.ms + " ms" : "—"}</b></div>
                  <div><span>interpretar · media 20</span><b className="num">{mInt !== null ? mInt.toFixed(1) + " ms" : "—"}</b></div>
                  <div><span>payload · recomendar</span><b className="num">{rec && rec.bytes !== undefined ? kb(rec.bytes) : "—"}</b></div>
                  <div><span>ida y vuelta · último</span><b className="num">{rec && rec.rtt !== undefined ? rec.rtt + " ms" : "—"}</b></div>
                </div>
              </section>
            </div>

            {v.fase === "error" && <p className="dv-nota error">El motor no respondió. El pipeline se reanuda en la próxima búsqueda.</p>}
            <p className="dv-nota">Los ms, bytes, comandos y datos son reales (medidos en el worker y en la página). El orden de los pasos sale del código; el ritmo entre pasos mientras se busca es estimado.</p>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
