import { motion } from "motion/react";
import type { Perfume } from "../lib/api";
import { formato } from "../lib/movimiento";
import AcordesBarras from "./AcordesBarras";
import PiramideNotas from "./PiramideNotas";
import Frasco from "./Frasco";
import AnilloAfinidad from "./AnilloAfinidad";

export default function TarjetaPrincipal({ p }: { p: Perfume }) {
  const c1 = p.acordes[0]?.color ?? "#C9B8A3", c2 = p.acordes[1]?.color ?? c1;
  const estrellas = Math.round(p.rating);
  return (
    <section className="seccion" id="recomendacion">
      <div className="contenedor">
        <motion.div className="tarjeta" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -8% 0px" }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}>
          <div>
            <span className="etiqueta" style={{ color: "var(--vino)" }}>Te recomendamos</span>
            <motion.span layoutId={"marca-" + p.id} className="etiqueta marca-p">{p.marca}</motion.span>
            <motion.h2 layoutId={"nombre-" + p.id} className="nombre-p">{p.nombre}</motion.h2>
            <div className="meta num">
              {p.anio && <span>{p.anio}</span>}<span className="sep">·</span><span>para {p.genero}</span><span className="sep">·</span>
              <span><span className="est" aria-hidden>{"★".repeat(estrellas)}{"☆".repeat(5 - estrellas)}</span> {p.rating.toFixed(1)}</span>
              <span className="sep">·</span><span>{formato(p.votos)} votos</span>
            </div>
            <div className="vitrina">
              <Frasco key={p.id} c1={c1} c2={c2} marca={p.marca} nombre={p.nombre} afinidad={p.afinidad} genero={p.genero} />
              <div>
                <AnilloAfinidad valor={p.afinidad} />
                <p className="cumple-txt" style={{ marginTop: 10 }}>Cumple {p.cumple} de {p.pedidos} cosas que pediste</p>
              </div>
            </div>
          </div>
          <div>
            <div className="bloque">
              <span className="etiqueta">Acordes principales</span>
              <AcordesBarras acordes={p.acordes} />
            </div>
            <div className="bloque">
              <span className="etiqueta">Pirámide de notas</span>
              <PiramideNotas piramide={p.piramide} />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
