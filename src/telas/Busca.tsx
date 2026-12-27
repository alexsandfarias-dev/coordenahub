import { useEffect, useMemo, useRef, useState } from "react";
import { useLoja } from "../loja";
import { chave, codigoTurma, semAcento } from "../regras";
import { TURNOS } from "../tipos";
import { TODOS, abrirRelatorio, irPara } from "./filtro";

interface Achado { id: string; nome: string; sub: string; ir: () => void }
/** Um campo para chegar a qualquer professor, turma ou disciplina. */
export function Busca({ abrirProfessor, fechar }: { abrirProfessor: (id: string) => void; fechar: () => void }) {
  const { dados } = useLoja();
  const [texto, setTexto] = useState("");
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  const tudo = useMemo((): { nome: string; itens: Achado[] }[] => {
    const cursos = new Map(dados.cursos.map((c) => [c.id, c])), discs = new Map<string, { nome: string; siglas: Set<string> }>();
    for (const x of dados.disciplinas) { const k = chave(x.nome), g = discs.get(k) ?? { nome: x.nome, siglas: new Set() }; g.siglas.add(cursos.get(x.cursoId)?.sigla ?? ""); discs.set(k, g); }
    return [
      { nome: "Professores", itens: dados.professores.map((p) => ({ id: p.id, nome: p.nome, sub: "", ir: () => abrirProfessor(p.id) })) },
      { nome: "Turmas", itens: dados.turmas.map((t) => ({ id: t.id, nome: codigoTurma(dados, t), sub: `${cursos.get(t.cursoId)?.nome}, ${t.periodo}º período, ${TURNOS.find((x) => x.id === t.turno)!.nome.toLowerCase()}`, ir: () => irPara({ curso: t.cursoId, turno: t.turno }, t.id) })) },
      { nome: "Disciplinas", itens: [...discs].map(([k, g]) => ({ id: k, nome: g.nome, sub: [...g.siglas].join(", "), ir: () => abrirRelatorio("disciplina", { disciplina: k, curso: TODOS }) })) },
    ];
  }, [dados]);
  const palavras = semAcento(texto).split(/\s+/).filter(Boolean);
  const grupos = palavras.length ? tudo.map((g) => ({ ...g, itens: g.itens.filter((i) => { const t = semAcento(`${i.nome} ${i.sub}`); return palavras.every((p) => t.includes(p)); }).sort((a, b) => a.nome.localeCompare(b.nome)).slice(0, 6) })).filter((g) => g.itens.length) : [];
  const andar = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const l = [...ref.current!.querySelectorAll<HTMLElement>("input, li button")], i = l.indexOf(document.activeElement as HTMLElement);
    e.preventDefault(); l[Math.min(l.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
  };
  const ir = (a: Achado) => { fechar(); a.ir(); };
  return (
    <dialog ref={ref} aria-label="Buscar" onKeyDown={andar} onCancel={(e) => { e.preventDefault(); fechar(); }} onMouseDown={(e) => { if (e.target === ref.current) fechar(); }} className="mx-auto mt-[8dvh] mb-auto w-[min(600px,calc(100vw-24px))] rounded-2xl bg-fundo p-0 backdrop:bg-black/50">
      <form className="flex gap-2 p-3" onSubmit={(e) => { e.preventDefault(); if (grupos[0]) ir(grupos[0].itens[0]); }}>
        <input type="search" autoFocus className="campo min-h-12 text-lg" placeholder="Professor, turma ou disciplina" aria-label="Buscar professor, turma ou disciplina" autoComplete="off" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <button type="button" className="botao min-h-12" onClick={fechar}>Fechar</button></form>
      {palavras.length > 0 && <div aria-live="polite" className="max-h-[65dvh] overflow-y-auto px-3 pb-3">{grupos.length ? grupos.map((g) => (
        <section key={g.nome}><h2 className="px-3 pt-3 pb-1 text-sm text-suave">{g.nome}</h2><ul>{g.itens.map((i) => <li key={i.id}><button type="button" onClick={() => ir(i)} className="min-h-11 w-full rounded-lg px-3 py-2 text-left hover:bg-plano focus:bg-plano"><span className="font-medium">{i.nome}</span>{i.sub && <span className="ml-2 text-sm text-suave">{i.sub}</span>}</button></li>)}</ul></section>))
        : <p className="px-3 py-4 text-sm text-suave">Nada encontrado com “{texto.trim()}”.</p>}</div>}
    </dialog>
  );
}
