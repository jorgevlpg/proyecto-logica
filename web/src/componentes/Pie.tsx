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
        <p className="peq">Lógica Matemática y Matemáticas Discretas · Ingeniería en Inteligencia Artificial · Universidad Iberoamericana.
          Datos de perfumes: Fragrantica. Sin inteligencia artificial ni servicios externos: solo un diccionario y una base de datos interna.</p>
      </div>
    </footer>
  );
}
