import { useMemo, useState } from "react";
import { ehExemplo, inicial } from "../exemplo";
import { mudar, useLoja } from "../loja";
import { analisar, horas } from "../regras";
import { Barra } from "../ui/pecas";
import { FichaAula } from "./FichaAula";
import { FichaProfessor } from "./Professores";
import { irPara } from "./filtro";

export function Painel() {
  const { dados } = useLoja();
  const an = useMemo(() => analisar(dados), [dados]);
  const [aula, setAula] = useState<string | null>(null);
  const [prof, setProf] = useState<string | null>(null);
  const feitas = an.aulas.filter((a) => a.prof).length, total = an.aulas.length;
  const cargas = dados.professores.map((p) => ({ p, c: an.cargas.get(p.id)! })).sort((a, b) => b.c.horas - a.c.horas);
  const maior = Math.max(1, ...cargas.map((x) => Math.max(x.c.horas, x.p.limite ?? 0)));
  if (!total) return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 md:px-8"><h1 className="text-3xl font-bold">Nada para distribuir ainda</h1>
      <p className="mt-2 max-w-prose text-suave">Cadastre um curso com suas disciplinas e crie a primeira turma. As aulas dela aparecem no quadro.</p><a className="botao botao-forte mt-5" href="#cursos">Cadastrar curso</a></div>
  );
  return (
    <>
      <section className="bg-noite text-na-noite"><div className="mx-auto grid max-w-[1360px] gap-8 px-4 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:px-8 md:py-11">
        <div className="flex flex-col items-start"><h1 className="text-4xl leading-[1.05] font-bold md:text-5xl">{total - feitas ? `Faltam ${total - feitas} aulas sem professor` : "Todas as aulas têm professor"}</h1>
          <p className="mt-3 text-lg">{feitas} de {total} já foram distribuídas.</p>
          <button type="button" className="mt-6 min-h-12 rounded-lg bg-manha px-6 text-lg font-bold text-na-manha hover:brightness-105" onClick={() => irPara({})}>{total - feitas ? "Continuar a distribuição" : "Ver o quadro"}</button></div>
        <ul className="grid content-center gap-1">
          {dados.cursos.map((c) => { const l = an.aulas.filter((a) => a.turma.cursoId === c.id), f = l.filter((a) => a.prof).length; return (
            <li key={c.id}><button type="button" className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 rounded-lg px-3 py-2 text-left hover:bg-white/10" onClick={() => irPara({ curso: c.id })}>
              <span className="font-semibold">{c.nome}</span><span>{l.length ? `${f} de ${l.length}` : "sem turmas"}</span>
              <span className="col-span-2 mt-1.5 h-2 overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-manha" style={{ width: `${l.length ? (f / l.length) * 100 : 0}%` }} /></span></button></li>); })}
        </ul>
      </div></section>
      <div className="mx-auto grid max-w-[1360px] gap-x-14 gap-y-10 px-4 py-9 md:grid-cols-2 md:px-8">
        <section><h2 className="text-2xl font-bold">{an.conflitos.length ? `${an.conflitos.length} ${an.conflitos.length === 1 ? "conflito" : "conflitos"} para resolver` : "Nenhum conflito"}</h2>
          {an.conflitos.length ? <ul className="mt-3 divide-y divide-linha border-y border-linha">{an.conflitos.map((c, i) => (
            <li key={i} className="flex items-center justify-between gap-4 py-2"><span>{c.texto}</span><button type="button" className="botao shrink-0" onClick={() => (c.aula ? setAula(c.aula.aula.id) : setProf(c.profId))}>Resolver</button></li>))}</ul>
            : <p className="mt-2 text-suave">Ninguém está em dois lugares ao mesmo tempo nem acima do limite de horas.</p>}</section>
        <section><h2 className="text-2xl font-bold">Horas por professor</h2>
          <ul className="mt-3 grid gap-0.5">{cargas.slice(0, 10).map(({ p, c }) => (
            <li key={p.id}><button type="button" onClick={() => setProf(p.id)} className="grid min-h-10 w-full grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 text-left hover:bg-plano">
              <span className="truncate">{p.nome}</span><Barra valor={c.horas} total={maior} alem={!!c.alerta} /><span className={`min-w-24 text-right ${c.alerta ? "font-semibold text-erro" : "text-suave"}`}>{horas(c.horas)}{p.limite ? ` de ${p.limite}` : ""}</span></button></li>))}</ul>
          {cargas.length > 10 && <a href="#professores" className="elo mt-3 inline-block px-2">Ver os {cargas.length} professores</a>}</section>
      </div>
      {ehExemplo(dados) && <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-4 px-4 md:px-8"><p className="text-suave">Demonstração com professores fictícios.</p><button type="button" className="botao" onClick={() => mudar("Professores e turmas de 2027.1 carregados.", inicial())}>Usar os professores reais</button></div>}
      {aula && an.porId.has(aula) && <FichaAula id={aula} fechar={() => setAula(null)} />}
      {prof && <FichaProfessor id={prof} fechar={() => setProf(null)} />}
    </>
  );
}
