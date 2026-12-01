import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { buscarPerfumes, fichaPerfume, info, type Ficha, type Resumen } from "../lib/api";
import { formato, lujo } from "../lib/movimiento";
import AcordesBarras from "./AcordesBarras";
import PiramideNotas from "./PiramideNotas";
import "../estilos/buscador.css";

/** Buscar una fragancia por nombre o marca: muestra sus acordes, sus notas y los perfumes más parecidos. */
export default function BuscadorPerfume({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  const [consulta, setConsulta] = useState("");
  const [resultados, setResultados] = useState<Resumen[]>([]);
  const [sinResultados, setSinResultados] = useState(false);
  const [mostrar, setMostrar] = useState(false);
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [pendiente, setPendiente] = useState(false);
  const [error, setError] = useState("");
  const [total, setTotal] = useState<number | null>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const pantalla = useRef<HTMLDivElement>(null);
  const cerrar = useRef(alCerrar);
  cerrar.current = alCerrar;

  useEffect(() => {
    if (!abierto) return;
    const t = setTimeout(() => entrada.current?.focus(), 80);
    info().then((d) => setTotal(d.elegibles)).catch(() => {});
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar.current(); };
    window.addEventListener("keydown", f);
    return () => { clearTimeout(t); window.removeEventListener("keydown", f); };
  }, [abierto]);

  // búsqueda mientras escribes
  useEffect(() => {
    const q = consulta.trim();
    if (q.length < 2) { setResultados([]); setSinResultados(false); return; }
    let vigente = true;
    const t = setTimeout(() => {
      buscarPerfumes(q)
        .then((r) => { if (vigente) { setResultados(r); setSinResultados(r.length === 0); setError(""); } })
        .catch((e) => { if (vigente) setError(e instanceof Error ? e.message : "Error"); });
    }, 220);
    return () => { vigente = false; clearTimeout(t); };
  }, [consulta]);

  const elegir = (id: number) => {
    setMostrar(false); setPendiente(true); setError("");
    fichaPerfume(id)
      .then((f) => {
        if (f) { setFicha(f); pantalla.current?.scrollTo({ top: 0, behavior: "smooth" }); }
        else setError("No encontré esa fragancia.");
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Error"))
      .finally(() => setPendiente(false));
  };

  const meta: ReactNode[] = [];
  if (ficha) {
    const estrellas = Math.max(0, Math.min(5, Math.round(ficha.rating)));
    if (ficha.anio) meta.push(<span>{ficha.anio}</span>);
    meta.push(<span>para {ficha.genero}</span>);
    meta.push(<span><span className="est" aria-hidden>{"★".repeat(estrellas)}{"☆".repeat(5 - estrellas)}</span> {ficha.rating.toFixed(1)}</span>);
    meta.push(<span>{formato(ficha.votos)} votos</span>);
  }
  const esperando = consulta.trim().length >= 2 && mostrar && resultados.length === 0 && !sinResultados && !error;

  return (
    <AnimatePresence>
      {abierto && (
        <motion.div ref={pantalla} className="bp" role="dialog" aria-modal="true" aria-label="Buscar una fragancia" data-lenis-prevent="true"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          <div className="bp-cab contenedor">
            <span className="etiqueta">Buscar una fragancia</span>
            <button className="bp-cerrar" aria-label="Cerrar búsqueda" onClick={alCerrar}><X size={26} strokeWidth={1.25} /></button>
          </div>
          <div className="contenedor bp-cuerpo">
            <h2 className="display bp-titulo">¿Qué fragancia quieres conocer?</h2>
            <p className="bp-sub">
              Escribe el nombre o la marca{total ? ". Busco entre 136 213 perfumes, priorizando los 12 281 con más de 300 votos" : ""}.
            </p>
            <input ref={entrada} className="bp-input" type="search" value={consulta} placeholder="Sauvage, Black Opium, Dior…"
              aria-label="Nombre o marca de la fragancia" autoComplete="off" spellCheck={false}
              onChange={(e) => { setConsulta(e.target.value); setMostrar(true); }}
              onKeyDown={(e) => { if (e.key === "Enter" && resultados[0]) { e.preventDefault(); elegir(resultados[0].id); } }} />

            {mostrar && resultados.length > 0 && (
              <ul className="bp-lista">
                {resultados.map((r) => (
                  <li key={r.id}>
                    <button onClick={() => elegir(r.id)}>
                      <b>{r.nombre}</b>
                      <span>{r.marca}{r.anio ? " · " + r.anio : ""} · {r.genero}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {esperando && <p className="bp-estado">Buscando… la primera vez se prepara el motor y puede tardar unos segundos.</p>}
            {mostrar && sinResultados && <p className="bp-estado">No encontré esa fragancia. Prueba con solo la marca o con otra escritura.</p>}
            {pendiente && <p className="bp-estado">Cargando la fragancia…</p>}
            {error && <p className="bp-error" role="alert">{error}</p>}

            {ficha && (
              <motion.div key={ficha.id} className="bp-ficha" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: lujo }}>
                <span className="etiqueta bp-marca">{ficha.marca}</span>
                <h2 className="nombre-p">{ficha.nombre}</h2>
                <div className="meta num">
                  {meta.map((m, i) => <Fragment key={i}>{i > 0 && <span className="sep">·</span>}{m}</Fragment>)}
                </div>
                {ficha.url.startsWith("https://") && (
                  <a className="bp-enlace" href={ficha.url} target="_blank" rel="noopener noreferrer">Ver en Fragrantica</a>
                )}
                <div className="bp-dos">
                  <div className="bloque">
                    <span className="etiqueta">Acordes principales</span>
                    <AcordesBarras acordes={ficha.acordes} />
                  </div>
                  <div className="bloque">
                    <span className="etiqueta">Pirámide de notas</span>
                    <PiramideNotas piramide={ficha.piramide} />
                  </div>
                </div>
                {ficha.similares.length > 0 && (
                  <div className="bp-sim">
                    <span className="etiqueta">Perfumes similares</span>
                    <div className="alts">
                      {ficha.similares.map((s) => (
                        <div className="alt" key={s.id}>
                          <button className="alt-card" onClick={() => elegir(s.id)} aria-label={"Ver " + s.nombre + " de " + s.marca}>
                            <span className="brillo" aria-hidden />
                            <span className="etiqueta">{s.marca}</span>
                            <span className="alt-nombre">{s.nombre}</span>
                            <span className="alt-af">similitud <b>{Math.round(s.similitud * 100)} %</b></span>
                            <AcordesBarras acordes={s.acordes} mini />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
