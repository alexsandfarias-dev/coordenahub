import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Passo } from "../meus";

export interface Etapa { id: Passo; nome: string; texto: string; acao: string; ir: () => void; pronta: boolean; /** Pode ser aberta agora, mesmo sem ser a atual. */ aberta: boolean }
const TEMPO = 3600;
/** O que cada etapa é, quando não há número a mostrar. */
const RESUMO: Record<Passo, string> = { cadastro: "As disciplinas que cada professor leciona.", preencher: "Três cenários para comparar, com professor e dia em todas as aulas.", conflitos: "Professor, turma ou sala em dois lugares ao mesmo tempo.", escolher: "Quem vai dar uma disciplina que não está no cadastro dele." };

/** As etapas, com um destaque que as percorre. O botão é sempre o da etapa atual e não sai do lugar. */
export function Etapas({ etapas, atual, extra }: { etapas: Etapa[]; atual: Passo; extra?: ReactNode }) {
  const agora = etapas.findIndex((e) => e.id === atual), etapa = etapas[agora];
  const [foco, setFoco] = useState(agora);
  const [parado, setParado] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [sobre, setSobre] = useState(false);
  const [faixa, setFaixa] = useState<{ x: number; y: number; l: number; a: number } | null>(null);
  const lista = useRef<HTMLOListElement>(null), anda = !parado && !sobre;
  useEffect(() => setFoco(agora), [agora]);
  // Recomeça a contagem a cada troca. Não anda com a aba escondida nem com uma janela aberta por cima.
  useEffect(() => {
    if (!anda) return;
    const t = setInterval(() => { if (!document.hidden && !document.querySelector("dialog[open]")) setFoco((f) => (f + 1) % etapas.length); }, TEMPO);
    return () => clearInterval(t);
  }, [anda, foco, etapas.length]);
  useLayoutEffect(() => {
    const medir = () => { const li = lista.current?.children[foco] as HTMLElement | undefined; if (li) setFaixa({ x: li.offsetLeft, y: li.offsetTop, l: li.offsetWidth, a: li.offsetHeight }); };
    medir();
    const o = new ResizeObserver(medir); o.observe(lista.current!);
    return () => o.disconnect();
  }, [foco]);
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-y-3" onPointerEnter={(e) => { if (e.pointerType === "mouse") setSobre(true); }} onPointerLeave={() => setSobre(false)} onFocus={(e) => { if (e.target.matches(":focus-visible")) setSobre(true); }} onBlur={() => setSobre(false)}>
      <div className="flex items-center gap-1"><h2 className="text-xl font-semibold">Etapas do planejamento</h2>
        <button type="button" className="ml-auto grid size-11 place-items-center rounded-lg text-suave hover:bg-plano hover:text-tinta lg:ml-0" onClick={() => setParado(!parado)} aria-label={parado ? "Continuar a animação das etapas" : "Pausar a animação das etapas"}>
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden><path d={parado ? "M8 5.5v13l11-6.5z" : "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"} /></svg></button></div>
      <div className="relative -mx-3 lg:order-last lg:col-span-2">
        {faixa && <span aria-hidden className="absolute top-0 left-0 rounded-xl bg-plano motion-safe:transition-[transform,height,width] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.3,.9,.4,1)]" style={{ transform: `translate(${faixa.x}px, ${faixa.y}px)`, width: faixa.l, height: faixa.a }} />}
        <ol ref={lista} className="relative grid lg:grid-cols-4">{etapas.map((e, i) => { const eAtual = i === agora, focada = i === foco; return (
          <li key={e.id} aria-current={eAtual ? "step" : undefined} data-guia={eAtual ? "etapa-atual" : undefined} className="group/etapa relative flex gap-4 px-3 py-2.5 lg:block lg:py-3">
            <span aria-hidden className={`absolute top-[46px] -bottom-1.5 left-[27px] w-0.5 rounded group-last/etapa:hidden lg:top-[27px] lg:right-[-4px] lg:bottom-auto lg:left-[54px] lg:h-0.5 lg:w-auto ${e.pronta ? "bg-noite dark:bg-manha" : "bg-linha"}`} />
            <span aria-hidden className={`relative grid size-8 shrink-0 place-items-center rounded-full text-base font-semibold motion-safe:transition-transform motion-safe:duration-300 ${focada ? "motion-safe:scale-110" : ""} ${eAtual ? "bg-manha text-na-manha" : e.pronta ? "bg-noite text-na-noite" : "bg-fundo text-suave shadow-[inset_0_0_0_2px_var(--linha)]"}`}>{e.pronta ? "✓" : i + 1}
              {focada && anda && <svg key={foco} viewBox="0 0 40 40" className="anel absolute -inset-1 -rotate-90" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="20" cy="20" r="18.5" pathLength="1" style={{ animationDuration: `${TEMPO}ms` }} /></svg>}</span>
            <div className="min-w-0 lg:mt-3 lg:pr-3"><div className="flex flex-wrap items-center gap-x-2.5">{!eAtual && e.aberta ? <button type="button" className="elo text-left leading-snug font-medium" onClick={e.ir}>{e.nome}</button> : <h3 className={`leading-snug ${eAtual ? "font-semibold" : "font-semibold"}`}>{e.nome}</h3>}{eAtual && <span className="rounded-md bg-manha px-2 text-sm font-semibold text-na-manha">Agora</span>}{e.pronta && <span className="sr-only">Concluída</span>}</div>
              <p className="mt-0.5 text-base leading-snug text-suave">{eAtual || e.aberta ? e.texto : RESUMO[e.id]}</p></div></li>); })}</ol></div>
      <div className="mt-4 grid gap-x-6 gap-y-1 border-t border-linha pt-4 lg:mt-0 lg:flex lg:flex-row-reverse lg:items-center lg:border-0 lg:pt-0"><button type="button" data-guia="acao-etapa" className="min-h-12 rounded-lg bg-manha px-6 font-medium text-na-manha hover:brightness-105" onClick={etapa.ir}>{etapa.acao}</button>{extra}</div>
    </div>
  );
}
