import { useSyncExternalStore } from "react";
import type { Entendido, Resultado } from "./api";

export type Fase = "inicio" | "cargando" | "resultado" | "error";
export type EstadoMotor = "iniciando" | "listo" | "error";
export type TipoEvento = "cmd" | "resp" | "boot" | "error";

/** Una línea del registro del motor (comando enviado, respuesta, arranque o error). */
export interface EventoMotor {
  n: number;
  t: number;          // ms desde que cargó la página
  tipo: TipoEvento;
  op?: string;
  id?: number;
  texto: string;
  ms?: number;        // duración medida dentro del worker
  bytes?: number;     // tamaño del JSON que devolvió Python
  rtt?: number;       // ida y vuelta medida en la página
}

/** Lo que muestra el diagrama de flujo en vivo. */
export interface EstadoVivo {
  fase: Fase;
  texto: string;
  entendido: Entendido[];
  no: string[];
  avisos: string[];
  para: string | null;
  resultado: Resultado | null;
  motor: EstadoMotor;
  motorMs: number | null;
  eventos: EventoMotor[];
}

let estado: EstadoVivo = {
  fase: "inicio", texto: "", entendido: [], no: [], avisos: [], para: null, resultado: null,
  motor: "iniciando", motorMs: null, eventos: [],
};
let contador = 0;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());

/** Publica un cambio parcial; el diagrama se actualiza solo. */
export function publicar(parcial: Partial<EstadoVivo>) {
  estado = { ...estado, ...parcial };
  avisar();
}

/** Agrega una línea al registro del motor (se conservan las últimas 300). */
export function registrar(e: Omit<EventoMotor, "n" | "t">) {
  contador += 1;
  const ev: EventoMotor = { ...e, n: contador, t: Math.round(performance.now()) };
  estado = { ...estado, eventos: [...estado.eventos, ev].slice(-300) };
  avisar();
}

export function limpiarEventos() {
  estado = { ...estado, eventos: [] };
  avisar();
}

const suscribir = (f: () => void) => {
  oyentes.add(f);
  return () => { oyentes.delete(f); };
};
const leer = () => estado;

export function useVivo(): EstadoVivo {
  return useSyncExternalStore(suscribir, leer);
}
