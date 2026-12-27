import { useEffect, useRef, useState } from "react";

export interface ItemMenu { nome: string; /** Uma linha, para quem não conhece. */ texto?: string; ir: () => void; /** Não há o que fazer agora. */ parado?: boolean; perigo?: boolean }
/** Ações menos usadas, atrás de um botão. Fecha ao escolher, ao clicar fora ou com Esc. */
export function Menu({ rotulo, itens, guia }: { rotulo: string; itens: ItemMenu[]; guia?: string }) {
  const [aberto, setAberto] = useState(false), ref = useRef<HTMLDivElement>(null), botao = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => { if (!ref.current!.contains(e.target as Node)) setAberto(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") { setAberto(false); botao.current!.focus(); } };
    addEventListener("pointerdown", fora); addEventListener("keydown", tecla);
    return () => { removeEventListener("pointerdown", fora); removeEventListener("keydown", tecla); };
  }, [aberto]);
  return (
    <div ref={ref} className="relative" onBlur={(e) => { if (e.relatedTarget && !ref.current!.contains(e.relatedTarget as Node)) setAberto(false); }}>
      <button ref={botao} type="button" data-guia={guia} className="botao aria-expanded:border-principal" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>{rotulo}<svg viewBox="0 0 24 24" className={`size-5 transition-transform motion-reduce:transition-none ${aberto ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg></button>
      {aberto && <ul className="absolute left-0 z-20 mt-2 w-[min(320px,calc(100vw-32px))] rounded-xl border border-linha bg-fundo p-1.5 shadow-[0_12px_32px_rgb(10_12_25/0.18)] sm:right-0 sm:left-auto">{itens.map((i) => (
        <li key={i.nome} className={i.perigo ? "mt-1.5 border-t border-linha pt-1.5" : ""}><button type="button" disabled={i.parado} onClick={() => { setAberto(false); i.ir(); }} className="min-h-11 w-full rounded-lg px-3 py-2 text-left hover:bg-plano disabled:opacity-50"><span className={`block leading-snug font-semibold ${i.perigo ? "text-erro" : ""}`}>{i.nome}</span>{i.texto && <span className="block text-base leading-snug text-suave">{i.texto}</span>}</button></li>))}</ul>}
    </div>
  );
}
