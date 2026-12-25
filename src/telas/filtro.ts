import { useSyncExternalStore } from "react";
import type { Turno } from "../tipos";

/** O que o quadro está mostrando. Fica fora da tela para o Painel poder abrir já filtrado. */
export interface Filtro { curso: string; turno: Turno; ver: "turmas" | "professores" }
let atual: Filtro = { curso: "", turno: "N", ver: "turmas" };
const ouvintes = new Set<() => void>();
export const filtrar = (f: Partial<Filtro>) => { atual = { ...atual, ...f }; ouvintes.forEach((o) => o()); };
export const useFiltro = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => atual);
export function irPara(f: Partial<Filtro>) { filtrar({ ver: "turmas", ...f }); location.hash = "distribuicao"; }
