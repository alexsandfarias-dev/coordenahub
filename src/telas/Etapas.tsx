import type { ReactNode } from "react";
import type { Passo } from "../meus";

export interface Etapa { id: Passo; nome: string; texto: string; acao: string; ir: () => void; pronta: boolean; /** Pode ser aberta agora, mesmo sem ser a atual. */ aberta: boolean }
/** O que cada etapa é, quando não há número a mostrar. */
const RESUMO: Record<Passo, string> = { cadastro: "As disciplinas que cada professor leciona.", preencher: "Três cenários para comparar, com professor e dia em todas as aulas.", conflitos: "Professor, turma ou sala em dois lugares ao mesmo tempo.", escolher: "Quem vai dar uma disciplina que não está no cadastro dele." };

/** As etapas, com a atual em destaque. O botão é sempre o da etapa atual e não sai do lugar. */
export function Etapas({ etapas, atual, extra, semDono, escolherDonos }: { etapas: Etapa[]; atual: Passo; extra?: ReactNode; /** Disciplinas que ninguém leciona, pelo cadastro. */ semDono: number; escolherDonos: () => void }) {
  const agora = etapas.findIndex((e) => e.id === atual), etapa = etapas[agora];
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3"><h2 className="titulo-cartao mr-auto">Etapas do planejamento</h2>
        {extra}<button type="button" data-guia="acao-etapa" className="botao botao-forte" onClick={etapa.ir}>{etapa.acao}</button></div>
      <ol className="-mx-3 mt-3 -mb-3 grid lg:grid-cols-4">{etapas.map((e, i) => { const eAtual = i === agora; return (
        <li key={e.id} aria-current={eAtual ? "step" : undefined} data-guia={eAtual ? "etapa-atual" : undefined} className={`group/etapa relative flex gap-4 self-start rounded-xl px-3 py-2 lg:block lg:py-3 ${eAtual ? "bg-plano" : ""}`}>
          <span aria-hidden className={`absolute top-[46px] -bottom-1.5 left-[27px] w-0.5 rounded-sm group-last/etapa:hidden lg:top-[27px] lg:right-[-4px] lg:bottom-auto lg:left-[54px] lg:h-0.5 lg:w-auto ${e.pronta ? "bg-principal" : "bg-linha"}`} />
          <span aria-hidden className={`relative grid size-8 shrink-0 place-items-center rounded-full text-sm font-medium ${eAtual ? "bg-principal text-na-principal" : e.pronta ? "bg-principal-claro text-na-principal-claro" : "bg-fundo text-suave shadow-[inset_0_0_0_2px_var(--borda-botao)]"}`}>{e.pronta ? "✓" : i + 1}</span>
          <div className="min-w-0 lg:mt-3 lg:pr-3"><div className="flex flex-wrap items-center gap-x-3">{!eAtual && e.aberta ? <button type="button" className="elo text-left text-lg leading-snug font-medium" onClick={e.ir}>{e.nome}</button> : <h3 className="titulo-cartao">{e.nome}</h3>}{eAtual && <span className="selo bg-aviso text-na-aviso">Agora</span>}{e.pronta && <span className="sr-only">Concluída</span>}</div>
            <p className="mt-1 text-sm leading-snug text-suave">{eAtual || e.aberta ? e.texto : RESUMO[e.id]}</p>
            {e.id === "escolher" && semDono > 0 && <p className="mt-2 text-sm">{semDono === 1 ? "1 disciplina" : `${semDono} disciplinas`} sem professor no cadastro · <button type="button" className="elo min-h-6 font-medium" onClick={escolherDonos}>Escolher agora</button></p>}</div></li>); })}</ol>
    </>
  );
}
