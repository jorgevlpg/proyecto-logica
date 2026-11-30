import { motion } from "motion/react";
import type { Perfume } from "../lib/api";
import { Palabras } from "../lib/util";
import AcordesBarras from "./AcordesBarras";
import { aparece } from "../lib/movimiento";

function Tarjeta({ p, alElegir }: { p: Perfume; alElegir: () => void }) {
  const mover = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    e.currentTarget.style.setProperty("--mx", x * 100 + "%"); e.currentTarget.style.setProperty("--my", y * 100 + "%");
    e.currentTarget.style.transform = `rotateY(${(x - 0.5) * 8}deg) rotateX(${-(y - 0.5) * 8}deg)`;
  };
  const salir = (e: React.PointerEvent<HTMLButtonElement>) => { e.currentTarget.style.transform = ""; };
  return (
    <div className="alt">
      <button className="alt-card" onClick={alElegir} onPointerMove={mover} onPointerLeave={salir} aria-label={`Ver ${p.nombre} de ${p.marca}`}>
        <span className="brillo" aria-hidden />
        <motion.span layoutId={"marca-" + p.id} className="etiqueta">{p.marca}</motion.span>
        <motion.span layoutId={"nombre-" + p.id} className="alt-nombre">{p.nombre}</motion.span>
        <span className="alt-af">afinidad <b>{Math.round(p.afinidad * 100)} %</b></span>
        <AcordesBarras acordes={p.acordes} mini />
      </button>
    </div>
  );
}

export default function Alternativas({ lista, alElegir }: { lista: { p: Perfume; i: number }[]; alElegir: (i: number) => void }) {
  if (!lista.length) return null;
  return (
    <section className="seccion">
      <div className="contenedor">
        <div className="cabeza">
          <span className="etiqueta">También te pueden gustar</span>
          <h2 className="display"><Palabras texto="Otras opciones" /></h2>
        </div>
        <motion.div className="alts" {...aparece()}>
          {lista.map(({ p, i }) => <Tarjeta key={p.id} p={p} alElegir={() => alElegir(i)} />)}
        </motion.div>
      </div>
    </section>
  );
}
