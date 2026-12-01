import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { info } from "../lib/api";
import { formato, lujo } from "../lib/movimiento";
import { limpiarEventos, useVivo, type EventoMotor } from "../lib/vivo";
import "../estilos/diagrama.css";

type Estado = "espera" | "activo" | "hecho";

/** Los pasos del motor vistos como lógica y teoría de conjuntos (definiciones tomadas del código fuente). */
const NODOS: { id: string; fn: string; que: string }[] = [
  { id: "T", fn: "T = { t₁, …, tₖ }", que: "palabras con contenido del texto (se ignoran palabras vacías y signos)" },
  { id: "f", fn: "f : T → C ∪ { ∅ }", que: "cada palabra se asocia a un concepto del diccionario o a ∅; T = T⁺ ∪ T⁻ ∪ T∅, disjuntos" },
  { id: "C", fn: "C⁺ = f(T⁺)   C⁻ = f(T⁻)", que: "conceptos pedidos y evitados; debe cumplirse C⁺ ∩ C⁻ = ∅ (si no, se modera)" },
  { id: "P", fn: "P = ⋃ { n : puntaje(n, c) ≥ 0,4 , c ∈ C⁻ }", que: "notas prohibidas: unión de las notas fuertes de cada concepto evitado" },
  { id: "E", fn: "E = { p ∈ U : géneroₚ ∈ G , votosₚ ≥ 300 , notas(p) ∩ P = ∅ }", que: "universo filtrado: ∀ n ∈ notas(p), n ∉ P" },
  { id: "cumple", fn: "cumple(p, c) ⇔ ajuste(p, c) ≥ τ", que: "ajuste = ½·notas + ½·acordes ∈ [0, 1]; τ = 0,35" },
  { id: "F", fn: "F₀ = E   Fᵢ = Fᵢ₋₁ ∩ { p : cumple(p, cᵢ) }", que: "intersecciones sucesivas en orden de peso: F₀ ⊇ F₁ ⊇ … ⊇ Fₙ" },
  { id: "orden", fn: "afinidad(p) = Σ w_c · ajuste(p, c) / Σ w_c", que: "orden total sobre E: p ≼ q ⇔ afinidad(p) ≤ afinidad(q); se toman los 5 mayores" },
  { id: "res", fn: "p* = argmax afinidad(p)", que: "criterio blando: p* ∈ Fₙ ⇔ p* cumple todos los conceptos pedidos" },
];

const ESTADO_TXT: Record<Estado, string> = { espera: "IDLE", activo: "RUN", hecho: "OK" };
const GENERO: Record<string, string> = { hombre: "{ male, unisex }", mujer: "{ female, unisex }", unisex: "{ unisex }" };
const pct = (x: number) => Math.round(x * 100) + " %";
const kb = (b: number) => (b < 1024 ? b + " B" : (b / 1024).toFixed(1) + " KB");
const sub = (n: number) => String(n).split("").map((d) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)]).join("");
const conjunto = (xs: string[], max = 160) => {
  const s = xs.length === 0 ? "∅" : "{ " + xs.join(", ") + " }";
  return s.length > max ? s.slice(0, max - 2) + "… }" : s;
};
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

/** Botón casi invisible (esquina superior derecha) que abre el diagrama lógico del motor: conjuntos, predicados e intersecciones en vivo. */
export default function DiagramaVivo() {
  const v = useVivo();
  const [abierto, setAbierto] = useState(false);
  const [grande, setGrande] = useState(false);
  const [avance, setAvance] = useState(4);
  const [total, setTotal] = useState<number | null>(null);
  const [verInterpretar, setVerInterpretar] = useState(true);
  const [regAbierto, setRegAbierto] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const pegado = useRef(true);

  // durante la búsqueda los pasos avanzan uno a uno hasta que llega el resultado
  useEffect(() => {
    if (v.fase !== "cargando") return;
    setAvance(4);
    const t = setInterval(() => setAvance((a) => Math.min(a + 1, 8)), 380);
    return () => clearInterval(t);
  }, [v.fase]);

  useEffect(() => {
    if (!abierto) return;
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [abierto]);

  // |U|: cuántos perfumes hay en la base web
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

  // cuántos pasos están completos: con resultado todos; si no, lo escrito (pasos 1 a 4) o el avance durante la búsqueda
  const paso = v.fase === "error" ? -1
    : rv ? NODOS.length
    : v.fase === "cargando" ? avance
    : texto ? (v.entendido.length > 0 ? 4 : 1)
    : 0;
  const activo = v.fase === "cargando" && !rv ? paso : -1;
  const estadoDe = (i: number): Estado => (i < paso ? "hecho" : i === activo ? "activo" : "espera");
  const progreso = Math.max(0, Math.min(NODOS.length, paso)) / NODOS.length;

  const detalle = (id: string): ReactNode => {
    const pos = v.entendido.filter((e) => !e.negado);
    const neg = v.entendido.filter((e) => e.negado);
    const Cpos = Array.from(new Set(pos.map((e) => e.concepto)));
    const Cneg = Array.from(new Set(neg.map((e) => e.concepto)));
    const comun = Cpos.filter((c) => Cneg.includes(c));
    const nT = v.entendido.length + v.no.length;
    const x = top[0];
    switch (id) {
      case "T":
        return (
          <>
            {kv("|T|", nT)}
            {kv("cobertura léxica", nT > 0 ? pct(v.entendido.length / nT) : "—")}
            <div className="dv-cadena">T = {conjunto([...v.entendido.map((e) => e.palabra), ...v.no])}</div>
          </>
        );
      case "f":
        return (
          <>
            {kv("|T⁺| pedidas", pos.length)}{kv("|T⁻| negadas", neg.length)}{kv("|T∅| sin concepto", v.no.length)}
            {kv("|T⁺| + |T⁻| + |T∅|", pos.length + neg.length + v.no.length + " = |T|")}
            {nT > 0 && (
              <div className="dv-tokens">
                {v.entendido.slice(0, 12).map((e, i) => (
                  <div key={e.concepto + e.palabra + i} className={e.negado ? "neg" : ""}>
                    {e.palabra} ↦ {e.concepto}{e.negado ? "   ∈ T⁻" : "   ∈ T⁺  w=" + e.peso}{e.corregida ? "  (ortografía corregida)" : ""}
                  </div>
                ))}
                {v.no.map((p) => <div key={"no" + p} className="no">{p} ↦ ∅   ∈ T∅</div>)}
              </div>
            )}
            {v.avisos.map((a, i) => <div key={"av" + i} className="dv-aviso">{a}</div>)}
          </>
        );
      case "C":
        return (
          <>
            {kv("|C⁺|", Cpos.length)}{kv("|C⁻|", Cneg.length)}
            {kv("C⁺ ∩ C⁻", comun.length === 0 ? "∅ ✓" : conjunto(comun))}
            <div className="dv-cadena">C⁺ = {conjunto(Cpos)}</div>
            <div className="dv-cadena">C⁻ = {conjunto(Cneg)}</div>
          </>
        );
      case "P":
        return (
          <>
            {kv("|C⁻|", Cneg.length)}
            {kv("P", Cneg.length === 0 ? "∅ (sin negaciones)" : "⋃ notas fuertes de " + conjunto(Cneg, 60))}
          </>
        );
      case "E":
        return (
          <>
            {kv("|U| base web", total ? formato(total) : "…")}
            {kv("para ↦ G", v.para ? (GENERO[v.para] ?? "?") : "todos los géneros")}
            {kv("|E| elegibles", rv ? formato(rv.elegibles) : "calculando…")}
            {kv("|U ∖ E| excluidos", rv && total ? formato(Math.max(0, total - rv.elegibles)) : "…")}
            {rv && total ? (
              <div className="dv-medidor"><div className="dv-medidor-relleno" style={{ width: Math.max(2, Math.min(100, (rv.elegibles / total) * 100)) + "%" }} /></div>
            ) : null}
          </>
        );
      case "cumple":
        return (
          <>
            {kv("conceptos a evaluar |C⁺|", Cpos.length)}{kv("τ", "0,35")}
            {x ? (
              <>
                <small className="dv-sub">Valores de verdad de cumple(p*, c) para el perfume ganador</small>
                <div className="dv-tab">
                  {x.explicacion.map((e, i) => [
                    <span key={"a" + i}>{e.etiqueta}</span>,
                    <b key={"b" + i} className="num">{e.ajuste.toFixed(2)}</b>,
                    <b key={"c" + i} className={e.cumple ? "dv-ok" : "dv-no"}>{e.cumple ? "V" : "F"}</b>,
                  ])}
                </div>
              </>
            ) : null}
          </>
        );
      case "F": {
        if (!rv) return "calculando…";
        const filas = [{ etiqueta: "E", cuenta: rv.elegibles }, ...rv.embudo];
        const maxL = Math.log(rv.elegibles + 1) || 1;
        const vacio = filas[filas.length - 1].cuenta === 0;
        return (
          <>
            <div className="dv-emb">
              {filas.map((f, i) => {
                const t = filas.length > 1 ? i / (filas.length - 1) : 0;
                const ancho = Math.max(30, (Math.log(f.cuenta + 1) / maxL) * 100);
                return (
                  <div key={i} className="dv-emb-barra" style={{ width: ancho + "%", background: mezcla(t), animationDelay: i * 0.1 + "s" }}>
                    <span>{i === 0 ? "F₀ = E" : "F" + sub(i) + " ∩ " + f.etiqueta}</span><b className="num">|F{sub(i)}| = {formato(f.cuenta)}</b>
                  </div>
                );
              })}
            </div>
            <div className="dv-cadena">{filas.map((_, i) => "F" + sub(i)).join(" ⊇ ")}</div>
            {kv("Fₙ", vacio ? "∅" : "≠ ∅")}
            {vacio ? <div className="dv-aviso">Fₙ = ∅: ningún perfume cumple todos los conceptos a la vez; la recomendación es el de mayor afinidad.</div> : null}
          </>
        );
      }
      case "orden": {
        if (!rv || top.length === 0) return "calculando…";
        const afs = top.map((p) => p.afinidad);
        const monotono = afs.every((a, i) => i === 0 || afs[i - 1] >= a - 1e-9);
        const marcas = top.slice(1).map((p) => p.marca);
        return (
          <>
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
            {kv("a₁ ≥ a₂ ≥ … ≥ a" + sub(top.length), monotono ? "✓" : "✗ (penalización por negación)")}
            {kv("marca inyectiva en alternativas", new Set(marcas).size === marcas.length ? "✓" : "✗")}
          </>
        );
      }
      default: {
        if (!rv || !x) return "calculando…";
        const dentro = x.cumple === x.pedidos;
        return (
          <>
            <b className="dv-ganador">{x.nombre}</b>
            <small className="dv-sub">{x.marca} · afinidad {pct(x.afinidad)}</small>
            {kv("cumple", x.cumple + " de " + x.pedidos)}
            {kv("p* ∈ Fₙ", dentro ? "sí: cumple todos los conceptos" : "no: aproximación (faltan " + (x.pedidos - x.cumple) + ")")}
          </>
        );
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
      <button className={"dv-boton" + (v.fase === "cargando" ? " vivo" : "")} aria-label="Diagrama lógico del motor en vivo"
        aria-expanded={abierto} aria-controls="dv-panel" onClick={() => setAbierto((a) => !a)}>
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden>
          <circle cx="2.5" cy="2.5" r="1.5" /><circle cx="9.5" cy="6" r="1.5" /><circle cx="2.5" cy="9.5" r="1.5" />
          <path d="M4 2.8 8 5.4M4 9.2 8 6.6" fill="none" />
        </svg>
      </button>
      <AnimatePresence>
        {abierto && (
          <motion.aside id="dv-panel" className={"dv-panel" + (grande ? " grande" : "")} aria-label="Diagrama lógico del motor" data-lenis-prevent="true"
            initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.3, ease: lujo }}>
            <div className="dv-cab">
              <div>
                <div className="dv-titulo">Lógica y teoría de conjuntos</div>
                <div className="dv-sub">U = base web ({total ? formato(total) : "…"} perfumes) · τ = 0,35 · votos ≥ 300</div>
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
            <div className="dv-progreso" role="progressbar" aria-label="Avance del razonamiento" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progreso * 100)}>
              <i style={{ width: progreso * 100 + "%" }} />
            </div>

            <div className="dv-cuerpo">
              <section className="dv-sec dv-pipe">
                <h3 className="dv-h">Razonamiento</h3>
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
            <p className="dv-nota">Los conteos, pertenencias y valores son los reales del motor. Las definiciones salen del código y el orden de los pasos también; el ritmo entre pasos mientras se busca es estimado.</p>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
