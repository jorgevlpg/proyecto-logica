import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { interpretar, type Entendido, type Para } from "../lib/api";
import { lujo, suave } from "../lib/movimiento";
import { Palabras } from "../lib/util";
import { publicar } from "../lib/vivo";
import Humo from "./Humo";
import Hojas from "./Hojas";

const PLACEHOLDER = "playa, sexy, piña y atardecer…";
const SUGERENCIAS = [
  "playa, sexy, piña y atardecer",
  "bosque después de la lluvia",
  "la cocina de mi abuela",
  "una noche de fiesta, intensa y misteriosa",
  "fresco y limpio para el verano",
  "cálido y acogedor, con vainilla, sin nada de flores",
];
const NOTAS = ["bergamota", "ámbar gris", "sándalo", "flor de tiaré", "cuero", "iris", "incienso", "piña", "vainilla de Madagascar",
  "musgo de roble", "pachulí", "jazmín", "cardamomo", "haba tonka", "almizcle", "azafrán", "rosa de Damasco", "vetiver", "oud", "higo"];

function Cinta() {
  return (
    <div className="cinta" aria-hidden>
      <div className="cinta-pista">
        {[0, 1].map((k) => NOTAS.map((n, i) => (
          <span key={k + "-" + i}>{n}<span className="pt"> ·</span></span>
        )))}
      </div>
    </div>
  );
}

/** Fondo: manchas cálidas que derivan muy despacio. */
function Fondo() {
  return (
    <div className="hero-fondo" aria-hidden>
      <motion.div style={{ position: "absolute", width: "60vw", height: "60vw", left: "-12vw", top: "-18vw", borderRadius: "50%", background: "radial-gradient(circle, #EFE6D8 0%, rgba(239,230,216,0) 68%)" }}
        animate={{ x: [0, 60, 0], y: [0, 40, 0] }} transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div style={{ position: "absolute", width: "55vw", height: "55vw", right: "-14vw", bottom: "-20vw", borderRadius: "50%", background: "radial-gradient(circle, rgba(156,74,87,.16) 0%, rgba(156,74,87,0) 66%)" }}
        animate={{ x: [0, -50, 0], y: [0, -30, 0] }} transition={{ duration: 32, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div style={{ position: "absolute", width: "40vw", height: "40vw", left: "30vw", top: "20vh", borderRadius: "50%", background: "radial-gradient(circle, rgba(227,213,193,.7) 0%, rgba(227,213,193,0) 70%)" }}
        animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }} />
    </div>
  );
}

const OPCIONES: { id: Para; titulo: string; nota: string }[] = [
  { id: "hombre", titulo: "Hombre", nota: "Perfumes masculinos y unisex" },
  { id: "mujer", titulo: "Mujer", nota: "Perfumes femeninos y unisex" },
  { id: "unisex", titulo: "Unisex", nota: "Solo perfumes unisex" },
];

export default function Hero({ enviar, ocupado, valorRef, para, setPara }:
  { enviar: (t: string) => void; ocupado: boolean; valorRef: React.MutableRefObject<{ enfocar: () => void; escribir: (t: string) => void } | null>;
    para: Para | null; setPara: (p: Para | null) => void }) {
  const [texto, setTexto] = useState("");
  const [foco, setFoco] = useState(false);
  const [vivas, setVivas] = useState<{ entendido: Entendido[]; no: string[] }>({ entendido: [], no: [] });
  const area = useRef<HTMLTextAreaElement>(null);

  // chips en vivo (diccionario)
  useEffect(() => {
    if (!texto.trim()) { setVivas({ entendido: [], no: [] }); publicar({ texto: "", entendido: [], no: [], avisos: [] }); return; }
    const ctl = new AbortController();
    const t = setTimeout(() => {
      interpretar(texto, ctl.signal).then((r) => { setVivas({ entendido: r.entendido, no: r.no_reconocidas }); publicar({ texto, entendido: r.entendido, no: r.no_reconocidas, avisos: r.avisos }); }).catch(() => {});
    }, 300);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [texto]);

  // autoaltura
  useEffect(() => {
    const a = area.current; if (!a) return;
    a.style.height = "auto"; a.style.height = Math.min(a.scrollHeight, 180) + "px";
  }, [texto]);

  const escribirAnimado = (frase: string) => { setTexto(frase); setTimeout(() => enviar(frase), 250); };

  useEffect(() => {
    valorRef.current = { enfocar: () => area.current?.focus({ preventScroll: true }), escribir: (t) => setTexto(t) };
  });

  const lanzar = () => { if (texto.trim() && !ocupado) enviar(texto.trim()); };

  return (
    <section className="hero" id="inicio">
      <Fondo />
      <Humo />
      <Hojas />
      <div className="contenedor hero-contenido">
        <motion.span className="etiqueta" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: suave, delay: 0.3 }}>
          Una fragancia para cada recuerdo
        </motion.span>
        <h1 className="display">
          <Palabras texto="Cuéntanos un recuerdo." enVista={false} retraso={0.45} />
          <Palabras texto="Te decimos a qué huele." className="linea2" enVista={false} retraso={0.95} />
        </h1>
        <motion.p className="bajada" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: suave, delay: 1.5 }}>
          Escribe un lugar, un momento o una sensación. Entre más nos cuentes, más preciso será el perfume.
        </motion.p>

        <AnimatePresence mode="wait">
          {!para ? (
            <motion.div key="pregunta" className="pregunta" initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.9, ease: lujo, delay: 1.7 } }}
              exit={{ opacity: 0, y: -16, filter: "blur(6px)", transition: { duration: 0.35 } }}>
              <span className="etiqueta" id="para-quien">¿Para quién es el perfume?</span>
              <div className="opciones" role="radiogroup" aria-labelledby="para-quien">
                {OPCIONES.map((o, i) => (
                  <motion.button key={o.id} className="opcion" role="radio" aria-checked={false} onClick={() => setPara(o.id)}
                    initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: suave, delay: 2.0 + i * 0.1 }}>
                    <span className="opcion-t">{o.titulo}</span>
                    <span className="opcion-n">{o.nota}</span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div key="formulario" style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}
              initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease: lujo }}
              onAnimationComplete={() => area.current?.focus({ preventScroll: true })}>
              <button className="para-chip" onClick={() => setPara(null)} aria-label="Cambiar para quién es el perfume">
                Buscas para: <b>{OPCIONES.find((o) => o.id === para)?.titulo}</b> <span>cambiar</span>
              </button>
        <motion.div className="caja-borde" >
          <div className="caja">
            {!texto && <div className="ph" aria-hidden>{PLACEHOLDER}</div>}
            <textarea ref={area} value={texto} rows={1} onChange={(e) => setTexto(e.target.value)} maxLength={600}
              onFocus={() => setFoco(true)} onBlur={() => setFoco(false)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); lanzar(); } }}
              aria-label="Describe tu recuerdo" />
            <button className={"enviar" + (foco && texto ? " respira" : "")} onClick={lanzar} disabled={!texto.trim() || ocupado} aria-label="Buscar perfume">
              <ArrowRight size={20} strokeWidth={1.5} />
            </button>
          </div>
        </motion.div>

        <div className="entendidas" aria-live="polite">
          <AnimatePresence mode="popLayout">
            {vivas.entendido.map((d, i) => (
              <motion.span key={d.concepto + d.palabra + i} layout className={"chip-vino" + (d.negado ? " neg" : "")}
                initial={{ opacity: 0, y: -14, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}
                transition={{ type: "spring", stiffness: 260, damping: 22 }}>{d.palabra}</motion.span>
            ))}
            {vivas.no.map((p) => (
              <motion.span key={"no" + p} layout className="chip-vino no" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{p}</motion.span>
            ))}
          </AnimatePresence>
        </div>

        <div className="sugerencias">
          {SUGERENCIAS.map((s, i) => (
            <motion.button key={s} className="chip" disabled={ocupado} onClick={() => escribirAnimado(s)}
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: suave, delay: 2.1 + i * 0.07 }}>{s}</motion.button>
          ))}
        </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <Cinta />
      <div className="scroll-ind" aria-hidden />
    </section>
  );
}
