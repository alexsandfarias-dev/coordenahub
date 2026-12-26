import { useEffect, useId, useRef, type ReactNode } from "react";

/** Painel lateral no computador, folha inferior no celular. */
export function Gaveta({ titulo, sub, fechar, children }: { titulo: string; sub?: ReactNode; fechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} className="gaveta" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); fechar(); }} onMouseDown={(e) => { if (e.target === ref.current) fechar(); }}>
      <div className="flex max-h-[inherit] min-h-full flex-col overflow-y-auto sm:h-full" >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-fundo px-5 pt-5 pb-3">
          <div className="min-w-0"><h2 id={id} className="text-xl leading-tight font-bold">{titulo}</h2>{sub && <p className="mt-1 text-suave">{sub}</p>}</div>
          <button type="button" className="botao -mt-1 shrink-0" onClick={fechar}>Fechar</button>
        </header>
        <div className="px-5 pb-8">{children}</div>
      </div>
    </dialog>
  );
}

export function Barra({ valor, total, alem = false, meta = false }: { valor: number; total: number; alem?: boolean; /** Fica verde ao completar. */ meta?: boolean }) {
  const p = total ? Math.min(100, (valor / total) * 100) : 0;
  return <div className="h-2.5 overflow-hidden rounded-full bg-plano" aria-hidden><div className={`h-full rounded-full ${alem ? "bg-erro" : meta && p === 100 ? "bg-certo" : "bg-noite dark:bg-manha"}`} style={{ width: `${p}%` }} /></div>;
}

export function Opcoes<T extends string>({ rotulo, valor, opcoes, mudar, className = "" }: { rotulo: string; valor: T; opcoes: { id: T; nome: string }[]; mudar: (v: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={rotulo} className={`inline-flex rounded-lg bg-black/10 p-1 dark:bg-white/10 ${className}`}>
      {opcoes.map((o) => (
        <button key={o.id} type="button" aria-pressed={valor === o.id} onClick={() => mudar(o.id)} className={`min-h-10 rounded-md px-4 font-semibold ${valor === o.id ? "bg-cartao text-tinta" : ""}`}>{o.nome}</button>
      ))}
    </div>
  );
}

/** Confirmação para o que apaga ou substitui. O foco começa em Cancelar. */
export function Pergunta({ titulo, texto, acao, confirmar, fechar }: { titulo: string; texto: string; acao: string; confirmar: () => void; fechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); e.stopPropagation(); fechar(); }} className="m-auto w-[min(440px,calc(100vw-32px))] rounded-2xl bg-fundo p-6 backdrop:bg-black/50">
      <h2 id={id} className="text-xl font-bold">{titulo}</h2><p className="mt-2 mb-6">{texto}</p>
      <div className="flex flex-wrap justify-end gap-3"><button type="button" autoFocus className="botao" onClick={fechar}>Cancelar</button><button type="button" className="botao border-erro text-erro" onClick={() => { fechar(); confirmar(); }}>{acao}</button></div>
    </dialog>
  );
}
