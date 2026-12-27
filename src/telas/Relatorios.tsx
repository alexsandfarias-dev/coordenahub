import { useEffect, useMemo, useState, type ReactNode } from "react";
import { csvAulas } from "../arquivos";
import { useLoja } from "../loja";
import { detalhe, montarMapa, planilhaDoMapa, planilhaDosHorarios } from "../mapa";
import { quadroDe, type ItemQuadro, type Quadro } from "../quadro";
import { useMeus } from "../meus";
import { analisar, chave, horas, limiteDe, nomeSala, type AulaCheia, type Analise } from "../regras";
import { SEM_FILTRO, SEM_SALA, SITUACOES, agrupar, disciplinasDasAulas, filtrarAulas, horasNaCarga, resumir, type FiltroRelatorio, type Grupo, type Visao } from "../relatorio";
import { DIAS, MODALIDADES, TURNOS, horarioDe } from "../tipos";
import { PREVIA, entregar } from "../ui/entregar";
import { gerarXlsx } from "../xlsxSaida";
import { tom } from "../ui/tom";
import { Barra, Cabecalho } from "../ui/pecas";
import { EscolherNaLinha } from "./EscolherNaLinha";
import { Indicadores } from "./Indicadores";
import { FichaAula } from "./FichaAula";
import { EscolherRelatorio } from "./EscolherRelatorio";
import { TODOS, abrirRelatorio, mudarRelatorio, useParteDoEndereco, useRelatorio } from "./filtro";

const PRINCIPAIS: (keyof FiltroRelatorio)[] = ["professor", "curso", "turno"], POR_VEZ = 6;
const VISOES: { id: Visao; titulo: string; sub: string }[] = [
  { id: "professor", titulo: "Aulas por professor", sub: "Lista de aulas e horas de cada professor. Clique em uma aula para alterar." }, { id: "disciplina", titulo: "Aulas por disciplina", sub: "Quem leciona cada disciplina, em todas as turmas. Escolha o professor na própria linha." },
  { id: "turma", titulo: "Aulas por turma", sub: "As disciplinas de cada turma. Escolha o professor na própria linha." }, { id: "mapa", titulo: "Mapa de turmas", sub: "Uma folha por curso e turno. Escolha um curso ou imprima todos." },
  { id: "horarios", titulo: "Horários dos professores", sub: "A semana de cada professor. Escolha um ou imprima todos." }, { id: "semana", titulo: "Semana completa", sub: "Todas as aulas de cada dia, de manhã e à noite." }, { id: "resumo", titulo: "Indicadores", sub: "Ocupação dos professores, dias mais cheios, disciplinas em risco e andamento dos cursos." },
];

export function Relatorios() {
  const pedida = useParteDoEndereco(), v = VISOES.find((x) => x.id === pedida);
  return v ? <Relatorio key={v.id} visao={v.id} titulo={v.titulo} sub={v.sub} /> : <EscolherRelatorio />;
}

function Relatorio({ visao, titulo: padrao, sub }: { visao: Visao; titulo: string; sub: string }) {
  const { dados, pessoa } = useLoja(), edita = !pessoa || !!pessoa.edita;
  const { f: pedido } = useRelatorio();
  const titulo = pedido.situacao === "sem" ? "Aulas sem professor" : pedido.situacao === "conflito" ? "Aulas em conflito" : padrao;
  const meus = useMeus(dados.cursos), f = pedido.curso === TODOS && !meus.filtra ? { ...pedido, curso: "" } : pedido;
  const an = useMemo(() => analisar(dados), [dados]);
  const [aula, setAula] = useState<string | null>(null);
  const [abrirFiltros, setAbrirFiltros] = useState(false);
  const [quantos, setQuantos] = useState(POR_VEZ);
  useEffect(() => setQuantos(POR_VEZ), [visao, pedido]);
  const base = an.aulas.filter((a) => (f.curso ? f.curso === TODOS || a.turma.cursoId === f.curso : meus.tem(a.turma.cursoId)));
  const discs = disciplinasDasAulas(base), aulas = filtrarAulas(base, { ...f, curso: "" });
  const por = (m: Partial<FiltroRelatorio>) => mudarRelatorio({ f: { ...f, ...m } });
  const periodos = dados.cursos.find((c) => c.id === f.curso)?.periodos ?? Math.max(0, ...dados.cursos.map((c) => c.periodos));
  const ordenados = [...dados.professores].sort((a, b) => a.nome.localeCompare(b.nome));
  const filtros: { campo: keyof FiltroRelatorio; nome: string; todos: string; opcoes: { id: string; nome: string }[] }[] = [
    { campo: "professor", nome: "Professor", todos: "Todos os professores", opcoes: ordenados },
    { campo: "disciplina", nome: "Disciplina", todos: "Todas as disciplinas", opcoes: discs },
    { campo: "curso", nome: "Curso", todos: meus.filtra ? "Meus cursos" : "Todos os cursos", opcoes: meus.filtra ? [{ id: TODOS, nome: "Todos os cursos" }, ...dados.cursos] : dados.cursos },
    { campo: "turno", nome: "Turno", todos: "Manhã e noite", opcoes: TURNOS },
    { campo: "periodo", nome: "Período", todos: "Todos os períodos", opcoes: Array.from({ length: periodos }, (_, i) => ({ id: String(i + 1), nome: `${i + 1}º período` })) },
    { campo: "modalidade", nome: "Modalidade", todos: "Todas as modalidades", opcoes: Object.entries(MODALIDADES).map(([id, nome]) => ({ id, nome })) },
    ...(dados.salas.length ? [{ campo: "sala" as const, nome: "Sala", todos: "Todas as salas", opcoes: [...dados.salas.map((s) => ({ id: s.id, nome: nomeSala(s) })), { id: SEM_SALA, nome: "Sem sala" }] }] : []),
    { campo: "situacao", nome: "Situação", todos: "Qualquer situação", opcoes: Object.entries(SITUACOES).map(([id, nome]) => ({ id, nome })) },
  ];
  const principais = filtros.filter((x) => PRINCIPAIS.includes(x.campo)).sort((a, b) => PRINCIPAIS.indexOf(a.campo) - PRINCIPAIS.indexOf(b.campo)), outros = filtros.filter((x) => !PRINCIPAIS.includes(x.campo)), todosFiltros = abrirFiltros || outros.some((x) => x.campo !== "situacao" && f[x.campo]);
  const ativos = filtros.filter((x) => f[x.campo]).map((x) => ({ campo: x.campo, nome: x.opcoes.find((o) => o.id === f[x.campo])?.nome ?? "" }));
  const sem = aulas.filter((a) => !a.prof).length, profs = new Set(aulas.flatMap((a) => a.prof?.id ?? [])).size, conflitos = aulas.filter((a) => a.alertas.length).length;
  const fatos = [[aulas.length, aulas.length === 1 ? "aula" : "aulas"], [horas(horasNaCarga(dados, aulas)), "por semana na carga"], [profs, profs === 1 ? "professor" : "professores"], [sem, "sem professor"], [conflitos, "em conflito"]] as const;
  const professor = f.professor ? dados.professores.find((p) => p.id === f.professor) : undefined;

  const mapa = visao === "mapa", horarios = visao === "horarios", folhas = mapa || horarios;
  // O papel deitado vale para o documento inteiro: em só uma parte, sobraria uma página em branco.
  useEffect(() => { document.body.classList.toggle("deitada", folhas); return () => document.body.classList.remove("deitada"); }, [folhas]);
  // Os filtros escolhem os professores; o quadro de cada um traz sempre todas as aulas dele.
  const quadros = horarios ? [...new Set(aulas.flatMap((a) => a.prof?.id ?? []))].flatMap((id) => quadroDe(dados, an, id) ?? []).sort((a, b) => a.nome.localeCompare(b.nome)) : [];
  const excel = () => entregar(`${mapa ? "mapa-de-turmas" : "horarios-dos-professores"}-${dados.semestre}.xlsx`, gerarXlsx(mapa ? planilhaDoMapa(dados, montarMapa(dados, aulas)) : planilhaDosHorarios(dados, quadros)), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

  const campoFiltro = (x: (typeof filtros)[number]) => (
    <label key={x.campo}><span className="rotulo">{x.nome}</span>
      <select className={`campo ${f[x.campo] ?"border-principal font-medium" :""}`} value={f[x.campo]} onChange={(e) => por({ [x.campo]: e.target.value, ...(x.campo === "curso" ? { disciplina: "", periodo: "" } : {}) })}>
        <option value="">{x.todos}</option>{x.opcoes.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}</select></label>);

  return (
    <div className="pagina">
      <a href="#relatorios" className="mb-2 inline-flex min-h-11 items-center gap-2 font-medium text-sm text-suave hover:text-tinta print:hidden"><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m15 6-6 6 6 6" /></svg>Todos os relatórios</a>
      <Cabecalho titulo={folhas ? <span className="print:hidden">{titulo}</span> : <>{titulo}<span className="hidden print:inline">, {dados.semestre}</span></>} sub={edita ? (pedido.situacao === "conflito" ? "Clique em Resolver para trocar o dia ou o professor." : sub) : sub.replace(/ (Clique em uma aula para alterar|Escolha o professor na própria linha)\./, "")}>
        <button type="button" className="botao print:hidden" disabled={!aulas.length} onClick={() => folhas && !PREVIA ? excel() : entregar(`relatorio-${dados.semestre}.csv`, csvAulas(dados, aulas), "text/csv")}>{PREVIA ? "Copiar planilha" : folhas ? "Baixar Excel" : "Baixar planilha"}</button>
        {!PREVIA && <button type="button" className="botao botao-forte print:hidden" disabled={!aulas.length} onClick={() => print()}>Imprimir ou PDF</button>}</Cabecalho>
      <div className="folha">

      <div className="pb-5 print:hidden"><div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]">{principais.map(campoFiltro)}
        {!outros.some((x) => x.campo !== "situacao" && f[x.campo]) && <button type="button" className="botao self-end" aria-expanded={todosFiltros} onClick={() => setAbrirFiltros(!abrirFiltros)}>{todosFiltros ? "Menos filtros" : "Mais filtros"}</button>}</div>
        {todosFiltros && <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{outros.map(campoFiltro)}</div>}</div>
      {ativos.length > 0 && <><div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">{ativos.map((a) => <button key={a.campo} type="button" className="min-h-10 rounded-lg bg-plano px-3 font-medium hover:line-through" aria-label={`Retirar filtro ${a.nome}`} onClick={() => por({ [a.campo]: "" })}>{a.nome} <span aria-hidden className="text-sm text-suave">✕</span></button>)}
        <button type="button" className="elo min-h-10 px-2" onClick={() => mudarRelatorio({ f: SEM_FILTRO })}>Limpar filtros</button></div></>}
      {(ativos.length > 0 || meus.filtra) && <p className={`mb-3 hidden ${folhas ? "" : "print:block"}`}>Filtros: {[...ativos.map((a) => a.nome), ...(meus.filtra && !f.curso ? meus.cursos.map((c) => c.nome) : [])].join(", ")}</p>}

      <dl aria-live="polite" className={`mb-8 flex flex-wrap gap-x-8 gap-y-3 rounded-xl bg-plano px-5 py-4 print:bg-transparent print:px-0 ${folhas ? "print:hidden" : ""}`}>{fatos.map(([n, t]) => { const s = t === "sem professor" ? "sem" : t === "em conflito" ? "conflito" : "", numero = <dd className={`numero ${t === "em conflito" && n ? "text-erro" : ""}`}>{n}</dd>; return (
        <div key={t} className="relative flex flex-col-reverse"><dt className="text-sm text-suave">{s && !!n && f.situacao !== s ? <button type="button" className="elo text-left before:absolute before:-inset-2 before:content-[''] hover:text-tinta" aria-label={`Mostrar só as aulas ${t}`} onClick={() => por({ situacao: s })}>{t}</button> : t}</dt>{numero}</div>); })}</dl>

      {professor && !folhas && <p className="mb-6 max-w-[90ch]"><strong>{professor.nome}</strong> {professor.disciplinas.length ? `já lecionou ${professor.disciplinas.join(", ")}.` : "ainda não tem disciplinas no cadastro."} Limite de {horas(limiteDe(professor))} por semana.</p>}
      {!aulas.length ? <div className="border-t border-linha py-8"><h2 className="titulo-secao">{professor && !an.cargas.get(professor.id)?.aulas.length ? `${professor.nome} ainda não tem aulas em ${dados.semestre}` : "Nenhuma aula com esses filtros"}</h2><p className="mt-1 text-sm text-suave">{professor ? "Atribua as aulas em Distribuição ou retire o filtro de professor." : "Retire um dos filtros para ver mais aulas."}</p></div>
        : visao === "resumo" ? <Resumo aulas={aulas} parcial={aulas.length < an.aulas.length} /> : visao === "mapa" ? <Mapa aulas={aulas} abrir={setAula} /> : horarios ? <Horarios quadros={quadros} /> : visao === "semana" ? <Semana aulas={aulas} abrir={setAula} />
        : (() => { const grupos = agrupar(aulas, visao); return <><div className="grid gap-8 print:gap-5">{grupos.map((g, i) => <Bloco key={g.id || "sem"} g={g} visao={visao} an={an} edita={edita} abrir={setAula} soNoPapel={i >= quantos} />)}</div>
          {grupos.length > quantos && <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-linha pt-5 print:hidden"><button type="button" className="botao" onClick={() => setQuantos(quantos + 20)}>Mostrar mais</button><p className="text-sm text-suave">{quantos} de {grupos.length}. A impressão e a planilha trazem todos.</p></div>}</>; })()}
      </div>
      {aula && an.porId.has(aula) && <FichaAula id={aula} fechar={() => setAula(null)} />}
    </div>
  );
}

const dia = (a: AulaCheia) => (a.aula.dia ? DIAS[a.aula.dia - 1].curto : a.disc.modalidade === "PRE" ? "sem dia" : MODALIDADES[a.disc.modalidade]);
const Turno = ({ a }: { a: AulaCheia }) => <span className={`selo ${a.turma.turno === "M" ? "bg-principal-claro text-na-principal-claro" : "bg-principal text-na-principal"}`}>{a.turma.turno === "M" ? "Manhã" : "Noite"}</span>;

function Bloco({ g, visao, an, edita, abrir, soNoPapel }: { /** Fora da tela por enquanto, mas presente na impressão. */ soNoPapel: boolean; an: Analise; edita: boolean; g: Grupo; visao: "professor" | "disciplina" | "turma"; abrir: (id: string) => void }) {
  const { dados } = useLoja();
  const cargas = an.cargas;
  const [todas, setTodas] = useState(false);
  const h = horasNaCarga(dados, g.aulas), prof = visao === "professor" ? dados.professores.find((p) => p.id === g.id) : undefined;
  const sem = g.aulas.filter((a) => !a.prof).length;
  const turma = visao === "turma" ? g.aulas[0].turma : undefined;
  const sabem = visao === "disciplina" ? dados.professores.filter((p) => p.disciplinas.some((x) => chave(x) === g.id)).map((p) => p.nome) : [];
  const nota = visao === "professor" ? (g.pendente ? "" : `${h < cargas.get(g.id)!.horas ? `${horas(h)} nestas aulas e ${horas(cargas.get(g.id)!.horas)} no total` : `${horas(h)} por semana`}${prof ? `, limite de ${horas(limiteDe(prof))}` : ""}`) : `${sem ? `${sem} sem professor` : "todas com professor"}${turma ? `, ${turma.periodo}º período` : ""}`;
  const naTela = todas || g.aulas.length <= 12 ? g.aulas.length : 10;
  const colunas = [visao !== "disciplina" && "Disciplina", visao !== "turma" && "Turma", visao !== "turma" && "Turno", "Dia", dados.salas.length > 0 && "Sala", "Horas", (visao !== "professor" || g.pendente) && "Professor"].filter(Boolean) as string[];
  const celula = (c: string, a: AulaCheia, visivel: boolean): ReactNode => c === "Disciplina" ? a.disc.nome : c === "Turma" ? `${a.codigo}${a.junto ? `, junto de ${a.junto}` : ""}` : c === "Turno" ? <Turno a={a} /> : c === "Dia" ? dia(a) : c === "Sala" ? a.sala?.nome ?? <span className="text-sm text-suave">sem sala</span> : c === "Horas" ? <>{horas(a.horas)}{!dados.contam.includes(a.disc.modalidade) && <span className="text-sm text-suave"> fora da carga</span>}</>  : a.prof ? (edita && a.alertas.length ? <span className="flex flex-wrap items-center gap-x-3">{a.prof.nome}<button type="button" className="botao print:hidden" aria-label={`Resolver ${a.disc.nome}, ${a.codigo}`} onClick={() => abrir(a.aula.id)}>Resolver</button></span> : a.prof.nome)
    : edita && visivel && !a.junto ? <EscolherNaLinha a={a} an={an} abrir={abrir} /> : <span className="text-sm text-suave">Sem professor</span>;
  return (
    <section className={`${g.aulas.length <= 25 ? "break-inside-avoid-page" : ""} ${soNoPapel ? "hidden print:block" : ""}`}><div className="mb-1 flex flex-wrap items-baseline gap-x-4"><h2 className="titulo-secao">{g.nome}</h2><p className="text-sm text-suave">{g.aulas.length === 1 ? "1 aula" : `${g.aulas.length} aulas`}{nota && <>, <span className={visao !== "professor" && !sem ? "text-certo" : ""}>{nota}</span></>}</p></div>
      {sabem.length > 0 && <p className="mb-2 text-sm text-suave">Já lecionaram: {sabem.join(", ")}</p>}
      <table className="tabela w-full border-collapse text-left"><thead className="hidden md:table-header-group print:table-header-group"><tr className="border-b border-linha text-sm text-suave">{colunas.map((c) => <th key={c} scope="col" className={`py-2 pr-4 font-normal first:pl-2 ${c === "Horas" ? "text-right" : ""} ${LARGURA[c]}`}>{c}</th>)}</tr></thead>
        <tbody>{g.aulas.map((a, linha) => <tr key={a.aula.id} className={`${linha < naTela ? "flex md:table-row" : "hidden"} flex-wrap items-center gap-x-3 border-b border-linha py-2 md:py-0 print:table-row ${a.alertas.length ? "bg-erro-claro" : "hover:bg-plano"}`}>{colunas.map((c, i) => <td key={c} className={`md:py-1 md:pr-4 print:py-1 ${colunas[i] === "Horas" ? "md:text-right" : ""} ${i === 0 ? "w-full font-medium md:w-auto md:first:pl-2" : ""}`}>
          {i === 0 ? <button type="button" className="min-h-10 text-left hover:underline print:min-h-0" onClick={() => abrir(a.aula.id)}>{celula(c, a, false)}{a.alertas.length > 0 && <span className="block text-base font-normal text-erro">{a.alertas.join(" ")}</span>}</button> : celula(c, a, !soNoPapel && linha < naTela)}</td>)}</tr>)}</tbody></table>
      {naTela < g.aulas.length && <button type="button" className="elo mt-2 min-h-10 print:hidden" onClick={() => setTodas(true)}>Mostrar as {g.aulas.length} aulas</button>}
    </section>
  );
}
const LARGURA: Record<string, string> = { Disciplina: "", Turma: "w-[23%]", Turno: "w-[100px]", Dia: "w-[110px]", Sala: "w-[130px]", Horas: "w-[160px]", Professor: "w-[26%]" };

/** Uma folha por curso e turno. Impressa, cada uma começa em página nova, com o papel deitado. */
function Mapa({ aulas, abrir }: { aulas: AulaCheia[]; abrir: (id: string) => void }) {
  const { dados } = useLoja();
  const cartao = (a: AulaCheia) => <button key={a.aula.id} type="button" onClick={() => abrir(a.aula.id)} style={tom(a.disc.nome)} className={`w-full rounded-lg border px-2 py-2 text-left text-sm leading-tight hover:border-principal print:px-2 print:py-1 print:text-papel ${a.alertas.length ? "border-erro bg-erro-claro" : a.prof ? "cor" : "border-dashed border-borda-botao"}`}><span className="block font-medium hyphens-auto">{a.disc.nome}</span><span className="block text-sm text-suave">{detalhe(a)}</span></button>;
  return (
    <div className="grid grid-cols-1 gap-8 print:block">{montarMapa(dados, aulas).map((f) => { const semDia = f.linhas.some((l) => l.semDia.length); return (
      <section key={f.id} className="folha-mapa"><h2 className="titulo-cartao mb-2">{f.curso}, {f.turno === "M" ? "manhã" : "noite"}<span className="font-normal text-sm text-suave">, {horarioDe(f.turno)}, {dados.semestre}</span></h2>
        <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0 print:overflow-visible"><table className="w-full min-w-[980px] table-fixed border-collapse print:min-w-0"><thead><tr className={f.turno === "M" ? "bg-principal-claro text-na-principal-claro" : "bg-principal text-na-principal"}><th scope="col" className="w-[112px] border border-linha p-2 text-left print:w-[100px] print:p-1">Turma</th>{DIAS.map((d) => <th key={d.n} scope="col" className="border border-linha p-2 print:p-1">{d.curto}</th>)}{semDia && <th scope="col" className="w-[17%] border border-linha p-2 print:p-1">{f.linhas.every((l) => l.semDia.every((a) => a.disc.modalidade === "EAD")) ? "EAD" : "Sem dia definido"}</th>}</tr></thead>
          <tbody>{f.linhas.map((l) => <tr key={l.turma.id} className="break-inside-avoid align-top"><th scope="row" className="border border-linha p-2 text-left leading-tight print:p-1">{l.codigo}<span className="block font-normal text-sm text-suave">{l.turma.periodo}º período</span></th>{[...l.dias, ...(semDia ? [l.semDia] : [])].map((c, i) => <td key={i} className="border border-linha p-1 print:p-1"><div className="grid gap-1 print:gap-1">{c.map(cartao)}</div></td>)}</tr>)}</tbody></table></div></section>); })}</div>
  );
}

/** O quadro de cada professor. Impresso, nenhum é cortado entre duas páginas. */
function Horarios({ quadros }: { quadros: Quadro[] }) {
  const [separados, setSeparados] = useState(false);
  const itens = (l: ItemQuadro[]) => <div className="grid gap-2">{l.map((i, k) => <div key={k} style={tom(i.disciplina)} className="cor rounded-lg border px-2 py-2 text-sm leading-tight print:px-2 print:py-1 print:text-papel"><span className="block font-medium hyphens-auto">{i.disciplina}</span><span className="block text-sm text-suave">{[i.turmas.join(" e "), i.sala, i.tipo].filter(Boolean).join(", ")}</span></div>)}</div>;
  if (!quadros.length) return <p>Nenhum professor nestas aulas ainda. Gere a distribuição ou retire um filtro.</p>;
  return (
    <>
      {quadros.length > 1 && <label className="mb-5 flex min-h-11 cursor-pointer items-center gap-3 print:hidden"><input type="checkbox" className="size-5 accent-principal" checked={separados} onChange={(e) => setSeparados(e.target.checked)} />Imprimir um professor por página</label>}
      <div className="grid grid-cols-1 gap-8 print:block">{quadros.map((q) => (
        <section key={q.id} className={`break-inside-avoid print:mb-5 ${separados ? "folha-mapa" : ""}`}><div className="mb-2 flex flex-wrap items-baseline gap-x-4 print:mb-1"><h2 className="titulo-secao print:text-sm">{q.nome}</h2><p className="text-sm text-suave">{horas(q.horas)} por semana<span className="hidden print:inline">, {q.semestre}</span></p></div>
          {q.turnos.length > 0 && <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0 print:overflow-visible"><table className="w-full min-w-[900px] table-fixed border-collapse print:min-w-0"><thead><tr className="bg-plano"><th scope="col" className="w-[96px] border border-linha p-2 text-left print:w-[74px] print:p-1">Turno</th>{DIAS.map((d) => <th key={d.n} scope="col" className="border border-linha p-2 print:p-1">{d.curto}</th>)}</tr></thead>
            <tbody>{q.turnos.map((t) => <tr key={t.id} className="align-top"><th scope="row" className={`border border-linha p-2 text-left print:p-1 ${t.id === "M" ? "bg-principal-claro text-na-principal-claro" : "bg-principal text-na-principal"}`}>{t.nome}<span className="block text-xs leading-tight font-normal print:text-papel">{t.horario}</span></th>{t.dias.map((l, i) => <td key={i} className="border border-linha p-1 print:p-1">{itens(l)}</td>)}</tr>)}</tbody></table></div>}
          {q.semDia.length > 0 && <p className="mt-2 text-sm text-suave print:mt-1"><strong className="font-medium text-tinta">{q.semDia.every((i) => i.tipo === "EAD") ? "EAD:" : "Sem dia definido:"}</strong> {q.semDia.map((i) => `${i.disciplina} (${[i.turmas.join(" e "), i.tipo].filter(Boolean).join(", ")})`).join("; ")}</p>}</section>))}</div>
    </>
  );
}

function Semana({ aulas, abrir }: { aulas: AulaCheia[]; abrir: (id: string) => void }) {
  const cartao = (a: AulaCheia) => <button key={a.aula.id} type="button" onClick={() => abrir(a.aula.id)} className={`w-full rounded-lg border px-3 py-2 text-left text-base leading-snug hover:border-principal ${a.alertas.length ? "border-erro bg-erro-claro" : a.prof ? "border-transparent bg-cartao" : "border-dashed border-borda-botao"}`}>
    <span className="block font-medium hyphens-auto">{a.disc.nome}</span><span className="block text-sm text-suave">{a.codigo}</span><span className="block text-sm text-suave">{a.prof?.nome ?? "Sem professor"}</span></button>;
  const semDia = aulas.filter((a) => !a.aula.dia);
  const naSemana = aulas.length - semDia.length;
  return (
    <div className="grid gap-8">
      {naSemana ? TURNOS.map((t) => { const l = aulas.filter((a) => a.turma.turno === t.id && a.aula.dia); return l.length > 0 && (
        <section key={t.id}><h2 className={`titulo-cartao mb-2 rounded-lg px-4 py-2 ${t.id ==="M"? "bg-principal-claro text-na-principal-claro" : "bg-principal text-na-principal"}`}>{t.nome}</h2>
          <div className="grid gap-3 md:grid-cols-6 md:gap-2 print:grid-cols-6 print:gap-1">{DIAS.map((d) => { const c = l.filter((a) => a.aula.dia === d.n); return (
            <div key={d.n} className={`md:rounded-xl md:bg-plano md:p-2 ${c.length ? "" : "hidden md:block print:block"}`}><h3 className="titulo-cartao mb-2 flex justify-between md:px-1"><span>{d.curto}</span>{c.length > 0 && <span className="font-normal text-sm text-suave">{c.length}</span>}</h3><div className="grid gap-2">{c.map(cartao)}</div></div>); })}</div></section>); })
        : <p>Nenhuma destas aulas tem dia definido. Marque os dias em Distribuição para ver a semana montada.</p>}
      {semDia.length > 0 && <details open={!naSemana && semDia.length <= 24} className="border-t border-linha pt-3"><summary className="min-h-11 content-center text-lg font-medium">Sem dia definido ({semDia.length})</summary><div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{semDia.map(cartao)}</div></details>}
    </div>
  );
}

function Resumo({ aulas, parcial }: { aulas: AulaCheia[]; parcial: boolean }) {
  const { dados } = useLoja();
  const { f } = useRelatorio();
  const linhas = resumir(dados, aulas), grupos = agrupar(aulas, "professor").filter((g) => !g.pendente).map((g) => ({ g, h: horasNaCarga(dados, g.aulas) })).sort((a, b) => b.h - a.h);
  const maior = Math.max(1, ...grupos.map((x) => x.h));
  const ver = (visao: Visao, m: Partial<FiltroRelatorio>) => abrirRelatorio(visao, { ...f, ...m });
  return (
    <div className="grid gap-8">
      <Indicadores aulas={aulas} parcial={parcial} />
      <section><h2 className="titulo-secao mb-1">Cursos</h2><ul className="lista divide-y divide-linha border-y border-linha">{linhas.map((l) => (
        <li key={l.id}><button type="button" onClick={() => ver("turma", { curso: l.id })} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-8 gap-y-1 py-3 text-left hover:bg-plano md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_210px] md:px-2">
          <span><strong className="font-medium">{l.nome}</strong><span className="block text-sm text-suave">{l.turmas === 1 ? "1 turma" : `${l.turmas} turmas`}, {horas(l.horas)} por semana{l.conflitos ? <span className="text-erro">, {l.conflitos} em conflito</span> : ""}</span></span>
          <span className="text-right md:order-last">{l.com} de {l.aulas}<span className="hidden md:inline"> com professor</span></span><span className="col-span-2 md:col-span-1"><Barra valor={l.com} total={l.aulas} meta /></span></button></li>))}</ul></section>
      <section><h2 className="titulo-secao mb-1">Horas por professor</h2>{parcial && grupos.length > 0 && <p className="mb-2 text-sm text-suave">Somam só as aulas deste filtro.</p>}{grupos.length ? <ul className="gap-x-8 md:columns-2">{grupos.map(({ g, h }) => (
        <li key={g.id} className="break-inside-avoid"><button type="button" onClick={() => ver("professor", { professor: g.id })} className="grid min-h-10 w-full grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_64px] items-center gap-3 rounded-lg text-left hover:bg-plano md:px-2"><span className="truncate">{g.nome}</span><Barra valor={h} total={maior} /><span className="text-right text-sm text-suave">{horas(h)}</span></button></li>))}</ul>
        : <p className="text-sm text-suave">Nenhuma destas aulas tem professor ainda.</p>}</section>
    </div>
  );
}
