/* Ejecuta el MISMO codigo Python del proyecto dentro del navegador (Pyodide / WebAssembly).
   No hay servidor ni APIs: el diccionario y la base de datos se descargan con la pagina. */
importScripts("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js");

const ARCHIVOS = ["nariz_diccionario.py", "recomendador.py", "puente.py", "buscador.py", "diccionario.json",
                  "acordes_estilo.json", "info.json", "perfumes_web.db"];
let puente = null;
const T0 = performance.now();
const log = (texto, ms) => postMessage({ tipo: "log", texto, ms: ms === undefined ? undefined : Math.round(ms) });

async function iniciar() {
  let t = performance.now();
  const py = await loadPyodide();
  log("loadPyodide()  # runtime WebAssembly 0.26.4", performance.now() - t);
  t = performance.now();
  await py.loadPackage("sqlite3");
  log('loadPackage("sqlite3")', performance.now() - t);
  py.FS.mkdirTree("/app");
  t = performance.now();
  let bytes = 0;
  await Promise.all(ARCHIVOS.map(async (f) => {
    const r = await fetch(f);
    if (!r.ok) throw new Error("No se pudo descargar " + f);
    const datos = new Uint8Array(await r.arrayBuffer());
    bytes += datos.length;
    py.FS.writeFile("/app/" + f, datos);
  }));
  log("fetch + FS.writeFile x" + ARCHIVOS.length + " archivos  # " + (bytes / 1e6).toFixed(1) + " MB", performance.now() - t);
  t = performance.now();
  py.runPython("import os, sys\nos.chdir('/app')\nsys.path.insert(0, '/app')\nimport puente");
  log("import puente  # Recomendador(perfumes_web.db) + diccionario.json", performance.now() - t);
  puente = py.pyimport("puente");
  postMessage({ tipo: "listo", ms: Math.round(performance.now() - T0) });
}

const inicio = iniciar().catch((e) => postMessage({ tipo: "error", mensaje: String(e) }));

onmessage = async (e) => {
  const { id, op, args } = e.data;
  try {
    await inicio;
    if (!puente) throw new Error("El motor no pudo iniciar");
    const fn = { recomendar: puente.recomendar_json, interpretar: puente.interpretar_json, info: puente.info_json,
                 buscar: puente.buscar_json, ficha: puente.ficha_json }[op];
    const t = performance.now();
    const crudo = fn(...args);
    const datos = JSON.parse(crudo);
    postMessage({ tipo: "resp", id, datos, ms: Math.round((performance.now() - t) * 10) / 10, bytes: crudo.length });
  } catch (err) {
    postMessage({ tipo: "resp", id, error: String(err) });
  }
};
