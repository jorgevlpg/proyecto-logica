export const suave = [0.22, 1, 0.36, 1] as const;
export const lujo = [0.16, 1, 0.3, 1] as const;
export const resorte = { type: "spring", stiffness: 120, damping: 20, mass: 0.9 } as const;

/** Aparición estándar al entrar en pantalla (se usa con whileInView). */
export const aparece = (retraso = 0) => ({
  initial: { opacity: 0, y: 24, filter: "blur(6px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, margin: "0px 0px -10% 0px" },
  transition: { duration: 0.8, ease: suave, delay: retraso },
});

export const formato = (n: number) => Math.round(n).toLocaleString("es-MX").replace(/,/g, " ");
