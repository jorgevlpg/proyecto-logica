import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Feather, Droplet, Filter } from "lucide-react";
import { info, type Info } from "../lib/api";
import { Contador, Palabras } from "../lib/util";
import { aparece } from "../lib/movimiento";

export default function ComoFunciona() {
  const [d, setD] = useState<Info | null>(null);
  useEffect(() => { info().then(setD).catch(() => setD({ perfumes: 136213, elegibles: 12281, palabras: 2597, conceptos: 147, notas: 1756 })); }, []);
  const pasos = [
    { icono: <Feather size={30} strokeWidth={1.25} />, titulo: "Te leemos", valor: d?.palabras ?? 0, txt: d ? `palabras agrupadas en ${d.conceptos} conceptos.` : "" },
    { icono: <Droplet size={30} strokeWidth={1.25} />, titulo: "Lo traducimos a notas", valor: d?.notas ?? 0, txt: "notas: cada concepto se convierte en cientos de ellas." },
    { icono: <Filter size={30} strokeWidth={1.25} />, titulo: "Filtramos como embudo", valor: d?.perfumes ?? 0, txt: "perfumes reales. Cada palabra reduce la lista." },
  ];
  return (
    <>
      <section className="seccion lino" id="como">
        <div className="contenedor">
          <div className="cabeza"><span className="etiqueta">Cómo funciona</span><h2 className="display"><Palabras texto="De una palabra a un perfume" /></h2></div>
          <div className="tres">
            {pasos.map((p, i) => (
              <motion.div key={i} {...aparece(i * 0.12)}>
                <span style={{ color: "var(--nogal)" }}>{p.icono}</span>
                <div className="big"><Contador valor={p.valor} duracion={1.4} retraso={i * 0.12} /></div>
                <h3>{p.titulo}</h3><p>{p.txt}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
