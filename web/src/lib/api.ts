export interface Entendido {
  palabra: string; concepto: string; etiqueta: string; peso: number; negado: boolean; corregida: boolean;
}
export interface Acorde {
  acorde: string; es: string; valor: number; color: string; texto: string; responde_a: string[];
}
export interface NotaP { nota: string; es: string; responde_a: string[] }
export interface Explicacion {
  etiqueta: string; ajuste: number; cumple: boolean; notas: string[];
  acordes: { es: string; valor: number }[]; genero?: string;
}
export interface Perfume {
  id: number; nombre: string; marca: string; anio: number | null; genero: string; rating: number; votos: number;
  url: string; puntaje: number; afinidad: number; cobertura: number; cumple: number; pedidos: number;
  acordes: Acorde[];
  piramide: { salida: NotaP[]; corazon: NotaP[]; fondo: NotaP[]; plana: NotaP[] };
  explicacion: Explicacion[];
}
export interface Resultado {
  texto: string; entendido: Entendido[]; no_reconocidas: string[]; avisos: string[]; mensaje: string | null;
  elegibles: number; embudo: { etiqueta: string; cuenta: number }[]; recomendaciones: Perfume[];
}
export interface Info { perfumes: number; elegibles: number; palabras: number; conceptos: number; notas: number }

export type Para = "hombre" | "mujer" | "unisex";

// ---- modo estatico (GitHub Pages): el mismo Python corre en el navegador con Pyodide ----
import { publicar, registrar } from "./vivo";

const ESTATICO = import.meta.env.VITE_ESTATICO === "1";
let worker: Worker | null = null;
let sigId = 1;
const pendientes = new Map<number, { ok: (d: unknown) => void; mal: (e: Error) => void; op: string; t0: number }>();
const resumenArgs = (a: unknown[]) => { const s = JSON.stringify(a); return s.length > 90 ? s.slice(0, 89) + "…" : s; };
let listoOk: () => void = () => {};
let listoMal: (e: Error) => void = () => {};
export const motorListo: Promise<void> = new Promise((ok, mal) => { listoOk = ok; listoMal = mal; });
motorListo.catch(() => {});

export function iniciarMotor() {
  if (!ESTATICO || worker) return;
  worker = new Worker("./pyodide-worker.js");
  registrar({ tipo: "boot", texto: "new Worker(\"./pyodide-worker.js\")" });
  worker.onmessage = (e: MessageEvent) => {
    const m = e.data;
    if (m.tipo === "listo") {
      listoOk();
      publicar({ motor: "listo", motorMs: m.ms ?? null });
      registrar({ tipo: "boot", texto: "motor listo", ms: m.ms });
    } else if (m.tipo === "log") registrar({ tipo: "boot", texto: m.texto, ms: m.ms });
    else if (m.tipo === "error") {
      listoMal(new Error(m.mensaje));
      publicar({ motor: "error" });
      registrar({ tipo: "error", texto: String(m.mensaje) });
    }
    else if (m.tipo === "resp") {
      const p = pendientes.get(m.id);
      pendientes.delete(m.id);
      if (p) {
        registrar({ tipo: m.error ? "error" : "resp", id: m.id, op: p.op, texto: m.error ? String(m.error) : "", ms: m.ms, bytes: m.bytes,
          rtt: Math.round((performance.now() - p.t0) * 10) / 10 });
        if (m.error) p.mal(new Error(m.error)); else p.ok(m.datos);
      }
    }
  };
  worker.onerror = () => listoMal(new Error("No se pudo iniciar el motor"));
}

function llamar<T>(op: string, ...args: unknown[]): Promise<T> {
  iniciarMotor();
  return new Promise<T>((ok, mal) => {
    const id = sigId++;
    pendientes.set(id, { ok: ok as (d: unknown) => void, mal, op, t0: performance.now() });
    registrar({ tipo: "cmd", id, op, texto: resumenArgs(args) });
    worker!.postMessage({ id, op, args });
  });
}

export async function recomendar(texto: string, para?: Para | null): Promise<Resultado> {
  if (ESTATICO) return llamar<Resultado>("recomendar", texto, para ?? "");
  const r = await fetch("/api/recomendar", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ texto, n: 5, para: para ?? null }),
  });
  if (!r.ok) throw new Error("El servidor no respondió");
  return r.json();
}
export async function interpretar(texto: string, signal?: AbortSignal) {
  if (ESTATICO) {
    const d = await llamar<{ entendido: Entendido[]; no_reconocidas: string[]; avisos: string[] }>("interpretar", texto);
    if (signal?.aborted) throw new Error("cancelado");
    return d;
  }
  const r = await fetch("/api/interpretar?texto=" + encodeURIComponent(texto), { signal });
  if (!r.ok) throw new Error("error");
  return (await r.json()) as { entendido: Entendido[]; no_reconocidas: string[]; avisos: string[] };
}
export async function info(): Promise<Info> {
  if (ESTATICO) return llamar<Info>("info");
  const r = await fetch("/api/info");
  return r.json();
}

// ---- buscador de una fragancia por nombre o marca (toda la biblioteca publicada) ----
export interface Resumen { id: number; nombre: string; marca: string; anio: number | null; genero: string; rating: number; votos: number }
export interface Similar extends Resumen { similitud: number; acordes: Acorde[] }
export interface Ficha extends Resumen { url: string; acordes: Acorde[]; piramide: Perfume["piramide"]; similares: Similar[] }

export async function buscarPerfumes(texto: string): Promise<Resumen[]> {
  if (!ESTATICO) throw new Error("La búsqueda necesita el motor del navegador");
  return llamar<Resumen[]>("buscar", texto);
}
export async function fichaPerfume(id: number): Promise<Ficha | null> {
  if (!ESTATICO) throw new Error("La búsqueda necesita el motor del navegador");
  return llamar<Ficha | null>("ficha", id);
}
