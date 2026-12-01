import type { CSSProperties } from "react";
import "../estilos/humo.css";

/** Tonos del humo: dorados y champán cálidos. Son claros para que las letras oscuras resalten y combinan con las hojas de otoño. */
const COLORES = ["#D9A441", "#E8B96F", "#CC8E45", "#EFCB98"];

/** Cada columna de humo nace en el centro, crece poco y viaja lejos mientras se desvanece. */
const BOLAS = Array.from({ length: 12 }, (_, i) => {
  const ang = (i * 137.5 * Math.PI) / 180;      // ángulo áureo: reparte las direcciones sin patrón
  const alcance = 34 + (i % 4) * 8;              // cuánto viaja, en vw
  return {
    t: 280 + (i % 4) * 70,                       // tamaño inicial (px)
    d: 9 + (i % 5) * 1.4,                        // duración de un ciclo (s)
    r: -(i * 1.2),                               // retraso negativo escalonado: fases distintas desde el primer segundo
    x: Math.round(Math.cos(ang) * alcance * 10) / 10,
    y: Math.round(Math.sin(ang) * alcance * 0.62 * 10) / 10,
    s: 1.7 + (i % 3) * 0.35,                     // cuánto crece
    g: (i % 2 ? 1 : -1) * (16 + (i % 3) * 10),   // giro suave (grados)
    o: 0.34 + (i % 3) * 0.05,                     // densidad
    c: COLORES[i % COLORES.length],
  };
});

/** Humo espeso de difusor: sale del centro del inicio y se expande hacia afuera en tonos vino. */
export default function Humo() {
  return (
    <div className="humo" aria-hidden>
      {BOLAS.map((b, i) => (
        <i key={i} style={{
          "--t": b.t + "px", "--d": b.d + "s", "--r": b.r + "s", "--x": b.x + "vw", "--y": b.y + "vh",
          "--s": b.s, "--g": b.g + "deg", "--o": b.o, "--c": b.c,
        } as CSSProperties} />
      ))}
    </div>
  );
}
