import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "motion/react";
import "../estilos/hojas.css";

/** Colores de otoño: ocres, naranjas quemados, óxidos y el vino del sitio. */
const COLORES = ["#C58B2A", "#C4622D", "#9C3D1F", "#D9A441", "#7A4B2A", "#8E2B2B", "#6E1E2E"];

const MAPLE = "M50 6L58 24L72 18L67 38L92 34L80 52L94 66L68 64L58 78L52 92L52 98L48 98L48 92L42 78L32 64L6 66L20 52L8 34L33 38L28 18L42 24Z";
const OVAL = "M50 4C82 24 88 62 50 94C12 62 18 24 50 4Z";
const REDONDA = "M50 6C74 10 92 32 86 56C80 78 62 92 50 96C38 92 20 78 14 56C8 32 26 10 50 6Z";
const VENAS = [
  "M50 98V16M50 60L30 48M50 60L70 48M50 42L36 32M50 42L64 32",
  "M50 100V10M50 70L72 52M50 70L28 52M50 46L68 32M50 46L32 32",
  "M50 100V14M50 72L74 56M50 72L26 56M50 48L72 34M50 48L28 34",
];

interface Hoja {
  id: number; forma: number; color: string; t: number; y0: number; dy: number;
  x0: string; x1: string; d: number; p: number; sw: number; g: number; r0: number; w: number;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const dec = (n: number) => Math.round(n * 10) / 10;

/** Una hoja nueva con trayectoria propia: lado de salida, altura, velocidad, vaivén y aleteo al azar. */
function nueva(id: number, espera: number): Hoja {
  const dir = Math.random() < 0.5 ? 1 : -1;
  return {
    id, forma: Math.floor(Math.random() * 3), color: COLORES[Math.floor(Math.random() * COLORES.length)],
    t: Math.round(rnd(22, 54)), y0: Math.round(rnd(6, 80)), dy: Math.round(rnd(-150, 230)),
    x0: dir === 1 ? "-90px" : "calc(100vw + 90px)", x1: dir === 1 ? "calc(100vw + 90px)" : "-90px",
    d: dec(rnd(9, 18)), p: dec(rnd(1.8, 3.6)), sw: Math.round(rnd(14, 46)), g: Math.round(rnd(18, 48)),
    r0: Math.round(rnd(0, 360)), w: dec(espera),
  };
}

function Forma({ k, color }: { k: number; color: string }) {
  return (
    <>
      <path d={k === 0 ? MAPLE : k === 1 ? OVAL : REDONDA} fill={color} stroke={color} strokeWidth="3" strokeLinejoin="round" />
      <path d={VENAS[k]} fill="none" stroke="rgba(59,42,32,.38)" strokeWidth="1.6" strokeLinecap="round" />
    </>
  );
}

/** Hojas de otoño que cruzan el inicio de un lado al otro, a destiempo y con trayectorias distintas. */
export default function Hojas() {
  const reducida = useReducedMotion();
  const [hojas, setHojas] = useState<Hoja[]>([]);
  const contador = useRef(0);

  useEffect(() => {
    if (reducida) return;
    let vivo = true;
    let timer = 0;
    const lanzar = () => {
      if (!vivo) return;
      if (!document.hidden) {
        // a veces sopla una ráfaga y salen 2 o 3 hojas juntas
        const n = Math.random() < 0.18 ? 2 + Math.floor(Math.random() * 2) : 1;
        const lote = Array.from({ length: n }, (_, i) => nueva(contador.current++, i * rnd(0.2, 0.9)));
        setHojas((hs) => (hs.length >= 8 ? hs : [...hs, ...lote].slice(0, 8)));
      }
      timer = window.setTimeout(lanzar, rnd(900, 3200));
    };
    timer = window.setTimeout(lanzar, 500);
    return () => { vivo = false; window.clearTimeout(timer); };
  }, [reducida]);

  if (reducida) return null;
  return (
    <div className="hojas" aria-hidden>
      {hojas.map((h) => (
        <div key={h.id} className="hoja"
          style={{
            "--y0": h.y0 + "%", "--dy": h.dy + "px", "--x0": h.x0, "--x1": h.x1, "--d": h.d + "s", "--p": h.p + "s",
            "--sw": h.sw + "px", "--g": h.g + "deg", "--r0": h.r0 + "deg", "--w": h.w + "s",
          } as CSSProperties}
          onAnimationEnd={(e) => { if (e.animationName === "hoja-x") setHojas((hs) => hs.filter((x) => x.id !== h.id)); }}>
          <div className="hoja-v">
            <svg viewBox="0 0 100 100" width={h.t} height={h.t}><Forma k={h.forma} color={h.color} /></svg>
          </div>
        </div>
      ))}
    </div>
  );
}
