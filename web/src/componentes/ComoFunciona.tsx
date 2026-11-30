import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Feather, Droplet, Filter } from "lucide-react";
import { info, type Info } from "../lib/api";
import { Contador, Linea, Palabras } from "../lib/util";
import { aparece } from "../lib/movimiento";

function Teclea({ texto, retraso = 0 }: { texto: string; retraso?: number }) {
  return (
    <code aria-label={texto}>
      {texto.split("").map((c, i) => (
        <motion.span key={i} aria-hidden initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, margin: "0px 0px -10% 0px" }}
          transition={{ duration: 0.01, delay: retraso + i * 0.035 }}>{c}</motion.span>
      ))}
    </code>
  );
}

export default function ComoFunciona() {
  const [d, setD] = useState<Info | null>(null);
  useEffect(() => { info().then(setD).catch(() => setD({ perfumes: 136213, elegibles: 12281, palabras: 2597, conceptos: 147, notas: 1756 })); }, []);
  const pasos = [
    { icono: <Feather size={30} strokeWidth={1.25} />, titulo: "Te leemos", valor: d?.palabras ?? 0, txt: d ? `palabras agrupadas en ${d.conceptos} conceptos.` : "" },
    { icono: <Droplet size={30} strokeWidth={1.25} />, titulo: "Lo traducimos a notas", valor: d?.notas ?? 0, txt: "notas: cada concepto se convierte en cientos de ellas." },
    { icono: <Filter size={30} strokeWidth={1.25} />, titulo: "Filtramos como embudo", valor: d?.perfumes ?? 0, txt: "perfumes reales. Cada palabra reduce la lista." },
  ];
  const formulas = [
    { f: "∀ nota ∈ perfume: nota ∉ prohibidas", t: "Ningún perfume tiene algo que pediste evitar." },
    { f: "∃ nota ∈ perfume ∩ concepto", t: "Cada cosa que pediste aparece en al menos una nota o acorde." },
    { f: "Resultado = P₁ ∩ P₂ ∩ … ∩ Pₙ", t: "El embudo es una intersección de conjuntos." },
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
          <div className="metodo" id="metodo">
            <span className="etiqueta" style={{ display: "block", marginBottom: 14 }}>Método</span>
            <h2 className="display" style={{ marginBottom: 28 }}><Palabras texto="La lógica detrás de la nariz" /></h2>
            <Linea />
            {formulas.map((x, i) => (
              <div className="formula" key={i}><Teclea texto={x.f} retraso={i * 0.2} /><span>{x.t}</span></div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
