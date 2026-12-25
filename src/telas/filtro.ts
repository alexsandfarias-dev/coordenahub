import { useSyncExternalStore } from "react";
import { SEM_FILTRO, type FiltroRelatorio, type Visao } from "../relatorio";
import type { Turno } from "../tipos";

/** Estado de tela que sobrevive à troca de página e permite abrir uma tela já filtrada. */
function memoria<T>(inicio: T) {
  let atual = inicio;
  const ouvintes = new Set<() => void>();
  return {
    mudar: (m: Partial<T>) => { atual = { ...atual, ...m }; ouvintes.forEach((o) => o()); },
    usar: () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => atual),
  };
}
export interface Filtro { curso: string; turno: Turno; ver: "turmas" | "professores" }
const quadro = memoria<Filtro>({ curso: "", turno: "N", ver: "turmas" });
export const filtrar = quadro.mudar, useFiltro = quadro.usar;
export function irPara(f: Partial<Filtro>, turma?: string) {
  filtrar({ ver: "turmas", ...f });
  location.hash = "distribuicao";
  if (turma) setTimeout(() => document.getElementById(`turma-${turma}`)?.scrollIntoView({ block: "center" }), 80);
}

const relatorio = memoria<{ visao: Visao; f: FiltroRelatorio }>({ visao: "professor", f: SEM_FILTRO });
export const mudarRelatorio = relatorio.mudar, useRelatorio = relatorio.usar;
export function abrirRelatorio(visao: Visao, f: Partial<FiltroRelatorio> = {}) { mudarRelatorio({ visao, f: { ...SEM_FILTRO, ...f } }); location.hash = "relatorios"; }

export type Pendencia = "" | "disciplina" | "disponibilidade" | "limite" | "acima";
const professores = memoria<{ mostrar: Pendencia }>({ mostrar: "" });
export const mostrarProfessores = (mostrar: Pendencia) => professores.mudar({ mostrar }), useProfessores = professores.usar;
