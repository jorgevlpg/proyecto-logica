import { motion } from "motion/react";
import type { Resultado } from "../lib/api";
import { Contador, Palabras } from "../lib/util";
import { formato, lujo } from "../lib/movimiento";

const mezcla = (t: number) => {
  const a = [239, 230, 216], b = [110, 30, 46];
  return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(",")})`;
};

export default function Embudo({ r }: { r: Resultado }) {
  const filas = [{ etiqueta: "Todos los perfumes", cuenta: r.elegibles }, ...r.embudo];
  const maxL = Math.log(r.elegibles + 1);
  return (
    <section className="seccion lino">
      <div className="contenedor">
        <div className="cabeza" style={{ textAlign: "center" }}>
          <span className="etiqueta">El embudo</span>
          <h2 className="display"><Palabras texto="Cada palabra descarta perfumes." /></h2>
          <p style={{ color: "var(--topo)", marginTop: 12 }}>Empezamos con {formato(r.elegibles)} y llegamos a {formato(filas[filas.length - 1].cuenta)}.</p>
        </div>
        <div className="embudo">
          {filas.map((f, i) => {
            const t = filas.length > 1 ? i / (filas.length - 1) : 0;
            const ancho = Math.max(34, (Math.log(f.cuenta + 1) / maxL) * 100);
            return (
              <div className="embudo-fila" key={i} style={{ ["--w" as string]: ancho + "%" }}>
                <motion.div className={"embudo-barra" + (i === 0 ? " clara" : "")} style={{ background: mezcla(t * 0.95 + 0.05) }}
                  initial={{ width: "0%", opacity: 0 }} whileInView={{ width: ancho + "%", opacity: 1 }} viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                  transition={{ duration: 1.1, ease: lujo, delay: i * 0.12 }}>
                  <span className="pal-e">{f.etiqueta}</span>
                  <span className="cant"><Contador valor={f.cuenta} retraso={i * 0.12} duracion={1} /></span>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
