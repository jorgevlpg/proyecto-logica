import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "motion/react";
import { recomendar, type Para, type Resultado } from "./lib/api";
import { irA } from "./lib/scroll";
import Atmosfera from "./componentes/Atmosfera";
import IntroMarca from "./componentes/IntroMarca";
import Navegacion from "./componentes/Navegacion";
import Hero from "./componentes/Hero";
import Destilando from "./componentes/Destilando";
import Recapitulacion from "./componentes/Recapitulacion";
import Embudo from "./componentes/Embudo";
import TarjetaPrincipal from "./componentes/TarjetaPrincipal";
import PorQueEncaja from "./componentes/PorQueEncaja";
import Alternativas from "./componentes/Alternativas";
import ComoFunciona from "./componentes/ComoFunciona";
import Vacio from "./componentes/Vacio";
import Pie from "./componentes/Pie";
import DiagramaVivo from "./componentes/DiagramaVivo";
import BuscadorPerfume from "./componentes/BuscadorPerfume";
import { publicar } from "./lib/vivo";

type Fase = "inicio" | "cargando" | "resultado" | "error";
const MIN_DESTILADO = 1800;

export default function App() {
  const [fase, setFase] = useState<Fase>("inicio");
  const [datos, setDatos] = useState<Resultado | null>(null);
  const [previo, setPrevio] = useState<Resultado | null>(null);
  const [para, setPara] = useState<Para | null>(null);
  const paraRef = useRef<Para | null>(null);
  paraRef.current = para;
  useEffect(() => { publicar({ fase, resultado: datos ?? previo, para }); }, [fase, datos, previo, para]);
  const [sel, setSel] = useState(0);
  const [error, setError] = useState("");
  const [buscando, setBuscando] = useState(false);
  const caja = useRef<{ enfocar: () => void; escribir: (t: string) => void } | null>(null);

  const enviar = useCallback(async (texto: string) => {
    setFase("cargando"); setDatos(null); setPrevio(null); setSel(0);
    setTimeout(() => irA("#resultados", 0), 80);
    const espera = new Promise((r) => setTimeout(r, MIN_DESTILADO));
    try {
      const [res] = await Promise.all([recomendar(texto, paraRef.current).then((r) => { setPrevio(r); return r; }), espera]);
      setDatos(res); setFase("resultado");
      // ir directo a la recomendación en cuanto exista en pantalla
      let intentos = 0;
      const buscar = setInterval(() => {
        const el = document.getElementById("recomendacion");
        if (el || ++intentos > 30) {
          clearInterval(buscar);
          setTimeout(() => irA(el ? "#recomendacion" : "#resultados", el ? -8 : 0), 120);
        }
      }, 100);
    } catch (e) {
      await espera;
      setError(e instanceof Error ? e.message : "Error"); setFase("error");
    }
  }, []);

  const buscar = () => setBuscando(true);
  const otro = () => { irA(0); setTimeout(() => caja.current?.enfocar(), 900); };
  const sugerido = (t: string) => { irA(0); caja.current?.escribir(t); setTimeout(() => enviar(t), 500); };

  const recs = datos?.recomendaciones ?? [];
  const principal = recs[sel];
  const otras = recs.map((p, i) => ({ p, i })).filter((x) => x.i !== sel);

  return (
    <MotionConfig reducedMotion="user">
      <Atmosfera />
      <DiagramaVivo />
      <BuscadorPerfume abierto={buscando} alCerrar={() => setBuscando(false)} />
      <IntroMarca />
      <Navegacion alBuscar={buscar} />
      <main>
        <Hero enviar={enviar} ocupado={fase === "cargando"} valorRef={caja} para={para} setPara={setPara} />
        <AnimatePresence mode="wait">
          {fase === "cargando" && (
            <motion.div key="c" exit={{ opacity: 0 }} transition={{ duration: 0.4 }}><Destilando datos={previo} /></motion.div>
          )}
          {fase === "error" && (
            <motion.div key="e"><Vacio mensaje={"No pude conectar con el servidor (" + error + "). ¿Está corriendo python web/servidor.py?"} alElegir={sugerido} /></motion.div>
          )}
          {fase === "resultado" && datos && (
            <motion.div key="r" id="resultados" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
              {!principal ? (
                <Vacio mensaje={datos.mensaje ?? "Prueba con lugares, momentos, sensaciones o ingredientes."} alElegir={sugerido} />
              ) : (
                <LayoutGroup>
                  <Recapitulacion r={datos} />
                  <Embudo r={datos} />
                  <TarjetaPrincipal p={principal} />
                  <PorQueEncaja p={principal} />
                  <Alternativas lista={otras} alElegir={(i) => { setSel(i); irA("#recomendacion"); }} />
                  <div className="cierre contenedor">
                    <button className="btn solido" onClick={otro}>Contar otro recuerdo</button>
                  </div>
                </LayoutGroup>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <ComoFunciona />
      </main>
      <Pie />
    </MotionConfig>
  );
}
