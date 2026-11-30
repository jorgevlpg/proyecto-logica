import Lenis from "lenis";

let lenis: Lenis | null = null;
const reducida = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function iniciarScroll() {
  if (reducida()) return () => {};
  lenis = new Lenis({ duration: 1.1 });
  let id = 0;
  const raf = (t: number) => { lenis?.raf(t); id = requestAnimationFrame(raf); };
  id = requestAnimationFrame(raf);
  return () => { cancelAnimationFrame(id); lenis?.destroy(); lenis = null; };
}

export function irA(destino: string | number, offset = -72) {
  const el = typeof destino === "string" ? document.querySelector<HTMLElement>(destino) : null;
  if (lenis) {
    lenis.scrollTo(typeof destino === "number" ? destino : el ?? 0, { offset: typeof destino === "number" ? 0 : offset, duration: 1.4 });
  } else {
    const y = typeof destino === "number" ? destino : (el ? el.getBoundingClientRect().top + window.scrollY + offset : 0);
    window.scrollTo({ top: y, behavior: reducida() ? "auto" : "smooth" });
  }
}
