/* Ejecuta el MISMO codigo Python del proyecto dentro del navegador (Pyodide / WebAssembly).
   No hay servidor ni APIs: el diccionario y la base de datos se descargan con la pagina. */
importScripts("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js");

const ARCHIVOS = ["nariz_diccionario.py", "recomendador.py", "puente.py", "buscador.py", "diccionario.json",
                  "acordes_estilo.json", "info.json", "perfumes_web.db"];
let puente = null;

async function iniciar() {
  const py = await loadPyodide();
  await py.loadPackage("sqlite3");
  py.FS.mkdirTree("/app");
  await Promise.all(ARCHIVOS.map(async (f) => {
    const r = await fetch(f);
    if (!r.ok) throw new Error("No se pudo descargar " + f);
    py.FS.writeFile("/app/" + f, new Uint8Array(await r.arrayBuffer()));
  }));
  py.runPython("import os, sys\nos.chdir('/app')\nsys.path.insert(0, '/app')\nimport puente");
  puente = py.pyimport("puente");
  postMessage({ tipo: "listo" });
}

const inicio = iniciar().catch((e) => postMessage({ tipo: "error", mensaje: String(e) }));

onmessage = async (e) => {
  const { id, op, args } = e.data;
  try {
    await inicio;
    if (!puente) throw new Error("El motor no pudo iniciar");
    const fn = { recomendar: puente.recomendar_json, interpretar: puente.interpretar_json, info: puente.info_json,
                 buscar: puente.buscar_json, ficha: puente.ficha_json }[op];
    postMessage({ tipo: "resp", id, datos: JSON.parse(fn(...args)) });
  } catch (err) {
    postMessage({ tipo: "resp", id, error: String(err) });
  }
};
