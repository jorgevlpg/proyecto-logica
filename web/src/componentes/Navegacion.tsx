import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { irA } from "../lib/scroll";
import { lujo } from "../lib/movimiento";

const ENLACES = [
  { id: "como", texto: "Cómo funciona" },
  { id: "metodo", texto: "Método" },
  { id: "equipo", texto: "Equipo" },
];

export default function Navegacion({ alBuscar }: { alBuscar: () => void }) {
  const [fondo, setFondo] = useState(false);
  const [oculta, setOculta] = useState(false);
  const [menu, setMenu] = useState(false);
  const [activo, setActivo] = useState("");
  const ultimo = useRef(0);

  useEffect(() => {
    const g = () => {
      const y = window.scrollY;
      const d = window.scrollY - ultimo.current;
      setFondo(y > 40);
      if (y < 120) setOculta(false); else if (d > 6) setOculta(true); else if (d < -6) setOculta(false);
      ultimo.current = y;
    };
    window.addEventListener("scroll", g, { passive: true });
    return () => window.removeEventListener("scroll", g);
  }, []);

  useEffect(() => {
    const obs = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) setActivo(e.target.id); });
    }, { rootMargin: "-40% 0px -50% 0px" });
    ENLACES.forEach((l) => { const el = document.getElementById(l.id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, []);

  const ir = (id: string) => { setMenu(false); setTimeout(() => irA("#" + id), 50); };

  return (
    <>
      <motion.nav className={"nav" + (fondo ? " fondo" : "") + (oculta && !menu ? " oculta" : "")}
        initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: lujo, delay: 0.1 }}>
        <div className="contenedor nav-fila">
          <button className="marca" onClick={() => irA(0)} aria-label="Aromatica, inicio">
            <span className="monograma">A</span><span className="etiqueta">Aromatica</span>
          </button>
          <div className="nav-enlaces">
            {ENLACES.map((l) => (
              <button key={l.id} className="etiqueta enlace" onClick={() => ir(l.id)}>
                {l.texto}
                {activo === l.id && <motion.span className="subrayado" layoutId="subr" transition={{ type: "spring", stiffness: 300, damping: 30 }} />}
              </button>
            ))}
            <button className="btn pequeno" onClick={alBuscar}>Buscar</button>
          </div>
          <button className="hamb" aria-label="Abrir menú" onClick={() => setMenu(true)}><Menu size={26} strokeWidth={1.25} /></button>
        </div>
      </motion.nav>
      <AnimatePresence>
        {menu && (
          <motion.div className="menu-movil" initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.6, ease: lujo }}>
            <button className="cerrar" aria-label="Cerrar menú" onClick={() => setMenu(false)}><X size={28} strokeWidth={1.25} /></button>
            {[...ENLACES, { id: "buscar", texto: "Buscar" }].map((l, i) => (
              <motion.button key={l.id} className="grande" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + i * 0.07, duration: 0.7, ease: lujo }}
                onClick={() => (l.id === "buscar" ? (setMenu(false), alBuscar()) : ir(l.id))}>{l.texto}</motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
