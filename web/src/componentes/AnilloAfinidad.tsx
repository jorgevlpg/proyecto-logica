import { motion, useReducedMotion } from "motion/react";
import { Contador } from "../lib/util";
import { lujo } from "../lib/movimiento";

export default function AnilloAfinidad({ valor }: { valor: number }) {
  const R = 66, C = 2 * Math.PI * R, reducida = useReducedMotion();
  return (
    <div className="anillo" role="img" aria-label={`Afinidad ${Math.round(valor * 100)} por ciento`}>
      <svg width="150" height="150" viewBox="0 0 150 150">
        <circle cx="75" cy="75" r={R} fill="none" stroke="#EFE6D8" strokeWidth="2" />
        <motion.circle cx="75" cy="75" r={R} fill="none" stroke="#B08D57" strokeWidth="3" strokeLinecap="round" strokeDasharray={C}
          initial={reducida ? false : { strokeDashoffset: C }} whileInView={{ strokeDashoffset: C * (1 - valor) }} viewport={{ once: true }}
          transition={{ duration: 1.6, ease: lujo, delay: 0.3 }} />
      </svg>
      <div className="centro"><div><b><Contador valor={valor * 100} duracion={1.4} retraso={0.3} /></b><span>AFINIDAD</span></div></div>
    </div>
  );
}
