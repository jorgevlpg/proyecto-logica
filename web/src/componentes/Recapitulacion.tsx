import { motion } from "motion/react";
import { Info } from "lucide-react";
import type { Resultado } from "../lib/api";
import { Tip, sinAcentos } from "../lib/util";
import { lujo } from "../lib/movimiento";

/** Reconstruye el texto marcando cada palabra: entendida, negada, corregida o no reconocida. */
export default function Recapitulacion({ r }: { r: Resultado }) {
  const trozos = r.texto.split(/(\s+)/);
  let k = 0;
  return (
    <section className="seccion" style={{ paddingBottom: 40 }}>
      <div className="contenedor">
        <span className="etiqueta" style={{ display: "block", marginBottom: 18 }}>Lo que nos pediste</span>
        <p className="cita" aria-label={r.texto}>
          «{trozos.map((t, i) => {
            if (!t.trim()) return t;
            const limpio = sinAcentos(t.replace(/[.,;:!?¡¿()"«»]/g, ""));
            const ent = r.entendido.find((d) => sinAcentos(d.palabra) === limpio);
            const no = r.no_reconocidas.some((p) => sinAcentos(p) === limpio);
            const clase = ent ? (ent.negado ? "neg" : "ent") : no ? "no" : "";
            const idx = ent ? k++ : 0;
            const palabra = <span className={"pal " + clase}>{t}{ent && (
              <motion.span className="sub" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.9, ease: lujo, delay: 0.3 + idx * 0.15 }} />
            )}</span>;
            if (ent?.corregida) return <Tip key={i} texto={"Entendí “" + ent.etiqueta + "”"}>{palabra}</Tip>;
            if (no) return <Tip key={i} texto="No la conozco todavía">{palabra}</Tip>;
            return <span key={i}>{palabra}</span>;
          })}»
        </p>
        {r.avisos.map((a, i) => (
          <p className="aviso" key={i}><Info size={16} strokeWidth={1.25} /> {a}</p>
        ))}
      </div>
    </section>
  );
}
