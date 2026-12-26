/** Links enviados e respostas recebidas, em tempo real, para as telas da coordenação. */
import { useSyncExternalStore } from "react";
import type { Convite, RespostaRecebida } from "./formulario";

interface Correio { /** Falso até a primeira leitura, ou se o banco recusar. */ pronto: boolean; negado: boolean; convites: Convite[]; respostas: RespostaRecebida[] }
let atual: Correio = { pronto: false, negado: false, convites: [], respostas: [] };
const ouvintes = new Set<() => void>();
export const publicarCorreio = (m: Partial<Correio>) => { atual = { ...atual, ...m }; ouvintes.forEach((f) => f()); };
export const useCorreio = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => atual);
