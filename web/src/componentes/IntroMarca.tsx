import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { lujo, suave } from "../lib/movimiento";

const TEXTO = "Aromatica";

export default function IntroMarca() {
  const [ver, setVer] = useState(() => {
    try { return !sessionStorage.getItem("intro") && !window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return true; }
  });
  const [sube, setSube] = useState(false);
  const cerrar = () => { try { sessionStorage.setItem("intro", "1"); } catch { /* sin storage */ } setVer(false); };
  useEffect(() => {
    if (!ver) return;
    document.body.style.overflow = "hidden";
    const t1 = setTimeout(() => setSube(true), 1600);
    const t2 = setTimeout(cerrar, 2800);
    const tecla = () => cerrar();
    window.addEventListener("keydown", tecla);
    return () => { clearTimeout(t1); clearTimeout(t2); window.removeEventListener("keydown", tecla); document.body.style.overflow = ""; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ver]);
  return (
    <AnimatePresence>
      {ver && (
        <motion.div className="intro" onClick={cerrar} exit={{ y: "-100%" }} transition={{ duration: 0.55, ease: lujo }} role="presentation">
          <div className="intro-marca">
            <div className="display" aria-label={TEXTO}>
              {TEXTO.split("").map((c, i) => (
                <motion.span key={i} aria-hidden style={{ display: "inline-block", whiteSpace: "pre" }}
                  initial={{ opacity: 0, filter: "blur(8px)", y: 10 }} animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                  transition={{ duration: 0.6, ease: suave, delay: 0.15 + i * 0.04 }}>{c}</motion.span>
              ))}
            </div>
            <motion.div className="linea-laton" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.9, ease: lujo, delay: 0.8 }} />
          </div>
          <motion.div className="cortina" initial={{ y: "100%" }} animate={{ y: sube ? 0 : "100%" }} transition={{ duration: 0.55, ease: lujo }} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
