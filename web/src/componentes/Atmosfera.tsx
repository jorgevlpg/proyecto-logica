import { useEffect } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { iniciarScroll } from "../lib/scroll";

export default function Atmosfera() {
  const x = useMotionValue(-600), y = useMotionValue(-600);
  const sx = useSpring(x, { stiffness: 60, damping: 20 }), sy = useSpring(y, { stiffness: 60, damping: 20 });
  useEffect(() => iniciarScroll(), []);
  useEffect(() => {
    const mover = (e: PointerEvent) => { x.set(e.clientX); y.set(e.clientY); };
    window.addEventListener("pointermove", mover, { passive: true });
    return () => window.removeEventListener("pointermove", mover);
  }, [x, y]);
  return (
    <>
      <motion.div className="resplandor" style={{ x: sx, y: sy }} aria-hidden />
      <div className="grano" aria-hidden />
    </>
  );
}
