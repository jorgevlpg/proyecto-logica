import { motion } from "motion/react";
import { suave } from "../lib/movimiento";

export default function Vacio({ mensaje, alElegir }: { mensaje: string; alElegir: (t: string) => void }) {
  return (
    <section className="seccion" id="resultados">
      <motion.div className="contenedor vacio" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: suave }}>
        <svg width="64" height="80" viewBox="0 0 64 80" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
          <rect x="22" y="4" width="20" height="14" rx="2" /><path d="M24 18v6 M40 18v6 M16 32q0-8 8-8h16q8 0 8 8v34q0 8-8 8H24q-8 0-8-8z" />
        </svg>
        <h2 className="display">Aún no sé a qué huele eso</h2>
        <p>{mensaje}</p>
        <div className="sugerencias" style={{ marginTop: 22 }}>
          {["playa y atardecer", "bosque después de la lluvia", "dulce, vainilla y noche"].map((s) => (
            <button className="chip" key={s} onClick={() => alElegir(s)}>{s}</button>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
