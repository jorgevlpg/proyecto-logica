import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Resultado } from "../lib/api";
import { Contador } from "../lib/util";
import { lujo, resorte } from "../lib/movimiento";

export default function Destilando({ datos }: { datos: Resultado | null }) {
  const [lento, setLento] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLento(true), 4000); return () => clearTimeout(t); }, []);
  return (
    <section className="destilando contenedor" id="resultados" aria-live="polite">
      <motion.span className="etiqueta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
        Destilando tu recuerdo<span className="puntos"><i /><i /><i /></span>
      </motion.span>
      {lento && !datos && (
        <p style={{ marginTop: 20, color: "var(--topo)", fontSize: 14 }}>Preparando el diccionario en tu navegador… esto solo pasa la primera vez.</p>
      )}
      <div className="entendidas" style={{ marginTop: 36, minHeight: 80 }}>
        <AnimatePresence>
          {datos?.entendido.map((d, i) => (
            <motion.span key={d.concepto + i} className={"chip-vino" + (d.negado ? " neg" : "")}
              initial={{ opacity: 0, y: -60 }} animate={{ opacity: 1, y: 0 }} transition={{ ...resorte, delay: 0.1 + i * 0.18 }}>{d.palabra}</motion.span>
          ))}
        </AnimatePresence>
      </div>
      {datos && datos.embudo.length > 0 && (
        <motion.div style={{ marginTop: 44, display: "flex", gap: 22, flexWrap: "wrap", justifyContent: "center", fontFamily: "var(--display)", fontSize: 38, fontWeight: 300 }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 0.8, ease: lujo }}>
          <Contador valor={datos.elegibles} enVista={false} duracion={0.7} />
          {datos.embudo.map((e, i) => (
            <span key={i} style={{ color: "var(--vino)" }}>→ <Contador valor={e.cuenta} enVista={false} duracion={0.7} retraso={0.2 + i * 0.25} /></span>
          ))}
        </motion.div>
      )}
    </section>
  );
}
