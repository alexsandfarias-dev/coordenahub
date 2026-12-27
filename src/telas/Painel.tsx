import { useMemo, useState } from "react";
import { ehExemplo, atualizarGrades, inicial, temGradePronta, turmasParaCorrigir, usarGrade } from "../exemplo";
import { diasSemBaixar } from "../copias";
import { useCorreio } from "../correio";
import { situacoes } from "../formulario";
import { dadosDoNavegador, mudar, simular, useLoja } from "../loja";
import { incompleta, passoAtual, useMeus, type Passo } from "../meus";
import { analisar, chave, codigoTurma, semQuemLecione, type AulaCheia } from "../regras";
import { NUVEM, SERVIDOR } from "../servidor";
import { TURNOS, type Curso, type Turma } from "../tipos";
import { PREVIA, baixarBackup } from "../ui/entregar";
import { Barra, Pergunta } from "../ui/pecas";
import { aConfirmar } from "../cenarios";
import { Cenarios } from "./Cenarios";
import { Confirmar } from "./Confirmar";
import { ResolverConflitos } from "./ResolverConflitos";
import { Etapas } from "./Etapas";
import { Atividade } from "./Atividade";
import { Equilibrio } from "./Equilibrio";
import { FichaAula } from "./FichaAula";
import { MeusCursos } from "./MeusCursos";
import { PorDisciplina } from "./PorDisciplina";
import { Seta } from "./Rodape";
import { FichaProfessor } from "./Professores";
import { abrirCurso, abrirRelatorio, filtrar, irPara, mostrarProfessores, useAbertos, verEnvios, type Pendencia } from "./filtro";

export function Painel({ verHistorico }: { verHistorico: () => void }) {
  const { dados, semBackup, pessoa, simulacao } = useLoja();
  const an = useMemo(() => analisar(dados), [dados]);
  const porTurma = useMemo(() => { const m = new Map<string, AulaCheia[]>(); for (const a of an.aulas) m.set(a.turma.id, [...(m.get(a.turma.id) ?? []), a]); return m; }, [an]);
  const [aula, setAula] = useState<string | null>(null);
  const [prof, setProf] = useState<string | null>(null);
  const [completando, setCompletando] = useState(false);
  const [escolhendo, setEscolhendo] = useState(false);
  const [porDisciplina, setPorDisciplina] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [corrigindo, setCorrigindo] = useState(false);
  const erradas = useMemo(() => turmasParaCorrigir(dados), [dados]);
  const abertos = useAbertos();
  const meus = useMeus(dados.cursos), ids = meus.cursos.map((c) => c.id).join();
  const minhas = an.aulas.filter((a) => meus.tem(a.turma.cursoId));
  const feitas = minhas.filter((a) => a.prof).length, total = minhas.length;
  const conflitos = an.conflitos.filter((c) => c.cursos.some(meus.tem));
  const verProfessores = (m: Pendencia) => () => { mostrarProfessores(m); location.hash = "professores"; };
  const conta = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);
  const semDisciplina = dados.professores.filter((p) => !p.disciplinas.length).length;
  const semDias = dados.professores.filter((p) => !p.disponibilidade.length).length;
  /** Professores com aula nos meus cursos que ainda não disseram quando podem. */
  const provisoria = new Set(minhas.flatMap((a) => (a.prof && !a.prof.disponibilidade.length ? a.prof.id : []))).size;
  const semGrade = meus.cursos.filter((c) => !dados.disciplinas.some((d) => d.cursoId === c.id));
  const demo = ehExemplo(dados), semProfessores = !dados.professores.length;
  const cadastrarGrade = (c: Curso) => () => { if (temGradePronta(dados, c)) return mudar(`Grade de ${c.nome} incluída.`, usarGrade(dados, c)); filtrar({ curso: c.id }); location.hash = "cursos"; };
  const semDono = useMemo(() => semQuemLecione(dados, an, (a) => meus.tem(a.turma.cursoId)), [dados, an, ids]);
  const restam = minhas.filter(incompleta).length, novas = useMemo(() => aConfirmar(an.aulas.filter((a) => meus.tem(a.turma.cursoId))), [an, ids]), edita = !pessoa || pessoa.edita;
  const quanto: Record<Passo, number> = { cadastro: erradas.length + Number(semProfessores) + semDisciplina + semGrade.length, preencher: restam, conflitos: conflitos.length, escolher: novas.length };
  const atual = passoAtual(quanto, feitas > 0 && !erradas.length);
  const aulas = (n: number) => conta(n, "aula", "aulas");
  const passos: { id: Passo; nome: string; texto: string; acao: string; ir: () => void }[] = [
    erradas.length ? { id: "cadastro", nome: "Corrigir a matriz das turmas", texto: `${conta(erradas.length, "turma entrou", "turmas entraram")} na matriz antiga e ${erradas.length === 1 ? "está" : "estão"} com disciplinas da nova`, acao: "Corrigir", ir: () => setCorrigindo(true) } :
    semProfessores ? { id: "cadastro", nome: "Cadastrar os professores", texto: "Importe a planilha com nome e disciplinas, em Arquivos, ou cadastre um por um.", acao: "Abrir Professores", ir: () => { location.hash = "professores"; } } :
    { id: "cadastro", nome: "Completar o cadastro docente", texto: [semDisciplina && `${conta(semDisciplina, "professor", "professores")} sem disciplina`, semGrade.length && `${conta(semGrade.length, "curso", "cursos")} sem grade`].filter(Boolean).join(" e "), acao: "Completar cadastro", ir: semDisciplina ? verProfessores("disciplina") : () => cadastrarGrade(semGrade[0])() },
    { id: "preencher", nome: feitas ? "Completar a distribuição" : "Gerar a distribuição", texto: `${aulas(restam)} sem professor ou sem dia. Compare três cenários e escolha um.`, acao: "Comparar cenários", ir: () => setCompletando(true) },
    { id: "conflitos", nome: "Resolver conflitos de horário", texto: `${conta(conflitos.length, "conflito precisa", "conflitos precisam")} de revisão.`, acao: "Resolver conflitos", ir: () => setResolvendo(true) },
    { id: "escolher", nome: "Confirmar professores", texto: `${conta(novas.length, "indicação", "indicações")} em disciplina fora do cadastro do professor.`, acao: "Confirmar ou trocar", ir: () => setConfirmando(true) },
  ];
  const nTurmas = new Set(minhas.map((a) => a.turma.id)).size, nDisc = new Set(minhas.map((a) => chave(a.disc.nome))).size, rota = (h: string) => () => { location.hash = h; };
  const acima = dados.professores.filter((p) => an.cargas.get(p.id)!.alerta).length, faltam = total - feitas;
  /** O que pede decisão, na ordem em que atrapalha. */
  const decisoes = [
    { n: faltam, um: "aula sem professor", varios: "aulas sem professor", zero: "Todas as aulas têm professor", ir: () => abrirRelatorio("disciplina", { situacao: "sem" }) },
    { n: conflitos.length, um: "conflito de horário ou carga", varios: "conflitos de horário ou carga", zero: "Nenhum conflito", erro: true, ir: () => document.getElementById("conflitos")?.scrollIntoView({ behavior: "smooth" }) },
    { n: acima, um: "professor acima do limite", varios: "professores acima do limite", zero: "Ninguém acima do limite", erro: true, ir: verProfessores("acima") },
    { n: semDias, um: "professor sem dias informados", varios: "professores sem dias informados", zero: "Todos informaram os dias", ir: verProfessores("disponibilidade") },
  ];
  const numeros = [
    { nome: nTurmas === 1 ? "turma" : "turmas", n: nTurmas, ir: () => irPara({}) },
    { nome: total === 1 ? "aula" : "aulas", n: total, ir: () => abrirRelatorio("turma") },
    { nome: nDisc === 1 ? "disciplina" : "disciplinas", n: nDisc, ir: rota("cursos") },
    { nome: dados.professores.length === 1 ? "professor" : "professores", n: dados.professores.length, ir: rota("professores") },
    { nome: dados.salas.length === 1 ? "sala" : "salas", n: dados.salas.length, ir: () => { filtrar({ ver: "salas" }); location.hash = "distribuicao"; } },
  ];
  const correio = useCorreio(), envios = situacoes(dados, correio.convites, correio.respostas), enviados = envios.filter((x) => x.convite).length, responderam = envios.filter((x) => x.resposta).length, aEnviar = envios.filter((x) => x.situacao === "enviar").length;
  const formulario = NUVEM && edita && dados.professores.length > 0;
  const abrirEnvios = () => { verEnvios(true); location.hash = "professores"; };
  const semBaixar = diasSemBaixar();
  const pendencias = [
    ...(edita && !simulacao && (semBackup >= 10 || (feitas > 0 && (semBaixar === null || semBaixar >= 7))) ? [{ titulo: semBaixar === null ? "Nenhum backup baixado neste computador" : semBaixar >= 7 ? `Último backup há ${semBaixar} dias` : `${semBackup} alterações sem backup`, porque: "O navegador guarda uma cópia por dia. O arquivo no computador é a sua garantia.", acao: PREVIA ? "Copiar backup" : "Baixar backup", ir: () => baixarBackup(dados) }] : []),
    ...(semDisciplina && atual !== "cadastro" ? [{ titulo: `${conta(semDisciplina, "professor", "professores")} sem disciplina`, porque: "Não entram nas sugestões nem na distribuição automática.", acao: "Completar", ir: verProfessores("disciplina") }] : []),
    ...(semDias && !formulario ? [{ titulo: `${conta(semDias, "professor", "professores")} sem dias informados`, porque: "O sistema aceita qualquer dia e turno para eles.", acao: "Completar", ir: verProfessores("disponibilidade") }] : []),
  ];

  const [resolvendo, setResolvendo] = useState(false);
  const [antigos] = useState(() => (pessoa?.administra && !dados.cursos.length ? dadosDoNavegador() : null));
  if (!an.aulas.length) return (
    <div className="pagina"><h1 className="text-3xl font-bold">Nada para distribuir ainda</h1>
      <p className="mt-2 max-w-prose text-suave">Cadastre um curso com suas disciplinas e crie a primeira turma. As aulas dela aparecem no quadro.</p><div className="mt-5 flex flex-wrap gap-3">{antigos && <button type="button" className="botao botao-forte" onClick={() => mudar("Dados deste navegador enviados.", antigos)}>Enviar os dados deste navegador</button>}{(!pessoa || pessoa.administra) && !dados.cursos.length && <button type="button" className={`botao ${antigos ? "" : "botao-forte"}`} onClick={() => mudar("Cursos e turmas de 2027.1 carregados.", inicial())}>Carregar cursos e turmas de 2027.1</button>}<a className="botao" href="#cursos">Cadastrar curso</a></div></div>
  );
  return (
    <>
      <div className="pagina grid gap-4">
      <section className="rounded-3xl bg-noite p-4 text-na-noite md:p-6"><div className="grid items-center gap-x-14 gap-y-6 px-1 pt-2 pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] xl:px-2">
        <div><h1 className="max-w-[17ch] text-3xl leading-[1.1] font-bold md:text-4xl">Distribuição da carga horária docente</h1>
          <p className="mt-2 text-lg">Semestre letivo {dados.semestre}, {meus.filtra ? "meus cursos" : "cursos de computação"}</p>
          <div className="mt-4 flex flex-wrap gap-3"><a href="#como-usar" className="inline-flex min-h-11 items-center gap-2.5 rounded-lg border-2 border-white/45 px-4 font-bold hover:border-white hover:bg-white/10"><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1 1-1.1 1.8M12 16.8v.1" /></svg>Como usar o sistema</a>{edita && !simulacao && <button type="button" className="min-h-11 rounded-lg border-2 border-white/45 px-4 font-bold hover:border-white hover:bg-white/10" onClick={simular}>Simular</button>}</div></div>
        {total > 0 && <div><Mapa aulas={minhas} cursos={meus.cursos} /><p className="mt-3"><strong className="text-2xl">{feitas}</strong> <span className="text-lg">de {total} aulas atribuídas.</span> <span className="opacity-85">Cada quadrado representa uma aula.</span></p></div>}
        {demo && <p className="lg:col-span-2">Demonstração com professores fictícios. <button type="button" className="min-h-10 font-semibold underline decoration-white/50 underline-offset-4 hover:decoration-current" onClick={() => mudar("Cursos e turmas de 2027.1 carregados.", inicial())}>Usar os cursos e turmas reais</button></p>}</div>
        <div data-guia="passos" className="rounded-2xl bg-fundo p-5 text-tinta">{!edita ? <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-xl font-bold">Consulta</h2><p className="mt-1 text-suave">Seu acesso permite acompanhar a distribuição, sem alterá-la.</p></div><button type="button" className={FORTE} onClick={() => irPara({})}>Ver o quadro</button></div>
            : atual ? <Etapas atual={atual} etapas={passos.map((p) => ({ ...p, pronta: !quanto[p.id] && (p.id === "cadastro" || feitas > 0), aberta: quanto[p.id] > 0 && (p.id === "cadastro" || feitas > 0) }))}
                extra={atual === "cadastro" && !erradas.length && !semProfessores && restam ? <button type="button" className={LINK} onClick={() => setCompletando(true)}>Gerar a distribuição mesmo assim</button> : atual === "preencher" && semDono.length ? <button type="button" className={LINK} onClick={() => setPorDisciplina(true)}>Escolher antes quem dá as {semDono.length} disciplinas sem professor no cadastro</button> : null} />
            : total > 0 && provisoria ? <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-xl font-bold">Distribuição provisória</h2><p className="mt-1 max-w-[62ch] text-suave">Todas as aulas têm professor, mas {provisoria === 1 ? "1 professor com aula ainda não informou os dias" : `${provisoria} professores com aula ainda não informaram os dias`} em que pode{provisoria === 1 ? "" : "m"} lecionar. Os horários ainda podem mudar.</p></div><div className="flex flex-wrap items-center gap-x-5 gap-y-2"><button type="button" className={LINK} onClick={() => abrirRelatorio("resumo")}>Ver indicadores</button><button type="button" className={FORTE} onClick={formulario ? abrirEnvios : verProfessores("disponibilidade")}>{formulario ? (enviados ? "Acompanhar respostas" : "Enviar formulário") : "Marcar os dias"}</button></div></div>
            : total > 0 ? <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-xl font-bold">Planejamento concluído</h2><p className="mt-1 text-suave">Todas as aulas têm professor, nos dias que cada um informou, e não há conflito.</p></div><button type="button" className={FORTE} onClick={() => abrirRelatorio("resumo")}>Ver relatórios</button></div> : <p className="text-lg">Estes cursos ainda não têm aulas para distribuir.</p>}</div>
      </section>
      <section aria-label="O que pede decisão"><ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">{decisoes.map((x) => (
        <li key={x.um}>{x.n ? <button type="button" onClick={x.ir} className={`folha flex h-full w-full flex-col items-start !p-4 text-left hover:border-tinta md:!p-5 ${x.erro ? "border-erro" : ""}`}><strong className={`block text-4xl leading-none font-bold ${x.erro ? "text-erro" : ""}`}>{x.n}</strong><span className="mt-2 block leading-snug">{x.n === 1 ? x.um : x.varios}</span></button>
          : <div className="folha h-full !p-4 md:!p-5"><strong aria-hidden className="block text-3xl leading-9 text-certo">✓</strong><span className="mt-2 block leading-snug text-suave">{x.zero}</span></div>}</li>))}</ul>
        <ul aria-label="Totais" className="mt-3 flex flex-wrap gap-x-7 px-1">{numeros.map((x) => <li key={x.nome}><button type="button" onClick={x.ir} className="min-h-11 text-suave hover:underline"><strong className="font-semibold text-tinta">{x.n}</strong> {x.nome}</button></li>)}</ul></section>
        {conflitos.length > 0 && <section id="conflitos" className="folha scroll-mt-6 border-erro"><div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3"><h2 className="text-2xl font-bold">{conta(conflitos.length, "conflito", "conflitos")} para resolver</h2>{edita && <button type="button" data-guia="resolver" className="botao botao-forte" onClick={() => setResolvendo(true)}>Resolver automaticamente</button>}</div>
          <ul className="mt-3 divide-y divide-linha border-y border-linha">{conflitos.map((c, i) => (
            <li key={i} className="flex items-center justify-between gap-4 py-2"><span>{c.texto}</span><button type="button" className="botao shrink-0" onClick={() => (c.aula ? setAula(c.aula.aula.id) : setProf(c.profId))}>Resolver</button></li>))}</ul></section>}
      <div className={`grid items-start gap-4 ${formulario || SERVIDOR ? "xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]" : ""}`}>
        <section data-guia="cursos" className="folha"><div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1"><h2 className="text-2xl font-bold">{meus.filtra ? "Meus cursos" : "Cursos"}</h2><button type="button" className="elo min-h-11" onClick={() => setEscolhendo(true)}>{meus.filtra ? "Mudar meus cursos" : "Ver só os meus cursos"}</button></div>
          <div className="mt-2 divide-y divide-linha border-y border-linha">{meus.cursos.map((c) => {
            const turmas = dados.turmas.filter((t) => t.cursoId === c.id).sort((a, b) => a.periodo - b.periodo || a.numero - b.numero);
            const l = minhas.filter((a) => a.turma.cursoId === c.id), com = l.filter((a) => a.prof).length, ruins = l.filter((a) => a.alertas.length).length;
            if (!l.length) return <div key={c.id} className="flex min-h-16 flex-wrap items-center gap-x-5 gap-y-2 py-3 md:px-2"><h3 className="text-lg font-semibold">{c.nome}</h3><p className="mr-auto text-suave">{!semGrade.includes(c) ? "Sem turmas abertas" : turmas.length ? `${conta(turmas.length, "turma espera", "turmas esperam")} a grade` : "Sem grade cadastrada"}</p>{edita && semGrade.includes(c) && <button type="button" className="botao" onClick={cadastrarGrade(c)}>{temGradePronta(dados, c) ? "Usar a grade pronta" : "Cadastrar grade"}</button>}</div>;
            return <details key={c.id} className="group" open={abertos.includes(c.id)} onToggle={(e) => abrirCurso(c.id, e.currentTarget.open)}>
              <summary className="grid min-h-16 list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 py-3 hover:bg-plano md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_160px_auto] md:px-2 [&::-webkit-details-marker]:hidden">
                <h3 className="text-lg leading-snug font-semibold">{c.nome}</h3><span className="justify-self-end md:order-last"><Seta /></span>
                <span className="self-center"><Medida boas={com - l.filter((a) => a.prof && a.alertas.length).length} ruins={ruins} total={l.length} /></span>
                <span className="text-right whitespace-nowrap text-suave">{com === l.length ? "Completo" : <><strong className="font-semibold text-tinta">{l.length - com}</strong> {l.length - com === 1 ? "pendente" : "pendentes"} de {l.length}</>}{ruins > 0 && <span className="block text-erro">{ruins} em conflito</span>}</span></summary>
              <div className="grid gap-2 pt-1 pb-5 md:px-2">{TURNOS.map((t) => { const doTurno = turmas.filter((x) => x.turno === t.id); return doTurno.length > 0 && (
                <div key={t.id} className="grid grid-cols-[60px_minmax(0,1fr)] gap-x-2"><span className="pt-2 text-suave">{t.nome}</span>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-2">{doTurno.map((x) => <Bloco key={x.id} t={x} aulas={porTurma.get(x.id) ?? []} codigo={codigoTurma(dados, x)} varias={doTurno.filter((y) => y.periodo === x.periodo).length > 1} />)}</div></div>); })}</div></details>; })}</div>
          <p className="mt-2 text-suave">Abra um curso para ver as turmas. Clique em uma turma para montar o quadro dela.</p></section>
        {(formulario || SERVIDOR) && <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
          {formulario && <section className="folha"><h2 className="text-2xl font-bold">Disponibilidade docente</h2>
            {enviados ? <><p className="mt-2"><strong className="text-2xl">{responderam}</strong> de {dados.professores.length} responderam ao formulário</p><div className="mt-2"><Barra valor={responderam} total={dados.professores.length} meta /></div>
              <p className="mt-2 text-suave">{aEnviar ? `${conta(aEnviar, "link ainda não foi enviado", "links ainda não foram enviados")}.` : responderam < enviados ? "Todos os links foram enviados." : "Todos responderam."}</p></> : <p className="mt-1 text-suave">Envie a cada professor um link para informar os dias em que pode lecionar.</p>}
            <button type="button" className="botao mt-4" onClick={abrirEnvios}>{enviados ? "Acompanhar respostas" : "Enviar formulário"}</button></section>}
          {SERVIDOR && <Atividade verTudo={verHistorico} />}</div>}
      </div>
      <div className={`grid items-start gap-4 ${pendencias.length && feitas ? "lg:grid-cols-2" : ""}`}>
        {feitas > 0 && <Equilibrio an={an} abrir={setProf} largo={!pendencias.length} />}
        {pendencias.length > 0 && <section className="folha"><h2 className="text-2xl font-bold">Para melhorar o resultado</h2>
          <ul className="mt-3 divide-y divide-linha border-y border-linha">{pendencias.map((p) => (
            <li key={p.titulo} className="flex items-center justify-between gap-4 py-3"><div><strong className="font-semibold">{p.titulo}</strong><p className="text-suave">{p.porque}</p></div><button type="button" className="botao shrink-0" onClick={p.ir}>{p.acao}</button></li>))}</ul></section>}
      </div>
      </div>
      {resolvendo && <ResolverConflitos escopo={(a) => meus.tem(a.turma.cursoId)} nosCursos={(c) => c.cursos.some(meus.tem)} fechar={() => setResolvendo(false)} />}
      {completando && <Cenarios lugares={[...(meus.filtra ? [{ nome: "Meus cursos", serve: (a: AulaCheia) => meus.tem(a.turma.cursoId) }] : []), { nome: "Todos os cursos e turnos", serve: () => true }]} fechar={() => setCompletando(false)} />}
      {confirmando && <Confirmar serve={(a) => meus.tem(a.turma.cursoId)} fechar={() => setConfirmando(false)} />}
      {porDisciplina && <PorDisciplina serve={(a) => meus.tem(a.turma.cursoId)} fechar={() => setPorDisciplina(false)} />}
      {corrigindo && (() => { const depois = atualizarGrades(dados), ficam = new Set(depois.aulas.map((a) => a.id)), perde = an.aulas.filter((a) => a.prof && !ficam.has(a.aula.id)).length;
        return <Pergunta titulo={`Corrigir ${conta(erradas.length, "turma", "turmas")}?`} texto={`Quem entrou até 2024.2 volta para a matriz com que entrou. ${perde ? `${conta(perde, "aula já com professor sai", "aulas já com professor saem")}, por não existir na matriz da turma.` : "Nada do que você distribuiu se perde."}`} acao="Corrigir" fechar={() => setCorrigindo(false)} confirmar={() => mudar("Matrizes corrigidas.", depois)} />; })()}
      {escolhendo && <MeusCursos fechar={() => setEscolhendo(false)} />}
      {aula && an.porId.has(aula) && <FichaAula id={aula} fechar={() => setAula(null)} />}
      {prof && <FichaProfessor id={prof} fechar={() => setProf(null)} />}
    </>
  );
}
const FORTE = "min-h-12 rounded-lg bg-manha px-5 font-bold text-na-manha hover:brightness-105";
const LINK = "elo min-h-11 text-left font-semibold";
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
