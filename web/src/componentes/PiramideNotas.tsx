import { motion } from "motion/react";
import type { NotaP, Perfume } from "../lib/api";
import { Tip } from "../lib/util";
import { suave } from "../lib/movimiento";

const FILAS: { k: keyof Perfume["piramide"]; nombre: string }[] = [
  { k: "salida", nombre: "Salida" }, { k: "corazon", nombre: "Corazón" }, { k: "fondo", nombre: "Fondo" }, { k: "plana", nombre: "Notas" },
];

export default function PiramideNotas({ piramide }: { piramide: Perfume["piramide"] }) {
  const filas = FILAS.filter((f) => piramide[f.k].length > 0);
  return (
    <div>
      {filas.map((f, fi) => {
        const notas: NotaP[] = [...piramide[f.k]].sort((a, b) => b.responde_a.length - a.responde_a.length);
        const ver = notas.slice(0, 10), resto = notas.length - ver.length;
        return (
          <motion.div className="nivel" key={f.k} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "0px 0px -10% 0px" }} transition={{ duration: 0.7, ease: suave, delay: fi * 0.15 }}>
            <span className="etiqueta">{f.nombre}</span>
            <div className="chips">
              {ver.map((n, i) => {
                const pedida = n.responde_a.length > 0;
                const chip = (
                  <motion.span className={"nota" + (pedida ? " pedida" : "")} initial={{ opacity: 0, filter: "blur(5px)", y: 6 }}
                    whileInView={{ opacity: 1, filter: "blur(0px)", y: 0 }} viewport={{ once: true }}
                    transition={{ duration: 0.6, ease: suave, delay: fi * 0.15 + 0.2 + i * 0.03 }}>{n.es}</motion.span>
                );
                return pedida ? <Tip key={n.nota} texto={"Por: " + n.responde_a.join(", ")}>{chip}</Tip> : <span key={n.nota}>{chip}</span>;
              })}
              {resto > 0 && <span className="nota mas">+{resto}</span>}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
