import { motion } from "motion/react";
import { Check } from "lucide-react";
import type { Perfume } from "../lib/api";
import { Palabras } from "../lib/util";
import { lujo, suave } from "../lib/movimiento";

export default function PorQueEncaja({ p }: { p: Perfume }) {
  return (
    <section className="seccion lino">
      <div className="contenedor">
        <div className="cabeza">
          <span className="etiqueta">Por qué encaja con lo que pediste</span>
          <h2 className="display"><Palabras texto={"Así responde " + p.nombre} /></h2>
        </div>
        {p.explicacion.map((e, i) => (
          <motion.div className="porque-fila" key={p.id + e.etiqueta + i} initial={{ opacity: 0, y: 18, filter: "blur(5px)" }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }} viewport={{ once: true, margin: "0px 0px -8% 0px" }} transition={{ duration: 0.8, ease: suave, delay: i * 0.06 }}>
            <div className="pal-g">
              {e.cumple ? <Check size={22} strokeWidth={1.5} color="#B08D57" aria-label="cumple" /> : <span className="vacio-o" aria-label="no aparece de forma clara" />}
              {e.etiqueta}
            </div>
            <div className="det">
              {e.genero ? <>Es un perfume para {e.genero}.</> : (
                <>
                  {e.notas.length > 0 && <>notas: {e.notas.map((n) => <span className="chip-s" key={n}>{n}</span>)}</>}
                  {e.acordes.length > 0 && <><br />acordes: {e.acordes.map((a) => <span className="chip-s a" key={a.es}>{a.es} ({a.valor})</span>)}</>}
                  {e.notas.length === 0 && e.acordes.length === 0 && <span style={{ color: "var(--topo)" }}>No aparece de forma clara en este perfume.</span>}
                  {!e.cumple && (e.notas.length > 0 || e.acordes.length > 0) && <div style={{ color: "var(--topo)", fontSize: 14, marginTop: 4 }}>No aparece de forma clara; esto es lo más cercano.</div>}
                </>
              )}
            </div>
            <div>
              <span className="mini-pct num">{Math.round(e.ajuste * 100)} % de ajuste</span>
              <div className="mini-barra"><motion.i initial={{ scaleX: 0 }} whileInView={{ scaleX: Math.min(1, e.ajuste) }} viewport={{ once: true }}
                transition={{ duration: 1.1, ease: lujo, delay: 0.2 + i * 0.06 }} style={{ transformOrigin: "left" }} /></div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
