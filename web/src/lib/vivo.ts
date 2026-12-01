import { useSyncExternalStore } from "react";
import type { Entendido, Resultado } from "./api";

export type Fase = "inicio" | "cargando" | "resultado" | "error";

/** Lo que muestra el diagrama de flujo en vivo. */
export interface EstadoVivo {
  fase: Fase;
  texto: string;
  entendido: Entendido[];
  no: string[];
  avisos: string[];
  para: string | null;
  resultado: Resultado | null;
}

let estado: EstadoVivo = { fase: "inicio", texto: "", entendido: [], no: [], avisos: [], para: null, resultado: null };
const oyentes = new Set<() => void>();

/** Publica un cambio parcial; el diagrama se actualiza solo. */
export function publicar(parcial: Partial<EstadoVivo>) {
  estado = { ...estado, ...parcial };
  oyentes.forEach((f) => f());
}

const suscribir = (f: () => void) => {
  oyentes.add(f);
  return () => { oyentes.delete(f); };
};
const leer = () => estado;

export function useVivo(): EstadoVivo {
  return useSyncExternalStore(suscribir, leer);
}
