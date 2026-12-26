import { useMemo, useState } from "react";
import { acrescentar, ehExemplo, foraDosDados, inicial } from "../exemplo";
import { mudar, useLoja } from "../loja";
import { analisar, codigoTurma, horas, type AulaCheia } from "../regras";
import { PREVIA, baixarBackup } from "../ui/entregar";
import { Barra } from "../ui/pecas";
import { FichaAula } from "./FichaAula";
import { FichaProfessor } from "./Professores";
import { abrirRelatorio, filtrar, irPara, mostrarProfessores, verTabela, type Pendencia } from "./filtro";

export function Painel() {
  const { dados, semBackup, pessoa } = useLoja();
  const an = useMemo(() => analisar(dados), [dados]);
  const porTurma = useMemo(() => { const m = new Map<string, AulaCheia[]>(); for (const a of an.aulas) m.set(a.turma.id, [...(m.get(a.turma.id) ?? []), a]); return m; }, [an]);
  const [aula, setAula] = useState<string | null>(null);
  const [prof, setProf] = useState<string | null>(null);
  const feitas = an.aulas.filter((a) => a.prof).length, total = an.aulas.length, faltam = total - feitas;
  const cargas = dados.professores.map((p) => ({ p, c: an.cargas.get(p.id)! })).filter((x) => x.c.aulas.length).sort((a, b) => b.c.horas - a.c.horas);
  const maior = Math.max(1, ...cargas.map((x) => Math.max(x.c.horas, x.p.limite ?? 0)));
  const verProfessores = (m: Pendencia) => () => { mostrarProfessores(m); location.hash = "professores"; verTabela(m === "limite" || m === "disponibilidade"); };
  const conta = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);
  const semDisciplina = dados.professores.filter((p) => !p.disciplinas.length).length;
  const semDias = dados.professores.filter((p) => !p.disponibilidade.length).length;
  const semLimite = dados.professores.filter((p) => p.limite === null).length;
  const semGrade = dados.cursos.filter((c) => !dados.disciplinas.some((d) => d.cursoId === c.id));
  const demo = ehExemplo(dados), novos = demo || !dados.professores.length ? [] : foraDosDados(dados).filter((x) => !x.dispensado);
  const pendencias = [
    ...(novos.length ? [{ titulo: novos.length === 1 ? `${novos[0].nome} não está na sua lista` : `${novos.length} professores não estão na sua lista`, porque: novos.length === 1 ? "Faz parte da lista de professores do sistema." : novos.slice(0, 4).map((x) => x.nome).join(", ") + (novos.length > 4 ? ` e mais ${novos.length - 4}.` : "."), acao: "Acrescentar", ir: () => mudar(novos.length === 1 ? `${novos[0].nome} acrescentado.` : `${novos.length} professores acrescentados.`, acrescentar(dados, novos)) }] : []),
    ...(semBackup >= 10 ? [{ titulo: `${semBackup} alterações sem backup`, porque: "Se os dados do navegador forem limpos, elas se perdem.", acao: PREVIA ? "Copiar backup" : "Baixar backup", ir: () => baixarBackup(dados) }] : []),
    ...semGrade.map((c) => ({ titulo: `${c.nome} está sem grade`, porque: "Sem disciplinas não dá para abrir turmas.", acao: "Cadastrar", ir: () => { filtrar({ curso: c.id }); location.hash = "cursos"; } })),
    ...(semDisciplina ? [{ titulo: `${conta(semDisciplina, "professor", "professores")} sem disciplina`, porque: "Não entram nas sugestões nem no preenchimento automático.", acao: "Completar", ir: verProfessores("disciplina") }] : []),
    ...(semDias ? [{ titulo: `${conta(semDias, "professor", "professores")} sem disponibilidade`, porque: "O sistema aceita qualquer dia e turno para eles.", acao: "Completar", ir: verProfessores("disponibilidade") }] : []),
    ...(semLimite ? [{ titulo: `${conta(semLimite, "professor", "professores")} sem limite de horas`, porque: "Não há aviso quando a carga passa do combinado.", acao: "Completar", ir: verProfessores("limite") }] : []),
  ];

  if (!total) return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 md:px-8"><h1 className="text-3xl font-bold">Nada para distribuir ainda</h1>
      <p className="mt-2 max-w-prose text-suave">Cadastre um curso com suas disciplinas e crie a primeira turma. As aulas dela aparecem no quadro.</p><div className="mt-5 flex flex-wrap gap-3">{(!pessoa || pessoa.administra) && !dados.cursos.length && <button type="button" className="botao botao-forte" onClick={() => mudar("Professores e turmas de 2027.1 carregados.", inicial())}>Carregar professores e turmas de 2027.1</button>}<a className="botao" href="#cursos">Cadastrar curso</a></div></div>
  );
  return (
    <>
      <section className="bg-noite text-na-noite"><div className="mx-auto grid max-w-[1360px] gap-x-14 gap-y-8 px-4 py-8 md:px-8 md:py-10 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="flex flex-col items-start"><h1 className="text-4xl leading-[1.05] font-bold">{faltam ? `${faltam} ${faltam === 1 ? "aula precisa" : "aulas precisam"} de professor` : "Todas as aulas têm professor"}</h1>
          <p className="mt-3 text-lg">{feitas ? `${feitas} de ${total} já foram distribuídas.` : `Nenhuma das ${total} foi distribuída ainda.`}</p>
          <div className="mt-6 flex flex-wrap gap-3"><button type="button" className="min-h-12 rounded-lg bg-manha px-5 font-bold text-na-manha hover:brightness-105" onClick={() => irPara({})}>{faltam ? "Distribuir aulas" : "Ver o quadro"}</button>
            <button type="button" className="min-h-12 rounded-lg border border-white/40 px-5 font-bold hover:bg-white/10" onClick={() => abrirRelatorio("resumo")}>Ver relatórios</button></div>
          <p className="mt-7 text-[15px] opacity-85">Cada bloco é uma turma e cada traço é uma aula. <span className="whitespace-nowrap"><Traco cor="bg-manha" /> com professor</span>, <span className="whitespace-nowrap"><Traco cor="bg-white/30" /> sem</span>, <span className="whitespace-nowrap"><Traco cor="bg-[#ff7d72]" /> em conflito</span>.</p></div>
        <div className="grid content-start gap-5">{dados.cursos.map((c) => {
          const turmas = dados.turmas.filter((t) => t.cursoId === c.id).sort((a, b) => a.turno.localeCompare(b.turno) || a.periodo - b.periodo || a.numero - b.numero);
          const l = an.aulas.filter((a) => a.turma.cursoId === c.id);
          return <div key={c.id}><div className="mb-1.5 flex items-baseline justify-between gap-4"><h2 className="font-semibold">{c.nome}</h2><span className="shrink-0">{l.length ? `${l.filter((a) => a.prof).length} de ${l.length}` : turmas.length ? "sem disciplinas" : "sem turmas"}</span></div>
            {turmas.length > 0 && <div className="flex flex-wrap gap-1.5">{turmas.map((t) => { const as = porTurma.get(t.id) ?? [], com = as.filter((a) => a.prof).length, codigo = codigoTurma(dados, t); return (
              <button key={t.id} type="button" title={`${codigo}, ${t.turno === "M" ? "manhã" : "noite"}: ${com} de ${as.length} com professor`} aria-label={`${codigo}: ${com} de ${as.length} aulas com professor`} onClick={() => irPara({ curso: c.id, turno: t.turno }, t.id)}
                className="rounded-md bg-white/10 px-2 pt-1 pb-1.5 text-left text-[13px] font-semibold hover:bg-white/25">{t.periodo}º {t.turno}{t.numero}
                <span className="mt-1 flex h-4 gap-[3px]">{as.map((a) => <span key={a.aula.id} className={`w-[5px] rounded-[2px] ${a.alertas.length ? "bg-[#ff7d72]" : a.prof ? "bg-manha" : "bg-white/30"}`} />)}</span></button>); })}</div>}
          </div>; })}</div>
      </div></section>
      <div className="mx-auto grid max-w-[1360px] gap-x-14 gap-y-10 px-4 py-9 md:grid-cols-2 md:px-8">
        {an.conflitos.length > 0 && <section><h2 className="text-2xl font-bold">{conta(an.conflitos.length, "conflito", "conflitos")} para resolver</h2>
          <ul className="mt-3 divide-y divide-linha border-y border-linha">{an.conflitos.map((c, i) => (
            <li key={i} className="flex items-center justify-between gap-4 py-2"><span>{c.texto}</span><button type="button" className="botao shrink-0" onClick={() => (c.aula ? setAula(c.aula.aula.id) : setProf(c.profId))}>Resolver</button></li>))}</ul></section>}
        {pendencias.length > 0 && <section><h2 className="text-2xl font-bold">Para cuidar</h2>
          <ul className="mt-3 divide-y divide-linha border-y border-linha">{pendencias.map((p) => (
            <li key={p.titulo} className="flex items-center justify-between gap-4 py-3"><div><strong className="font-semibold">{p.titulo}</strong><p className="text-suave">{p.porque}</p></div><button type="button" className="botao shrink-0" onClick={p.ir}>{p.acao}</button></li>))}</ul></section>}
        <section><h2 className="text-2xl font-bold">Horas por professor</h2>
          {cargas.length ? <><ul className="mt-3 grid gap-0.5">{cargas.slice(0, 10).map(({ p, c }) => (
            <li key={p.id}><button type="button" onClick={() => setProf(p.id)} className="-mx-2 grid min-h-10 w-[calc(100%+16px)] grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 text-left hover:bg-plano">
              <span className="truncate">{p.nome}</span><Barra valor={c.horas} total={maior} alem={!!c.alerta} /><span className={`min-w-24 text-right ${c.alerta ? "font-semibold text-erro" : "text-suave"}`}>{horas(c.horas)}{p.limite ? ` de ${p.limite}` : ""}</span></button></li>))}</ul>
            <button type="button" className="elo mt-3 min-h-10" onClick={() => abrirRelatorio("professor", { situacao: "com" })}>Ver relatório por professor</button></>
            : <p className="mt-2 max-w-prose text-suave">As cargas aparecem aqui assim que as primeiras aulas receberem professor.</p>}</section>
      </div>
      {demo && <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-4 px-4 md:px-8"><p className="text-suave">Demonstração com professores fictícios.</p><button type="button" className="botao" onClick={() => mudar("Professores e turmas de 2027.1 carregados.", inicial())}>Usar os professores reais</button></div>}
      {aula && an.porId.has(aula) && <FichaAula id={aula} fechar={() => setAula(null)} />}
      {prof && <FichaProfessor id={prof} fechar={() => setProf(null)} />}
    </>
  );
}
const Traco = ({ cor }: { cor: string }) => <span aria-hidden className={`mr-0.5 inline-block h-3.5 w-[5px] rounded-[2px] align-[-2px] ${cor}`} />;
