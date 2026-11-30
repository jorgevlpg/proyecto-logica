// Copia el codigo Python y el diccionario de ../diccionario a publico_estatico/ (el sitio los descarga en el navegador).
// Se ejecuta solo antes de "npm run dev" y "npm run build".
import { copyFileSync, mkdirSync } from "node:fs";

mkdirSync("publico_estatico", { recursive: true });
for (const f of ["nariz_diccionario.py", "recomendador.py", "diccionario.json"]) {
  copyFileSync("../diccionario/" + f, "publico_estatico/" + f);
}
console.log("Python y diccionario sincronizados.");
