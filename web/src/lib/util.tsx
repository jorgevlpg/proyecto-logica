import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useInView, useReducedMotion } from "motion/react";
import { suave } from "./movimiento";
import { formato } from "./movimiento";

/** Número que rueda de 0 (o del valor anterior) al valor. */
export function Contador({ valor, duracion = 0.9, retraso = 0, decimales = 0, className, sufijo = "", enVista = true }:
  { valor: number; duracion?: number; retraso?: number; decimales?: number; className?: string; sufijo?: string; enVista?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visto = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reducida = useReducedMotion();
  const previo = useRef(0);
  const txt = (v: number) => (decimales ? v.toFixed(decimales) : formato(v)) + sufijo;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducida || (enVista && !visto)) { if (reducida) el.textContent = txt(valor); return; }
    const c = animate(previo.current, valor, {
      duration: duracion, delay: retraso, ease: suave,
      onUpdate: (v) => { el.textContent = txt(v); },
      onComplete: () => { previo.current = valor; },
    });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor, visto, reducida]);
  return <span ref={ref} className={"num " + (className ?? "")}>{txt(reducida || !enVista ? valor : 0)}</span>;
}

/** Título palabra por palabra, de borroso a nítido. */
export function Palabras({ texto, className, retraso = 0, enVista = true, paso = 0.07 }:
  { texto: string; className?: string; retraso?: number; enVista?: boolean; paso?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visto = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const activo = enVista ? visto : true;
  return (
    <span ref={ref} className={className} aria-label={texto}>
      {texto.split(" ").map((p, i) => (
        <span key={i} className="palabra" aria-hidden>
          <motion.span
            initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
            animate={activo ? { opacity: 1, y: 0, filter: "blur(0px)" } : undefined}
            transition={{ duration: 0.8, ease: suave, delay: retraso + i * paso }}
          >{p}</motion.span>{i < texto.split(" ").length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}

/** Texto con tooltip al pasar el cursor o enfocar. */
export function Tip({ texto, children }: { texto: string; children: ReactNode }) {
  const [ver, setVer] = useState(false);
  return (
    <span className="tip-wrap" onMouseEnter={() => setVer(true)} onMouseLeave={() => setVer(false)} onFocus={() => setVer(true)} onBlur={() => setVer(false)} tabIndex={0}>
      {children}
      {ver && <motion.span className="tip" role="tooltip" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>{texto}</motion.span>}
    </span>
  );
}

export function Linea({ retraso = 0, className = "" }: { retraso?: number; className?: string }) {
  return (
    <motion.div className={"linea-laton " + className} initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }}
      viewport={{ once: true, margin: "0px 0px -5% 0px" }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: retraso }} />
  );
}

/** Quita acentos para comparar. */
export const sinAcentos = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
