import { useEffect, useMemo, useState } from "react";
import { acrescentar, ehExemplo, foraDosDados, atualizarGrades, inicial, temGradePronta, turmasParaCorrigir, usarGrade } from "../exemplo";
import { mudar, useLoja } from "../loja";
import { incompleta, passoAtual, useMeus, type Passo } from "../meus";
import { analisar, codigoTurma, horas, planejar, type AulaCheia } from "../regras";
import { TURNOS, type Curso, type Turma } from "../tipos";
import { PREVIA, baixarBackup } from "../ui/entregar";
import { Barra, Pergunta } from "../ui/pecas";
import { Completar } from "./Completar";
import { FichaAula } from "./FichaAula";
import { MeusCursos } from "./MeusCursos";
import { FichaProfessor } from "./Professores";
import { abrirRelatorio, filtrar, irPara, mostrarProfessores, verTabela, type Pendencia } from "./filtro";

export function Painel() {
  const { dados, semBackup, pessoa } = useLoja();
  const an = useMemo(() => analisar(dados), [dados]);
  const porTurma = useMemo(() => { const m = new Map<string, AulaCheia[]>(); for (const a of an.aulas) m.set(a.turma.id, [...(m.get(a.turma.id) ?? []), a]); return m; }, [an]);
  const [aula, setAula] = useState<string | null>(null);
  const [prof, setProf] = useState<string | null>(null);
  const [completando, setCompletando] = useState(false);
  const [escolhendo, setEscolhendo] = useState(false);
  const [corrigindo, setCorrigindo] = useState(false);
  const erradas = useMemo(() => turmasParaCorrigir(dados), [dados]);
  const meus = useMeus(dados.cursos), ids = meus.cursos.map((c) => c.id).join();
  const minhas = an.aulas.filter((a) => meus.tem(a.turma.cursoId));
  const feitas = minhas.filter((a) => a.prof).length, total = minhas.length, faltam = total - feitas;
  // Professor é compartilhado: aparece aqui quem tem aula nos meus cursos, com as horas de todos.
  const meuProf = (id: string) => !!an.cargas.get(id)?.aulas.some((a) => meus.tem(a.turma.cursoId));
  const conflitos = an.conflitos.filter((c) => c.cursos.some(meus.tem));
  // Calculado depois de desenhar a tela, para o Painel abrir na hora.
  const [plano, setPlano] = useState<{ feitas: number; propostas: number } | null>(null);
  useEffect(() => { const t = setTimeout(() => { const p = planejar(dados, (a) => meus.tem(a.turma.cursoId)); setPlano({ feitas: p.feitas, propostas: p.propostas.length }); }, 30); return () => clearTimeout(t); }, [dados, ids]);
  const cargas = dados.professores.filter((p) => meuProf(p.id)).map((p) => ({ p, c: an.cargas.get(p.id)! })).sort((a, b) => b.c.horas - a.c.horas);
  const maior = Math.max(1, ...cargas.map((x) => Math.max(x.c.horas, x.p.limite ?? 0)));
  const verProfessores = (m: Pendencia) => () => { mostrarProfessores(m); location.hash = "professores"; verTabela(m === "limite" || m === "disponibilidade"); };
  const conta = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);
  const semDisciplina = dados.professores.filter((p) => !p.disciplinas.length).length;
  const semDias = dados.professores.filter((p) => !p.disponibilidade.length).length;
  const semLimite = dados.professores.filter((p) => p.limite === null).length;
  const semGrade = meus.cursos.filter((c) => !dados.disciplinas.some((d) => d.cursoId === c.id));
  const demo = ehExemplo(dados), novos = demo || !dados.professores.length ? [] : foraDosDados(dados).filter((x) => !x.dispensado);
  const cadastrarGrade = (c: Curso) => () => { if (temGradePronta(dados, c)) return mudar(`Grade de ${c.nome} incluída.`, usarGrade(dados, c)); filtrar({ curso: c.id }); location.hash = "cursos"; };
  const restam = minhas.filter(incompleta).length, semProf = minhas.some((a) => !a.junto && !a.prof), edita = !pessoa || pessoa.edita;
  const quanto: Record<Passo, number> = { cadastro: erradas.length + semDisciplina + semGrade.length, preencher: plano?.feitas ?? 0, conflitos: conflitos.length, escolher: restam };
  const atual = passoAtual(quanto, feitas > 0 && !erradas.length);
  const aulas = (n: number) => conta(n, "aula", "aulas");
  const passos: { id: Passo; nome: string; texto: string; acao: string; ir: () => void }[] = [
    erradas.length ? { id: "cadastro", nome: "Corrigir a matriz das turmas", texto: `${conta(erradas.length, "turma entrou", "turmas entraram")} na matriz antiga e ${erradas.length === 1 ? "está" : "estão"} com disciplinas da nova`, acao: "Corrigir", ir: () => setCorrigindo(true) } :
    { id: "cadastro", nome: "Completar o cadastro", texto: [semDisciplina && `${conta(semDisciplina, "professor", "professores")} sem disciplina`, semGrade.length && `${conta(semGrade.length, "curso", "cursos")} sem grade`].filter(Boolean).join(" e "), acao: "Completar cadastro", ir: semDisciplina ? verProfessores("disciplina") : () => cadastrarGrade(semGrade[0])() },
    { id: "preencher", nome: "Preencher automaticamente", texto: plano ? `${aulas(plano.feitas)} com quem já leciona a disciplina` : "Calculando", acao: "Preencher automaticamente", ir: () => setCompletando(true) },
    { id: "conflitos", nome: "Resolver conflitos", texto: conta(conflitos.length, "conflito", "conflitos"), acao: "Ver conflitos", ir: () => document.getElementById("conflitos")?.scrollIntoView({ behavior: "smooth" }) },
    { id: "escolher", nome: "Escolher os que faltam", texto: `${aulas(restam)} ${semProf ? "sem professor" : "sem dia"}`, acao: "Escolher professores", ir: () => abrirRelatorio("disciplina", { situacao: semProf ? "sem" : "semdia" }) },
  ];
  const pendencias = [
    ...(novos.length ? [{ titulo: novos.length === 1 ? `${novos[0].nome} não está na sua lista` : `${novos.length} professores não estão na sua lista`, porque: novos.length === 1 ? "Faz parte da lista de professores do sistema." : novos.slice(0, 4).map((x) => x.nome).join(", ") + (novos.length > 4 ? ` e mais ${novos.length - 4}.` : "."), acao: "Acrescentar", ir: () => mudar(novos.length === 1 ? `${novos[0].nome} acrescentado.` : `${novos.length} professores acrescentados.`, acrescentar(dados, novos)) }] : []),
    ...(semBackup >= 10 ? [{ titulo: `${semBackup} alterações sem backup`, porque: "Se os dados do navegador forem limpos, elas se perdem.", acao: PREVIA ? "Copiar backup" : "Baixar backup", ir: () => baixarBackup(dados) }] : []),
    ...(semDisciplina && atual !== "cadastro" ? [{ titulo: `${conta(semDisciplina, "professor", "professores")} sem disciplina`, porque: "Não entram nas sugestões nem no preenchimento automático.", acao: "Completar", ir: verProfessores("disciplina") }] : []),
    ...(semDias ? [{ titulo: `${conta(semDias, "professor", "professores")} sem disponibilidade`, porque: "O sistema aceita qualquer dia e turno para eles.", acao: "Completar", ir: verProfessores("disponibilidade") }] : []),
    ...(semLimite ? [{ titulo: `${conta(semLimite, "professor", "professores")} sem limite de horas`, porque: "Não há aviso quando a carga passa do combinado.", acao: "Completar", ir: verProfessores("limite") }] : []),
  ];

  if (!an.aulas.length) return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 md:px-8"><h1 className="text-3xl font-bold">Nada para distribuir ainda</h1>
      <p className="mt-2 max-w-prose text-suave">Cadastre um curso com suas disciplinas e crie a primeira turma. As aulas dela aparecem no quadro.</p><div className="mt-5 flex flex-wrap gap-3">{(!pessoa || pessoa.administra) && !dados.cursos.length && <button type="button" className="botao botao-forte" onClick={() => mudar("Professores e turmas de 2027.1 carregados.", inicial())}>Carregar professores e turmas de 2027.1</button>}<a className="botao" href="#cursos">Cadastrar curso</a></div></div>
  );
  return (
    <>
      <section className="bg-noite text-na-noite"><div className="mx-auto grid max-w-[1360px] gap-x-14 gap-y-8 px-4 py-8 md:px-8 md:py-10 lg:grid-cols-[350px_minmax(0,1fr)]">
        <div><h1 className="text-4xl leading-[1.05] font-bold">{!total ? "Nada para distribuir nestes cursos" : faltam ? `${faltam} ${faltam === 1 ? "aula precisa" : "aulas precisam"} de professor` : "Todas as aulas têm professor"}</h1>
          <p className="mt-3">{meus.filtra ? "Mostrando os seus cursos." : "Mostrando todos os cursos."} <button type="button" className="min-h-10 font-semibold underline decoration-white/50 underline-offset-4 hover:decoration-current" onClick={() => setEscolhendo(true)}>{meus.filtra ? "Mudar" : "Escolher os meus"}</button></p>
          {!edita ? <button type="button" className={`${FORTE} mt-5`} onClick={() => irPara({})}>Ver o quadro</button>
            : atual ? <ol className="mt-5 grid gap-1">{passos.map((p, i) => { const agora = p.id === atual, falta = quanto[p.id] > 0, pronto = !falta && (p.id === "cadastro" || (feitas > 0 && (p.id !== "preencher" || !!plano))); return (
              <li key={p.id} aria-current={agora ? "step" : undefined} className={`flex gap-3 rounded-xl px-3 ${agora ? "bg-white/10 py-4" : "py-2"}`}>
                <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full text-[15px] font-bold ${agora ? "bg-manha text-na-manha" : "border border-white/40"}`}>{pronto ? "✓" : i + 1}</span>
                <div className="min-w-0 pt-0.5">{agora ? <><h2 className="font-bold">{p.nome}</h2><p className="mt-0.5">{p.texto}</p><button type="button" className={`${FORTE} mt-3`} onClick={p.ir}>{p.acao}</button>
                    {p.id === "cadastro" && !erradas.length && !!plano?.feitas && <button type="button" className="mt-2 block min-h-10 text-left font-semibold underline decoration-white/50 underline-offset-4 hover:decoration-current" onClick={() => setCompletando(true)}>Preencher {aulas(plano.feitas)} mesmo assim</button>}
                    {p.id === "escolher" && !!plano?.propostas && <button type="button" className="mt-2 block min-h-10 text-left font-semibold underline decoration-white/50 underline-offset-4 hover:decoration-current" onClick={() => setCompletando(true)}>Ver {conta(plano.propostas, "proposta", "propostas")} do sistema</button>}</>
                  : falta && (p.id === "cadastro" || feitas > 0) ? <button type="button" className="text-left underline decoration-white/40 underline-offset-4 hover:decoration-current" onClick={p.ir}>{p.nome}</button> : <span className="opacity-85">{p.nome}{pronto && <span className="sr-only">, sem pendência</span>}</span>}</div></li>); })}</ol>
            : total > 0 && <button type="button" className={`${FORTE} mt-5`} onClick={() => abrirRelatorio("resumo")}>Ver relatórios</button>}</div>
        <div className="grid content-start gap-6">{meus.cursos.map((c) => {
          const turmas = dados.turmas.filter((t) => t.cursoId === c.id).sort((a, b) => a.periodo - b.periodo || a.numero - b.numero);
          const l = minhas.filter((a) => a.turma.cursoId === c.id), vazio = semGrade.includes(c);
          return <section key={c.id} aria-label={c.nome}><div className="mb-2 flex min-h-7 items-center justify-between gap-4"><h2 className="font-semibold">{c.nome}</h2>{l.length > 0 && <span className="shrink-0">{l.filter((a) => a.prof).length} de {l.length}</span>}</div>
            {vazio ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-white/40 px-4 py-2.5"><span>{turmas.length ? `${conta(turmas.length, "turma espera", "turmas esperam")} a grade deste curso.` : "Falta cadastrar a grade deste curso."}</span>{edita && <button type="button" className="min-h-10 rounded-lg border border-white/40 px-4 font-semibold hover:bg-white/10" onClick={cadastrarGrade(c)}>{temGradePronta(dados, c) ? "Usar a grade pronta" : "Cadastrar grade"}</button>}</div>
              : !turmas.length ? <p className="opacity-85">Sem turmas abertas.</p>
              : <div className="grid gap-1.5">{TURNOS.map((t) => { const doTurno = turmas.filter((x) => x.turno === t.id); return doTurno.length > 0 && (
                <div key={t.id} className="grid grid-cols-[60px_minmax(0,1fr)] gap-x-2"><span className="pt-1.5 text-[15px] opacity-85">{t.nome}</span>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(98px,1fr))] gap-1.5">{doTurno.map((x) => <Bloco key={x.id} t={x} aulas={porTurma.get(x.id) ?? []} codigo={codigoTurma(dados, x)} varias={doTurno.filter((y) => y.periodo === x.periodo).length > 1} />)}</div></div>); })}</div>}
          </section>; })}
          <p className="text-[15px] opacity-85">Cada bloco é uma turma e a barra mostra as aulas <span className="whitespace-nowrap"><Traco cor="bg-manha" /> com professor</span> ou <span className="whitespace-nowrap"><Traco cor="bg-[#ff7d72]" /> em conflito</span>.</p></div>
      </div></section>
      <div className="mx-auto grid max-w-[1360px] gap-x-14 gap-y-10 px-4 py-9 md:grid-cols-2 md:px-8">
        {conflitos.length > 0 && <section id="conflitos"><h2 className="text-2xl font-bold">{conta(conflitos.length, "conflito", "conflitos")} para resolver</h2>
          <ul className="mt-3 divide-y divide-linha border-y border-linha">{conflitos.map((c, i) => (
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
      {completando && <Completar lugares={[...(meus.filtra ? [{ nome: "Meus cursos", serve: (a: AulaCheia) => meus.tem(a.turma.cursoId) }] : []), { nome: "Todos os cursos e turnos", serve: () => true }]} fechar={() => setCompletando(false)} />}
      {corrigindo && (() => { const depois = atualizarGrades(dados), ficam = new Set(depois.aulas.map((a) => a.id)), perde = an.aulas.filter((a) => a.prof && !ficam.has(a.aula.id)).length;
        return <Pergunta titulo={`Corrigir ${conta(erradas.length, "turma", "turmas")}?`} texto={`Quem entrou até 2024.2 volta para a matriz com que entrou. Os professores também recebem as disciplinas dos planos de 2026.2. ${perde ? `${conta(perde, "aula já com professor sai", "aulas já com professor saem")}, por não existir na matriz da turma.` : "Nada do que você distribuiu se perde."}`} acao="Corrigir" fechar={() => setCorrigindo(false)} confirmar={() => mudar("Matrizes corrigidas.", depois)} />; })()}
      {escolhendo && <MeusCursos fechar={() => setEscolhendo(false)} />}
      {aula && an.porId.has(aula) && <FichaAula id={aula} fechar={() => setAula(null)} />}
      {prof && <FichaProfessor id={prof} fechar={() => setProf(null)} />}
    </>
  );
}
const FORTE = "min-h-12 rounded-lg bg-manha px-5 font-bold text-na-manha hover:brightness-105";
const Traco = ({ cor }: { cor: string }) => <span aria-hidden className={`mr-0.5 inline-block h-1.5 w-4 rounded-full align-[2px] ${cor}`} />;

function Bloco({ t, aulas, codigo, varias }: { t: Turma; aulas: AulaCheia[]; codigo: string; /** Há outra turma do mesmo período e turno. */ varias: boolean }) {
  const com = aulas.filter((a) => a.prof).length, ruins = aulas.filter((a) => a.alertas.length).length, boas = aulas.filter((a) => a.prof && !a.alertas.length).length;
  const texto = `${codigo}, ${t.periodo}º período: ${com} de ${aulas.length} aulas com professor${ruins ? `, ${ruins} em conflito` : ""}`;
  return (
    <button type="button" title={texto} aria-label={texto} onClick={() => irPara({ curso: t.cursoId, turno: t.turno }, t.id)} className="min-h-11 rounded-lg bg-white/10 px-2.5 pt-1.5 pb-2 text-left text-[14px] leading-tight font-semibold hover:bg-white/25">
      {t.periodo}º {varias ? `turma ${t.numero}` : "período"}
      <span className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-white/20"><span className="bg-manha" style={{ width: `${(boas / (aulas.length || 1)) * 100}%` }} /><span className="bg-[#ff7d72]" style={{ width: `${(ruins / (aulas.length || 1)) * 100}%` }} /></span></button>
  );
}
