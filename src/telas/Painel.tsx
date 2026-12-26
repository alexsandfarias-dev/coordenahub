import { useEffect, useMemo, useState } from "react";
import { acrescentar, ehExemplo, foraDosDados, atualizarGrades, inicial, temGradePronta, turmasParaCorrigir, usarGrade } from "../exemplo";
import { dadosDoNavegador, mudar, useLoja } from "../loja";
import { incompleta, passoAtual, useMeus, type Passo } from "../meus";
import { analisar, chave, codigoTurma, horas, planejar, semQuemLecione, type AulaCheia } from "../regras";
import { TURNOS, type Curso, type Turma } from "../tipos";
import { PREVIA, baixarBackup } from "../ui/entregar";
import { Barra, Pergunta } from "../ui/pecas";
import { Completar } from "./Completar";
import { FichaAula } from "./FichaAula";
import { MeusCursos } from "./MeusCursos";
import { PorDisciplina } from "./PorDisciplina";
import { Seta } from "./Rodape";
import { Versoes } from "./Versoes";
import { FichaProfessor } from "./Professores";
import { abrirCurso, abrirRelatorio, filtrar, irPara, mostrarProfessores, useAbertos, verTabela, type Pendencia } from "./filtro";

export function Painel() {
  const { dados, semBackup, pessoa } = useLoja();
  const an = useMemo(() => analisar(dados), [dados]);
  const porTurma = useMemo(() => { const m = new Map<string, AulaCheia[]>(); for (const a of an.aulas) m.set(a.turma.id, [...(m.get(a.turma.id) ?? []), a]); return m; }, [an]);
  const [aula, setAula] = useState<string | null>(null);
  const [prof, setProf] = useState<string | null>(null);
  const [completando, setCompletando] = useState(false);
  const [escolhendo, setEscolhendo] = useState(false);
  const [porDisciplina, setPorDisciplina] = useState(false);
  const [corrigindo, setCorrigindo] = useState(false);
  const erradas = useMemo(() => turmasParaCorrigir(dados), [dados]);
  const abertos = useAbertos();
  const meus = useMeus(dados.cursos), ids = meus.cursos.map((c) => c.id).join();
  const minhas = an.aulas.filter((a) => meus.tem(a.turma.cursoId));
  const feitas = minhas.filter((a) => a.prof).length, total = minhas.length;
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
  const semDono = useMemo(() => semQuemLecione(dados, an, (a) => meus.tem(a.turma.cursoId)), [dados, an, ids]), quantas = semDono.reduce((n, g) => n + g.aulas.length, 0);
  const restam = minhas.filter(incompleta).length, semProf = minhas.some((a) => !a.junto && !a.prof), edita = !pessoa || pessoa.edita;
  const quanto: Record<Passo, number> = { cadastro: erradas.length + semDisciplina + semGrade.length, preencher: plano?.feitas ?? 0, conflitos: conflitos.length, escolher: restam };
  const atual = passoAtual(quanto, feitas > 0 && !erradas.length);
  const aulas = (n: number) => conta(n, "aula", "aulas");
  const passos: { id: Passo; nome: string; texto: string; acao: string; ir: () => void }[] = [
    erradas.length ? { id: "cadastro", nome: "Corrigir a matriz das turmas", texto: `${conta(erradas.length, "turma entrou", "turmas entraram")} na matriz antiga e ${erradas.length === 1 ? "está" : "estão"} com disciplinas da nova`, acao: "Corrigir", ir: () => setCorrigindo(true) } :
    { id: "cadastro", nome: "Completar o cadastro docente", texto: [semDisciplina && `${conta(semDisciplina, "professor", "professores")} sem disciplina`, semGrade.length && `${conta(semGrade.length, "curso", "cursos")} sem grade`].filter(Boolean).join(" e "), acao: "Completar cadastro", ir: semDisciplina ? verProfessores("disciplina") : () => cadastrarGrade(semGrade[0])() },
    { id: "preencher", nome: "Gerar a distribuição inicial", texto: plano ? `${aulas(plano.feitas)} ${plano.feitas === 1 ? "pode ser atribuída" : "podem ser atribuídas"} a professores que já lecionam a disciplina.` : "Calculando.", acao: "Visualizar prévia", ir: () => setCompletando(true) },
    { id: "conflitos", nome: "Resolver conflitos de horário", texto: `${conta(conflitos.length, "conflito precisa", "conflitos precisam")} de revisão.`, acao: "Ver conflitos", ir: () => document.getElementById("conflitos")?.scrollIntoView({ behavior: "smooth" }) },
    semDono.length ? { id: "escolher", nome: "Concluir as atribuições pendentes", texto: `${aulas(quantas)} de ${conta(semDono.length, "disciplina", "disciplinas")} que ninguém leciona no cadastro.`, acao: "Escolher por disciplina", ir: () => setPorDisciplina(true) } :
    { id: "escolher", nome: "Concluir as atribuições pendentes", texto: `${aulas(restam)} ${semProf ? "sem professor" : "sem dia"}.`, acao: "Escolher professores", ir: () => abrirRelatorio("disciplina", { situacao: semProf ? "sem" : "semdia" }) },
  ];
  const nTurmas = new Set(minhas.map((a) => a.turma.id)).size, nDisc = new Set(minhas.map((a) => chave(a.disc.nome))).size, rota = (h: string) => () => { location.hash = h; };
  const numeros = [
    { nome: nTurmas === 1 ? "turma" : "turmas", n: nTurmas, ir: () => irPara({}), icone: "M12 5 2 10l10 5 10-5zM6 12.5V17c2 2 10 2 12 0v-4.5" },
    { nome: total === 1 ? "aula" : "aulas", n: total, ir: () => abrirRelatorio("turma"), icone: "M4 5h16v15H4zM4 10h16M9 10v10M15 10v10" },
    { nome: nDisc === 1 ? "disciplina" : "disciplinas", n: nDisc, ir: rota("cursos"), icone: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11" },
    { nome: dados.professores.length === 1 ? "professor" : "professores", n: dados.professores.length, ir: rota("professores"), icone: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-6 8-6s8 2 8 6" },
    { nome: dados.salas.length === 1 ? "sala" : "salas", n: dados.salas.length, ir: () => { filtrar({ ver: "salas" }); location.hash = "distribuicao"; }, icone: "M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" },
  ];
  const pendencias = [
    ...(novos.length ? [{ titulo: novos.length === 1 ? `${novos[0].nome} não está na sua lista` : `${novos.length} professores não estão na sua lista`, porque: novos.length === 1 ? "Faz parte da lista de professores do sistema." : novos.slice(0, 4).map((x) => x.nome).join(", ") + (novos.length > 4 ? ` e mais ${novos.length - 4}.` : "."), acao: "Acrescentar", ir: () => mudar(novos.length === 1 ? `${novos[0].nome} acrescentado.` : `${novos.length} professores acrescentados.`, acrescentar(dados, novos)) }] : []),
    ...(semBackup >= 10 ? [{ titulo: `${semBackup} alterações sem backup`, porque: "Se os dados do navegador forem limpos, elas se perdem.", acao: PREVIA ? "Copiar backup" : "Baixar backup", ir: () => baixarBackup(dados) }] : []),
    ...(semDisciplina && atual !== "cadastro" ? [{ titulo: `${conta(semDisciplina, "professor", "professores")} sem disciplina`, porque: "Não entram nas sugestões nem na distribuição automática.", acao: "Completar", ir: verProfessores("disciplina") }] : []),
    ...(semDias ? [{ titulo: `${conta(semDias, "professor", "professores")} sem disponibilidade`, porque: "O sistema aceita qualquer dia e turno para eles.", acao: "Completar", ir: verProfessores("disponibilidade") }] : []),
    ...(semLimite ? [{ titulo: `${conta(semLimite, "professor", "professores")} sem limite de horas`, porque: "Não há aviso quando a carga passa do combinado.", acao: "Completar", ir: verProfessores("limite") }] : []),
  ];

  const [antigos] = useState(() => (pessoa?.administra && !dados.cursos.length ? dadosDoNavegador() : null));
  if (!an.aulas.length) return (
    <div className="pagina"><h1 className="text-3xl font-bold">Nada para distribuir ainda</h1>
      <p className="mt-2 max-w-prose text-suave">Cadastre um curso com suas disciplinas e crie a primeira turma. As aulas dela aparecem no quadro.</p><div className="mt-5 flex flex-wrap gap-3">{antigos && <button type="button" className="botao botao-forte" onClick={() => mudar("Dados deste navegador enviados.", antigos)}>Enviar os dados deste navegador</button>}{(!pessoa || pessoa.administra) && !dados.cursos.length && <button type="button" className={`botao ${antigos ? "" : "botao-forte"}`} onClick={() => mudar("Professores e turmas de 2027.1 carregados.", inicial())}>Carregar professores e turmas de 2027.1</button>}<a className="botao" href="#cursos">Cadastrar curso</a></div></div>
  );
  return (
    <>
      <div className="pagina grid gap-4">
      <section className="rounded-3xl bg-noite text-na-noite"><div className="grid items-center gap-x-14 gap-y-9 p-5 pt-7 md:p-8 lg:p-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,440px)]">
        <div><h1 className="max-w-[17ch] text-4xl leading-[1.08] font-bold md:text-5xl">Distribuição da carga horária docente</h1>
          <p className="mt-4 max-w-[58ch] text-lg">Planejamento do semestre letivo {dados.semestre} dos cursos de computação. As disciplinas são atribuídas ao corpo docente conforme a experiência, a disponibilidade e o limite de horas de cada professor.</p>
          <a href="#como-usar" className="mt-6 inline-flex min-h-12 items-center gap-2.5 rounded-lg border-2 border-white/45 px-5 font-bold hover:border-white hover:bg-white/10"><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1 1-1.1 1.8M12 16.8v.1" /></svg>Como usar o sistema</a>
          {total > 0 && <div className="mt-8"><Mapa aulas={minhas} cursos={meus.cursos} /><p className="mt-4 text-lg"><strong className="text-2xl">{feitas}</strong> de {total} aulas atribuídas</p><p className="opacity-85">Cada quadrado representa uma aula.</p></div>}
          {demo && <p className="mt-5">Demonstração com professores fictícios. <button type="button" className="min-h-10 font-semibold underline decoration-white/50 underline-offset-4 hover:decoration-current" onClick={() => mudar("Professores e turmas de 2027.1 carregados.", inicial())}>Usar os professores reais</button></p>}</div>
        <div data-guia="passos" className="rounded-2xl bg-fundo p-5 text-tinta md:p-6">{!edita ? <><h2 className="text-xl font-bold">Consulta</h2><p className="mt-1 mb-4 text-suave">Seu acesso permite acompanhar a distribuição, sem alterá-la.</p><button type="button" className={FORTE} onClick={() => irPara({})}>Ver o quadro</button></>
            : atual ? <><h2 className="mb-4 text-xl font-bold">Etapas do planejamento</h2><ol>{passos.map((p, i) => { const agora = p.id === atual, falta = quanto[p.id] > 0, pronto = !falta && (p.id === "cadastro" || (feitas > 0 && (p.id !== "preencher" || !!plano))); return (
              <li key={p.id} aria-current={agora ? "step" : undefined} className="group/etapa relative flex gap-4 pb-5 last:pb-0">
                <span aria-hidden className="absolute top-9 bottom-1 left-[15px] w-0.5 rounded bg-linha group-last/etapa:hidden" />
                <span aria-hidden className={`relative grid size-8 shrink-0 place-items-center rounded-full text-[15px] font-bold ${agora ? "bg-manha text-na-manha" : pronto ? "bg-noite text-na-noite" : "border-2 border-linha text-suave"}`}>{pronto ? "✓" : i + 1}</span>
                <div className="min-w-0 pt-1">{agora ? <><h3 className="text-lg leading-snug font-bold">{p.nome}</h3><p className="mt-1 text-suave">{p.texto}</p><button type="button" className={`${FORTE} mt-3`} onClick={p.ir}>{p.acao}</button>
                    {p.id === "cadastro" && !erradas.length && !!plano?.feitas && <button type="button" className={LINK} onClick={() => setCompletando(true)}>Gerar a distribuição mesmo assim</button>}
                    {p.id === "escolher" && !!plano?.propostas && <button type="button" className={LINK} onClick={() => setCompletando(true)}>Ver {conta(plano.propostas, "proposta", "propostas")} do sistema</button>}</>
                  : falta && (p.id === "cadastro" || feitas > 0) ? <button type="button" className="elo text-left" onClick={p.ir}>{p.nome}</button> : <span className="text-suave">{p.nome}{pronto && <span className="sr-only">, concluída</span>}</span>}</div></li>); })}</ol></>
            : total > 0 ? <><h2 className="text-xl font-bold">Planejamento concluído</h2><p className="mt-1 text-suave">Todas as aulas têm professor e não há conflito de horário.</p><button type="button" className={`${FORTE} mt-4`} onClick={() => abrirRelatorio("resumo")}>Ver relatórios</button></> : <p className="text-lg">Estes cursos ainda não têm aulas para distribuir.</p>}</div>
      </div></section>
      <nav aria-label="Números"><ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">{numeros.map((x) => (
        <li key={x.nome} className="last:col-span-2 lg:last:col-span-1"><button type="button" onClick={x.ir} className="folha flex h-full w-full items-center gap-3.5 !p-4 text-left hover:border-tinta"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-plano"><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={x.icone} /></svg></span><span className="min-w-0 leading-tight"><strong className="block text-2xl">{x.n}</strong><span className="text-suave">{x.nome}</span></span></button></li>))}</ul></nav>
        {conflitos.length > 0 && <section id="conflitos" className="folha scroll-mt-6 border-erro"><h2 className="text-2xl font-bold">{conta(conflitos.length, "conflito", "conflitos")} para resolver</h2>
          <ul className="mt-3 divide-y divide-linha border-y border-linha">{conflitos.map((c, i) => (
            <li key={i} className="flex items-center justify-between gap-4 py-2"><span>{c.texto}</span><button type="button" className="botao shrink-0" onClick={() => (c.aula ? setAula(c.aula.aula.id) : setProf(c.profId))}>Resolver</button></li>))}</ul></section>}
        <section data-guia="cursos" className="folha"><div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1"><h2 className="text-2xl font-bold">{meus.filtra ? "Meus cursos" : "Cursos"}</h2><button type="button" className="elo min-h-11" onClick={() => setEscolhendo(true)}>{meus.filtra ? "Mudar meus cursos" : "Ver só os meus cursos"}</button></div>
          <div className="mt-2 divide-y divide-linha border-y border-linha">{meus.cursos.map((c) => {
            const turmas = dados.turmas.filter((t) => t.cursoId === c.id).sort((a, b) => a.periodo - b.periodo || a.numero - b.numero);
            const l = minhas.filter((a) => a.turma.cursoId === c.id), com = l.filter((a) => a.prof).length, ruins = l.filter((a) => a.alertas.length).length;
            if (!l.length) return <div key={c.id} className="flex min-h-16 flex-wrap items-center gap-x-5 gap-y-2 py-3 md:px-2"><h3 className="text-lg font-semibold">{c.nome}</h3><p className="mr-auto text-suave">{!semGrade.includes(c) ? "Sem turmas abertas" : turmas.length ? `${conta(turmas.length, "turma espera", "turmas esperam")} a grade` : "Sem grade cadastrada"}</p>{edita && semGrade.includes(c) && <button type="button" className="botao" onClick={cadastrarGrade(c)}>{temGradePronta(dados, c) ? "Usar a grade pronta" : "Cadastrar grade"}</button>}</div>;
            return <details key={c.id} className="group" open={abertos.includes(c.id)} onToggle={(e) => abrirCurso(c.id, e.currentTarget.open)}>
              <summary className="grid min-h-16 list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 py-3 hover:bg-plano md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_170px_auto] md:px-2 [&::-webkit-details-marker]:hidden">
                <h3 className="text-lg leading-snug font-semibold">{c.nome}</h3><span className="justify-self-end md:order-last"><Seta /></span>
                <span className="self-center"><Medida boas={com - l.filter((a) => a.prof && a.alertas.length).length} ruins={ruins} total={l.length} /></span>
                <span className="text-right whitespace-nowrap text-suave">{com} de {l.length}{ruins > 0 && <span className="text-erro">, {ruins} em conflito</span>}</span></summary>
              <div className="grid gap-2 pt-1 pb-5 md:px-2">{TURNOS.map((t) => { const doTurno = turmas.filter((x) => x.turno === t.id); return doTurno.length > 0 && (
                <div key={t.id} className="grid grid-cols-[60px_minmax(0,1fr)] gap-x-2"><span className="pt-2 text-suave">{t.nome}</span>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-2">{doTurno.map((x) => <Bloco key={x.id} t={x} aulas={porTurma.get(x.id) ?? []} codigo={codigoTurma(dados, x)} varias={doTurno.filter((y) => y.periodo === x.periodo).length > 1} />)}</div></div>); })}</div></details>; })}</div>
          <p className="mt-2 text-suave">Abra um curso para ver as turmas. Clique em uma turma para montar o quadro dela.</p></section>
        {(feitas > 0 || dados.versoes.length > 0) && <Versoes edita={edita} />}
      <div className="grid items-start gap-4 md:grid-cols-2">
        {pendencias.length > 0 && <section className={`folha ${cargas.length ? "" : "md:col-span-2"}`}><h2 className="text-2xl font-bold">Para melhorar o resultado</h2>
          <ul className="mt-3 divide-y divide-linha border-y border-linha">{pendencias.map((p) => (
            <li key={p.titulo} className="flex items-center justify-between gap-4 py-3"><div><strong className="font-semibold">{p.titulo}</strong><p className="text-suave">{p.porque}</p></div><button type="button" className="botao shrink-0" onClick={p.ir}>{p.acao}</button></li>))}</ul></section>}
        {cargas.length > 0 && <section className="folha"><h2 className="text-2xl font-bold">Horas por professor</h2>
          <ul className="mt-3 grid gap-0.5">{cargas.slice(0, 10).map(({ p, c }) => (
            <li key={p.id}><button type="button" onClick={() => setProf(p.id)} className="-mx-2 grid min-h-10 w-[calc(100%+16px)] grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 text-left hover:bg-plano">
              <span className="truncate">{p.nome}</span><Barra valor={c.horas} total={maior} alem={!!c.alerta} /><span className={`min-w-24 text-right ${c.alerta ? "font-semibold text-erro" : "text-suave"}`}>{horas(c.horas)}{p.limite ? ` de ${p.limite}` : ""}</span></button></li>))}</ul>
            <button type="button" className="elo mt-3 min-h-10" onClick={() => abrirRelatorio("professor", { situacao: "com" })}>Ver relatório por professor</button></section>}
      </div>
      </div>
      {completando && <Completar lugares={[...(meus.filtra ? [{ nome: "Meus cursos", serve: (a: AulaCheia) => meus.tem(a.turma.cursoId) }] : []), { nome: "Todos os cursos e turnos", serve: () => true }]} fechar={() => setCompletando(false)} />}
      {porDisciplina && <PorDisciplina serve={(a) => meus.tem(a.turma.cursoId)} fechar={() => setPorDisciplina(false)} />}
      {corrigindo && (() => { const depois = atualizarGrades(dados), ficam = new Set(depois.aulas.map((a) => a.id)), perde = an.aulas.filter((a) => a.prof && !ficam.has(a.aula.id)).length;
        return <Pergunta titulo={`Corrigir ${conta(erradas.length, "turma", "turmas")}?`} texto={`Quem entrou até 2024.2 volta para a matriz com que entrou. Os professores também recebem as disciplinas dos planos de 2026.2. ${perde ? `${conta(perde, "aula já com professor sai", "aulas já com professor saem")}, por não existir na matriz da turma.` : "Nada do que você distribuiu se perde."}`} acao="Corrigir" fechar={() => setCorrigindo(false)} confirmar={() => mudar("Matrizes corrigidas.", depois)} />; })()}
      {escolhendo && <MeusCursos fechar={() => setEscolhendo(false)} />}
      {aula && an.porId.has(aula) && <FichaAula id={aula} fechar={() => setAula(null)} />}
      {prof && <FichaProfessor id={prof} fechar={() => setProf(null)} />}
    </>
  );
}
const FORTE = "min-h-12 rounded-lg bg-manha px-5 font-bold text-na-manha hover:brightness-105";
const LINK = "elo mt-2 block min-h-10 text-left font-semibold";
/** Uma casa por aula, uma faixa por curso. Acende quando a aula recebe professor. */
function Mapa({ aulas, cursos }: { aulas: AulaCheia[]; cursos: Curso[] }) {
  return <div aria-hidden className="grid max-w-[680px] gap-2.5">{cursos.map((c) => {
    const l = aulas.filter((a) => a.turma.cursoId === c.id).sort((a, b) => a.turma.periodo - b.turma.periodo || a.codigo.localeCompare(b.codigo));
    return l.length > 0 && <div key={c.id} className="grid grid-cols-[62px_minmax(0,1fr)] gap-2"><span className="text-[14px] leading-none font-semibold opacity-85">{c.sigla}</span><div className="flex flex-wrap gap-[3px]">{l.map((a) => <span key={a.aula.id} className={`size-2 rounded-[2px] transition-colors duration-500 motion-reduce:transition-none sm:size-2.5 ${a.alertas.length ? "bg-[#ff9288]" : a.prof ? "bg-manha" : "bg-white/20"}`} />)}</div></div>; })}</div>;
}
const Medida = ({ boas, ruins, total }: { boas: number; ruins: number; total: number }) => <span aria-hidden className="flex h-2 overflow-hidden rounded-full bg-linha"><span className="bg-noite dark:bg-manha" style={{ width: `${(boas / (total || 1)) * 100}%` }} /><span className="bg-erro" style={{ width: `${(ruins / (total || 1)) * 100}%` }} /></span>;

function Bloco({ t, aulas, codigo, varias }: { t: Turma; aulas: AulaCheia[]; codigo: string; /** Há outra turma do mesmo período e turno. */ varias: boolean }) {
  const com = aulas.filter((a) => a.prof).length, ruins = aulas.filter((a) => a.alertas.length).length;
  const texto = `${codigo}, ${t.periodo}º período: ${com} de ${aulas.length} aulas com professor${ruins ? `, ${ruins} em conflito` : ""}`;
  return (
    <button type="button" title={texto} aria-label={texto} onClick={() => irPara({ curso: t.cursoId, turno: t.turno }, t.id)} className="grid min-h-13 gap-2 rounded-lg border border-linha bg-cartao px-3 py-2.5 text-left text-[15px] leading-tight font-semibold hover:border-tinta">
      {t.periodo}º {varias ? `turma ${t.numero}` : "período"}<Medida boas={aulas.filter((a) => a.prof && !a.alertas.length).length} ruins={ruins} total={aulas.length} /></button>
  );
}
