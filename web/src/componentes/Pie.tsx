import { Linea, Palabras } from "../lib/util";

export default function Pie() {
  return (
    <footer className="pie" id="equipo">
      <div className="contenedor">
        <Linea />
        <div className="display"><Palabras texto="Aromatica" /></div>
        <div className="eq etiqueta" style={{ color: "var(--marfil)" }}>
          <span>Jorge Velázquez de León</span><span>Gabriel Attie</span><span>Nathan Marcos</span>
        </div>
      </div>
    </footer>
  );
}
