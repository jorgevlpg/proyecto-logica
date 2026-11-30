import { useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import type { Acorde } from "../lib/api";
import { Contador, Tip } from "../lib/util";
import { lujo, resorte } from "../lib/movimiento";

/** Gráfica de acordes estilo Fragrantica: barras horizontales con revelado suave. */
export default function AcordesBarras({ acordes, mini = false, max = 10 }: { acordes: Acorde[]; mini?: boolean; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const visto = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reducida = useReducedMotion();
  const [hov, setHov] = useState<string | null>(null);
  const lista = acordes.slice(0, mini ? 3 : max);
  return (
    <div ref={ref} className={"acordes" + (mini ? " mini-acordes" : "") + (hov ? " hover" : "")} role="list" aria-label="Acordes principales">
      <AnimatePresence initial>
        {lista.map((a, i) => {
          const corta = a.valor < 22; // la etiqueta no cabe dentro
          const revelar = reducida || visto;
          return (
            <motion.div key={a.acorde} layout="position" role="listitem" aria-label={`${a.es}, ${a.valor} de 100`}
              className={"ac-fila" + (hov === a.acorde ? " activa" : "")} style={mini ? { gridTemplateColumns: "1fr" } : undefined}
              onMouseEnter={() => setHov(a.acorde)} onMouseLeave={() => setHov(null)}
              exit={{ opacity: 0, transition: { duration: 0.3 } }} transition={resorte}>
              <div className="ac-carril">
                <motion.div className="ac-carril" style={{ position: "absolute", inset: 0, height: "auto", background: "transparent" }}
                  initial={reducida ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} />
                <motion.div className="ac-barra"
                  initial={reducida ? false : { width: "0%", clipPath: "inset(0 100% 0 0 round 3px)" }}
                  animate={{ width: `${a.valor}%`, clipPath: revelar ? "inset(0 0% 0 0 round 3px)" : "inset(0 100% 0 0 round 3px)", backgroundColor: a.color, color: a.texto }}
                  transition={{
                    width: { duration: 0.9, ease: lujo },
                    clipPath: { duration: 1.2, ease: lujo, delay: reducida ? 0 : 0.2 + i * 0.08 },
                    backgroundColor: { duration: 0.6 },
                  }}>
                  {!mini && !corta && (
                    <motion.span initial={reducida ? false : { opacity: 0 }} animate={{ opacity: revelar ? 1 : 0 }}
                      transition={{ duration: 0.4, delay: reducida ? 0 : 0.2 + i * 0.08 + 0.6 }}>{a.es}</motion.span>
                  )}
                </motion.div>
                {!mini && corta && (
                  <motion.span className="ac-fuera" style={{ left: `calc(${a.valor}% + 10px)` }} initial={reducida ? false : { opacity: 0 }}
                    animate={{ opacity: revelar ? 1 : 0 }} transition={{ duration: 0.4, delay: 0.2 + i * 0.08 + 0.8 }}>{a.es}</motion.span>
                )}
              </div>
              {!mini && (
                <div className="ac-num">
                  {a.responde_a.length > 0 && (
                    <Tip texto={"Responde a: " + a.responde_a.join(", ")}><span className="ac-punto" aria-label={"Responde a " + a.responde_a.join(", ")} /></Tip>
                  )}
                  <Contador valor={a.valor} retraso={0.2 + i * 0.08} duracion={1.1} />
                </div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
