/** 30 botellas de perfume dibujadas en SVG: 10 masculinas, 10 femeninas y 10 unisex.
 *  Todas caben en un lienzo de 180 x 230 y comparten el mismo sistema: cuerpo (contorno del vidrio, que también recorta
 *  el líquido), nivel del líquido, tapa y detalles propios. La etiqueta (60 x 62) va centrada en x = 90 y empieza en `ly`. */
export type TipoBotella = "hombre" | "mujer" | "unisex";

export interface Botella {
  g: TipoBotella;
  /** nombre del modelo */
  n: string;
  /** contorno del vidrio */
  cuerpo: string;
  /** altura (y) de la superficie del líquido */
  nivel: number;
  /** altura (y) donde empieza la etiqueta */
  ly: number;
  /** tapa y cuello (SVG); se dibujan detrás del vidrio */
  tapa: string;
  /** detalles sobre el vidrio: facetas, aros, joyas (SVG) */
  extra: string;
}

// colores de las tapas, en la paleta del sitio
const D = "#2B2320", W = "#5A3E2B", G = "#B08D57", ST = "#9AA1A6", V = "#6E1E2E", RG = "#C9967F", PE = "#F1E6DA", TC = "#A0522D", SN = "#8A8176";

// piezas de dibujo: rectángulo, círculo, forma rellena y línea
const r = (x: number, y: number, w: number, h: number, f: string, rx = 0, o = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" opacity="${o}"/>`;
const c = (x: number, y: number, rad: number, f: string, o = 1) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${f}" opacity="${o}"/>`;
const p = (d: string, f: string, o = 1) => `<path d="${d}" fill="${f}" opacity="${o}"/>`;
const l = (d: string, s: string, w = 0.8, o = 0.8) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" opacity="${o}"/>`;

export const BOTELLAS: Botella[] = [];
const add = (g: TipoBotella, n: string, cuerpo: string, nivel: number, ly: number, tapa: string, extra = "") => {
  BOTELLAS.push({ g, n, cuerpo, nivel, ly, tapa, extra });
};

// ---------- HOMBRE: líneas rectas, vidrio pesado, tapas oscuras, de madera o de acero ----------
add("hombre","Bloque","M48 80 H132 V198 Q132 212 118 212 H62 Q48 212 48 198 Z",98,116,
    r(66,28,48,42,D)+r(66,28,48,6,ST,3,.9)+r(76,70,28,10,ST,0,.8))
add("hombre","Cilindro","M56 70 H124 V204 Q124 214 114 214 H66 Q56 214 56 204 Z",92,110,
    r(70,14,40,52,ST)+r(70,14,40,6,"#fff",2,.35)+r(70,60,40,6,D,0,.6)+r(78,66,24,6,D,0,.8))
add("hombre","Facetado","M60 64 H120 L138 84 V192 L120 212 H60 L42 192 V84 Z",96,118,
    p("M66 20 H114 L120 30 V62 H60 V30 Z",D)+r(60,56,60,6,G,0,.85),
    l("M60 64 L66 84 H114 L120 64",G,.7,.7)+l("M60 212 L66 192 H114 L120 212",G,.7,.7))
add("hombre","Decantador","M74 52 H106 V70 L138 92 V204 Q138 214 128 214 H52 Q42 214 42 204 V92 L74 70 Z",104,118,
    r(70,18,40,34,W,3)+r(70,18,40,5,G,2,.9)+r(76,50,28,5,G,0,.8))
add("hombre","Ancla","M58 66 H122 L142 206 Q142 214 134 214 H46 Q38 214 38 206 Z",104,116,
    r(62,24,56,42,W,2)+r(62,24,56,6,G,2,.85)+l("M62 44 H118",G,.6,.6))
add("hombre","Rascacielos","M66 60 H114 V84 H132 V204 Q132 214 122 214 H58 Q48 214 48 204 V84 H66 Z",98,118,
    r(74,14,32,46,D)+r(74,14,32,5,G,2,.9)+r(74,40,32,2,G,0,.7))
add("hombre","Pistón","M52 76 H128 V206 Q128 214 120 214 H60 Q52 214 52 206 Z",94,114,
    r(64,26,52,44,D,2)+r(64,34,52,2,ST,0,.9)+r(64,42,52,2,ST,0,.9)+r(64,50,52,2,ST,0,.9)+r(72,70,36,6,V,0,.9))
add("hombre","Cuña","M50 100 L130 64 V204 Q130 214 120 214 H60 Q50 214 50 204 Z",108,122,
    p("M92 28 H122 V66 L92 80 Z",D)+p("M92 28 H122 V34 H92 Z",G,.85))
add("hombre","Escudo","M48 70 H132 V150 Q132 212 90 214 Q48 212 48 150 Z",88,102,
    r(62,34,56,36,D,2)+r(62,34,56,6,G,2,.9)+c(90,52,5,G,.8))
add("hombre","Barril","M54 72 H126 Q138 100 138 140 Q138 184 126 208 H54 Q42 184 42 140 Q42 100 54 72 Z",96,112,
    r(70,28,40,46,W,3)+r(70,38,40,3,G,0,.85)+r(70,60,40,3,G,0,.85),
    l("M52 90 Q90 98 128 90",G,.6,.5)+l("M44 188 Q90 198 136 188",G,.6,.5))

// ---------- MUJER: curvas, esferas y gotas, tapas en oro rosado, perla y gemas ----------
add("mujer","Ánfora","M78 56 H102 V72 Q140 90 140 140 Q140 206 104 212 H76 Q40 206 40 140 Q40 90 78 72 Z",100,112,
    c(90,36,17,RG)+c(85,30,5,"#fff",.45)+r(76,50,28,8,G,2,.9))
add("mujer","Corazón","M90 216 C20 170 22 94 54 90 C74 86 88 98 90 110 C92 98 106 86 126 90 C158 94 160 170 90 216 Z",112,118,
    r(80,62,20,10,G,2,.9)+c(90,50,12,RG)+c(86,46,4,"#fff",.5))
add("mujer","Gota","M90 60 C90 60 150 130 150 164 C150 198 124 214 90 214 C56 214 30 198 30 164 C30 130 90 60 90 60 Z",118,132,
    p("M90 16 L104 36 L90 62 L76 36 Z",RG)+l("M90 16 V62M76 36 H104",PE,.6,.7))
add("mujer","Perla","M90 86 A62 62 0 1 1 89.9 86 Z",104,118,
    r(78,62,24,26,G,2,.9)+c(90,44,18,PE)+c(84,38,6,"#fff",.6)+l("M72 44 Q90 62 108 44",RG,.7,.7))
add("mujer","Tulipán","M60 70 Q28 80 38 130 Q46 180 76 196 V206 H56 V214 H124 V206 H104 V196 Q134 180 142 130 Q152 80 120 70 Z",86,100,
    r(54,56,72,14,RG,7)+c(90,50,8,G)+c(87,47,2.5,"#fff",.6))
add("mujer","Pétalo","M70 70 H110 V84 Q148 100 140 160 Q134 204 100 212 H74 Q36 204 40 150 Q44 100 70 84 Z",98,110,
    c(90,48,18,RG)+r(74,58,32,14,G,3,.9)+c(84,42,5,"#fff",.5))
add("mujer","Campana","M76 58 H104 V74 Q110 110 146 190 Q152 206 130 212 H50 Q28 206 34 190 Q70 110 76 74 Z",104,128,
    p("M90 16 L108 34 L90 52 L72 34 Z",G)+r(76,48,28,12,RG,2,.9))
add("mujer","Capullo","M90 60 Q132 80 142 130 Q150 190 110 212 H70 Q30 190 38 130 Q48 80 90 60 Z",100,112,
    p("M90 14 Q110 34 90 60 Q70 34 90 14 Z",RG)+l("M90 22 V56",PE,.7,.7))
add("mujer","Óvalo","M90 64 A54 76 0 1 1 89.9 64 Z",98,110,
    r(70,36,40,26,G,12)+c(90,26,9,RG)+c(87,23,3,"#fff",.6))
add("mujer","Joya","M60 72 H120 Q148 72 148 98 V184 Q148 212 120 212 H60 Q32 212 32 184 V98 Q32 72 60 72 Z",96,112,
    r(80,56,20,18,G,2)+c(90,42,15,V)+c(85,37,5,"#fff",.5),
    c(52,92,4,G,.9)+c(52,92,1.6,"#fff",.7))

// ---------- UNISEX: formas geométricas y orgánicas neutras (laboratorio, botica, piedra) ----------
add("unisex","Matraz","M76 56 H104 V100 L142 196 Q146 212 128 212 H52 Q34 212 38 196 L76 100 Z",124,146,
    r(74,36,32,22,W,3)+r(74,36,32,4,"#fff",2,.2))
add("unisex","Cubo","M44 84 H136 V200 Q136 212 124 212 H56 Q44 212 44 200 Z",100,116,
    r(76,52,28,32,G,2)+r(70,44,40,10,D,3),
    l("M52 92 H128 V192 Q128 204 118 204 H62 Q52 204 52 192 Z","#fff",1,.6))
add("unisex","Guijarro","M60 80 Q100 56 128 84 Q150 108 142 160 Q136 210 94 212 Q46 214 38 164 Q32 110 60 80 Z",100,112,
    r(80,32,28,34,SN,10)+r(80,32,28,5,"#fff",3,.3))
add("unisex","Cápsula","M52 100 Q52 62 90 62 Q128 62 128 100 V176 Q128 214 90 214 Q52 214 52 176 Z",92,112,
    r(70,36,40,28,ST,14)+l("M74 50 H106","#fff",1,.8))
add("unisex","Triángulo","M70 70 H110 L148 208 Q150 214 142 214 H38 Q30 214 32 208 Z",108,138,
    p("M74 30 H106 L112 38 V70 H68 V38 Z",G)+r(68,64,44,6,D,0,.8))
add("unisex","Prisma","M90 62 L140 90 V188 L90 214 L40 188 V90 Z",96,126,
    p("M66 28 H114 L122 38 V62 H58 V38 Z",D)+r(58,56,64,6,ST,0,.85),
    l("M40 90 L90 116 L140 90",PE,.8,.6)+l("M90 116 V214",PE,.8,.6))
add("unisex","Botica","M72 52 H108 V76 Q142 84 142 112 V200 Q142 212 130 212 H50 Q38 212 38 200 V112 Q38 84 72 76 Z",100,118,
    r(66,26,48,28,D,3)+r(66,34,48,1.6,ST,0,.8)+r(66,40,48,1.6,ST,0,.8)+r(66,46,48,1.6,ST,0,.8))
add("unisex","Atomizador","M52 96 H128 V204 Q128 214 118 214 H62 Q52 214 52 204 Z",116,126,
    r(76,84,28,12,ST,2)+r(86,50,8,34,ST)+p("M78 40 H108 Q112 40 112 46 V52 H78 Z",D),
    l("M96 100 V200",ST,.8,.5))
add("unisex","Ondas","M70 66 H110 V84 Q138 100 128 130 Q120 160 136 186 Q142 212 112 212 H68 Q38 212 44 186 Q60 160 52 130 Q42 100 70 84 Z",100,124,
    c(90,46,18,TC)+r(76,56,28,12,G,2,.8)+c(85,40,5,"#fff",.35))
add("unisex","Huevo","M90 64 C130 64 146 120 146 156 C146 196 122 214 90 214 C58 214 34 196 34 156 C34 120 50 64 90 64 Z",104,116,
    r(80,54,20,12,G,2)+r(58,38,64,18,TC,9)+l("M66 47 H114",PE,.8,.9))

let ultima = -1;

/** Elige al azar una botella del tipo que corresponde al perfume (hombre, mujer o unisex), sin repetir la anterior. */
export function elegirBotella(genero: string): Botella {
  const delTipo = BOTELLAS.filter((b) => b.g === genero);
  const lista = delTipo.length ? delTipo : BOTELLAS;
  let i = Math.floor(Math.random() * lista.length);
  if (lista.length > 1 && BOTELLAS.indexOf(lista[i]) === ultima) i = (i + 1) % lista.length;
  const b = lista[i];
  ultima = BOTELLAS.indexOf(b);
  return b;
}
