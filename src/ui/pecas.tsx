import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/** Painel lateral no computador, folha inferior no celular. */
export function Gaveta({ titulo, sub, fechar: sair, mudou = false, larga = false, children }: { /** Para comparar lado a lado. */ larga?: boolean; titulo: string; sub?: ReactNode; fechar: () => void; /** Há algo digitado e não salvo: pergunta antes de fechar. */ mudou?: boolean; children: ReactNode }) {
  const [perguntar, setPerguntar] = useState(false), fechar = () => (mudou ? setPerguntar(true) : sair());
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} className={`gaveta ${larga ? "gaveta-larga" : ""}`} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); fechar(); }} onMouseDown={(e) => { if (e.target === ref.current) fechar(); }}>
      <div className="flex max-h-[inherit] min-h-full flex-col overflow-y-auto sm:h-full" >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-fundo px-5 pt-5 pb-3">
          <div className="min-w-0"><h2 id={id} className="text-xl leading-tight font-semibold">{titulo}</h2>{sub && <p className="mt-1 text-suave">{sub}</p>}</div>
          <button type="button" className="botao -mt-1 shrink-0" onClick={fechar}>Fechar</button>
        </header>
        <div className="px-5 pb-8">{children}</div>
      </div>
      {perguntar && <Pergunta titulo="Sair sem salvar?" texto="O que você mudou nesta ficha será perdido." acao="Sair sem salvar" cancelar="Continuar editando" fechar={() => setPerguntar(false)} confirmar={sair} />}
    </dialog>
  );
}

export function Barra({ valor, total, alem = false, meta = false, fina = false, rotulo }: { valor: number; total: number; alem?: boolean; /** Fica verde ao completar. */ meta?: boolean; fina?: boolean; /** Com nome, o leitor de tela anuncia o andamento; sem ele, o texto ao lado já diz. */ rotulo?: string }) {
  const p = total ? Math.min(100, (valor / total) * 100) : 0;
  const leitura = rotulo ? { role: "progressbar", "aria-label": rotulo, "aria-valuemin": 0, "aria-valuemax": total, "aria-valuenow": valor } as const : { "aria-hidden": true } as const;
  return <div className={`${fina ? "h-1" : "h-2"} overflow-hidden rounded-sm bg-trilho`} {...leitura}><div className={`h-full rounded-sm ${alem ? "bg-erro" : meta && p === 100 ? "bg-certo" : "bg-principal"}`} style={{ width: `${p}%` }} /></div>;
}

export function Opcoes<T extends string>({ rotulo, valor, opcoes, mudar, className = "" }: { rotulo: string; valor: T; opcoes: { id: T; nome: string }[]; mudar: (v: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={rotulo} className={`inline-flex rounded-lg bg-plano p-1 ${className}`}>
      {opcoes.map((o) => (
        <button key={o.id} type="button" aria-pressed={valor === o.id} onClick={() => mudar(o.id)} className={`min-h-9 rounded-md px-4 font-medium ${valor === o.id ? "bg-principal-claro text-na-principal-claro ring-1 ring-principal/45" : "hover:bg-cartao"}`}>{o.nome}</button>
      ))}
    </div>
  );
}

/** Confirmação para o que apaga ou substitui. O foco começa em Cancelar. */
export function Pergunta({ titulo, texto, acao, cancelar = "Cancelar", confirmar, fechar }: { titulo: string; texto: string; acao: string; cancelar?: string; confirmar: () => void; fechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); e.stopPropagation(); fechar(); }} className="m-auto w-[min(440px,calc(100vw-32px))] rounded-2xl bg-fundo p-6 backdrop:bg-black/50">
      <h2 id={id} className="text-xl font-semibold">{titulo}</h2><p className="mt-2 mb-6">{texto}</p>
      <div className="flex flex-wrap justify-end gap-3"><button type="button" autoFocus className="botao" onClick={fechar}>{cancelar}</button><button type="button" className="botao border-erro text-erro" onClick={() => { fechar(); confirmar(); }}>{acao}</button></div>
    </dialog>
  );
}

/** Título da tela, o que se faz nela e as ações principais. */
export function Cabecalho({ titulo, sub, children }: { titulo: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-end gap-x-6 gap-y-4"><div className="mr-auto min-w-0"><h1 className="text-3xl leading-tight font-semibold">{titulo}</h1>{sub && <p className="mt-1 max-w-[70ch] text-suave print:hidden">{sub}</p>}</div>{children && <div className="flex flex-wrap items-center gap-3 print:hidden">{children}</div>}</div>;
}

/** O mesmo desenho do ícone da aba. */
export const Marca = () => <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden><rect width="32" height="32" rx="8" fill="#3b4aa0" /><path d="M7 8h8v7H7zM17 17h8v7h-8z" fill="#ffcf40" /><path d="M17 8h8v7h-8zM7 17h8v7H7z" fill="#fff" /></svg>;
