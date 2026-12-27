import { useSyncExternalStore } from "react";
import { SEM_FILTRO, type FiltroRelatorio, type Visao } from "../relatorio";
import type { Casa, Turno } from "../tipos";

/** Estado de tela que sobrevive à troca de página e permite abrir uma tela já filtrada. */
function memoria<T>(inicio: T) {
  let atual = inicio;
  const ouvintes = new Set<() => void>();
  return {
    mudar: (m: Partial<T> | ((a: T) => Partial<T>)) => { const n = typeof m === "function" ? m(atual) : m; if (n === atual) return; atual = { ...atual, ...n }; ouvintes.forEach((o) => o()); },
    usar: () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => atual),
  };
}
export interface Filtro { curso: string; turno: Turno; ver: "turmas" | "professores" | "salas" }
/** Cursos abertos no Painel: continuam abertos ao voltar de outra tela. */
const painel = memoria<{ abertos: string[] }>({ abertos: [] });
export const useAbertos = () => painel.usar().abertos;
export const abrirCurso = (id: string, sim: boolean) => painel.mudar((m) => (m.abertos.includes(id) === sim ? m : { abertos: sim ? [...m.abertos, id] : m.abertos.filter((x) => x !== id) }));
const quadro = memoria<Filtro>({ curso: "", turno: "N", ver: "turmas" });
export const filtrar = quadro.mudar, useFiltro = quadro.usar;
export function irPara(f: Partial<Filtro>, turma?: string) {
  filtrar({ ver: "turmas", ...f });
  location.hash = "distribuicao";
  if (turma) setTimeout(() => document.getElementById(`turma-${turma}`)?.scrollIntoView({ block: "center" }), 80);
}

/** Nos relatórios, curso vazio quer dizer "meus cursos"; este valor abre para todos. */
export const TODOS = "todos";
const relatorio = memoria<{ f: FiltroRelatorio }>({ f: SEM_FILTRO });
export const mudarRelatorio = relatorio.mudar, useRelatorio = relatorio.usar;
export function abrirRelatorio(visao: Visao, f: Partial<FiltroRelatorio> = {}) { mudarRelatorio({ f: { ...SEM_FILTRO, ...f } }); location.hash = `relatorios/${visao}`; }
/** O relatório aberto está no endereço: Voltar do navegador leva à escolha. */
const ouvirEndereco = (f: () => void) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); };
export const useParteDoEndereco = () => useSyncExternalStore(ouvirEndereco, () => location.hash.split("/")[1] ?? "");

export interface Rascunho { limite: string; disponibilidade: Casa[] }
export type Pendencia = "" | "disciplina" | "disponibilidade" | "acima";
const professores = memoria<{ mostrar: Pendencia; tabela: boolean; envios: boolean; /** Quadros de horários: null fechado, vazio a lista, ou o professor. */ quadros: string | null; /** Edições da tabela ainda não salvas. */ rascunho: Record<string, Rascunho> }>({ mostrar: "", tabela: false, envios: false, quadros: null, rascunho: {} });
export const mostrarProfessores = (mostrar: Pendencia) => professores.mudar({ mostrar }), useProfessores = professores.usar;
export const verQuadros = (quadros: string | null) => professores.mudar({ quadros });
export const verEnvios = (envios: boolean) => professores.mudar({ envios });
export const verTabela = (tabela: boolean) => professores.mudar({ tabela }), rascunhar = (rascunho: Record<string, Rascunho>) => professores.mudar({ rascunho });

/** Professor escolhido para cada disciplina sem dono, antes de distribuir. */
const donos = memoria<{ m: Record<string, string> }>({ m: {} });
export const useDonos = () => donos.usar().m, limparDonos = () => donos.mudar({ m: {} });
export const escolherDono = (chave: string, professorId: string) => donos.mudar((x) => ({ m: { ...x.m, [chave]: professorId } }));

/** Um lugar da tela para iluminar, pedido em Como usar. */
export interface Destaque { onde: string; titulo: string; texto: string }
const ajuda = memoria<{ d: Destaque | null }>({ d: null });
export const pedirAjuda = (d: Destaque | null) => ajuda.mudar({ d }), useAjuda = () => ajuda.usar().d;
