import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import { lujo } from "../lib/movimiento";

export default function Frasco({ c1, c2, marca, nombre, afinidad }: { c1: string; c2: string; marca: string; nombre: string; afinidad: number }) {
  const id = useId().replace(/:/g, "");
  const reducida = useReducedMotion();
  const cuerpo = "M44 74 Q44 62 56 62 H124 Q136 62 136 74 V196 Q136 212 120 212 H60 Q44 212 44 196 Z";
  const nivel = 92; // y de la superficie del líquido (cuando está lleno)
  return (
    <svg viewBox="0 0 180 230" width="150" height="190" role="img" aria-label={`Frasco ilustrado de ${nombre}`} style={{ flex: "none" }}>
      <defs>
        <clipPath id={"c" + id}><path d={cuerpo} /></clipPath>
        <linearGradient id={"l" + id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} /></linearGradient>
        <linearGradient id={"b" + id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      {/* tapón */}
      <rect x="68" y="14" width="44" height="40" rx="3" fill="#5A3E2B" />
      <rect x="68" y="14" width="44" height="6" rx="3" fill="#B08D57" opacity=".85" />
      <rect x="78" y="54" width="24" height="10" fill="#B08D57" opacity=".8" />
      <path d={cuerpo} fill="#fff" fillOpacity=".7" />
      <g clipPath={`url(#c${id})`}>
        <motion.g initial={reducida ? false : { y: 150 }} animate={{ y: 0 }} transition={{ duration: 1.4, ease: lujo, delay: 0.3 }}>
          <rect x="40" y={nivel} width="100" height="130" fill={`url(#l${id})`} />
          <motion.path d={`M30 ${nivel} q15 -7 30 0 t30 0 t30 0 t30 0 V${nivel + 14} H30 Z`} fill={`url(#l${id})`}
            animate={reducida ? undefined : { x: [0, -30, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} />
        </motion.g>
        <motion.rect x="-40" y="50" width="26" height="180" fill={`url(#b${id})`} transform="skewX(-14)"
          initial={reducida ? false : { x: 0 }} animate={{ x: 260 }} transition={{ duration: 1.6, ease: lujo, delay: 0.8 }} />
      </g>
      <path d={cuerpo} fill="none" stroke="#3B2A20" strokeWidth="1.2" />
      {/* etiqueta */}
      <rect x="60" y="120" width="60" height="62" rx="1" fill="#FBF8F3" stroke="#E3D5C1" strokeWidth=".8" />
      <text x="90" y="136" textAnchor="middle" fontFamily="Jost, sans-serif" fontWeight="500" fontSize="5.2" letterSpacing=".6" fill="#3B2A20">{marca.toUpperCase().slice(0, 18)}</text>
      <line x1="72" y1="141" x2="108" y2="141" stroke="#B08D57" strokeWidth=".6" />
      <text x="90" y="156" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontStyle="italic" fontSize="9" fill="#6E1E2E">{nombre.length > 16 ? nombre.slice(0, 15) + "…" : nombre}</text>
      <text x="90" y="174" textAnchor="middle" fontFamily="Jost, sans-serif" fontSize="4.6" letterSpacing=".5" fill="#755E4D">AFINIDAD {Math.round(afinidad * 100)} %</text>
    </svg>
  );
}
