import type { CSSProperties } from "react";
import "../estilos/humo.css";

/** Tonos del humo: vino y rosas que combinan con la paleta del sitio. */
const COLORES = ["#6E1E2E", "#9C4A57", "#4A1220", "#B5646F"];

/** Cada bola de humo nace en el centro, crece y se desvanece mientras se aleja. */
const BOLAS = Array.from({ length: 14 }, (_, i) => {
  const ang = (i * 137.5 * Math.PI) / 180;      // ángulo áureo: reparte las direcciones sin patrón
  const alcance = 26 + (i % 5) * 9;              // cuánto se aleja, en vw
  return {
    t: 460 + (i % 4) * 130,                      // tamaño inicial (px)
    d: 11 + (i % 5) * 1.7,                       // duración de un ciclo (s)
    r: -(i * 0.9),                               // retraso negativo: ya hay humo al abrir la página
    x: Math.round(Math.cos(ang) * alcance * 10) / 10,
    y: Math.round(Math.sin(ang) * alcance * 0.7 * 10) / 10,
    s: 2.4 + (i % 4) * 0.5,                      // cuánto crece
    g: (i % 2 ? 1 : -1) * (14 + (i % 3) * 9),    // giro suave (grados)
    o: 0.22 + (i % 3) * 0.05,                    // densidad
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
