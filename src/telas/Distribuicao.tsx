import { useMemo, useState, type CSSProperties, type DragEvent, type ReactNode } from "react";
import { criarTurma, disciplinasDe, excluirTurma, matrizesDe, moverAula, trocarMatriz } from "../acoes";
import { matrizPara } from "../exemplo";
import { mudar, simular, useLoja } from "../loja";
import { incompleta, useMeus } from "../meus";
import { analisar, codigoTurma, nomeSala, type AulaCheia } from "../regras";
import { DIAS, MODALIDADES, TURNOS, nomeDia, nomeMatriz, type Turma, type Turno } from "../tipos";
import { Cabecalho, Gaveta, Opcoes, Pergunta } from "../ui/pecas";
import { Menu } from "../ui/Menu";
import { tom } from "../ui/tom";
import { Cenarios, type Lugar } from "./Cenarios";
import { FichaAula } from "./FichaAula";
import { FichaProfessor } from "./Professores";
import { SemDia, SemanaProfessores } from "./SemanaProfessores";
import { RemoverDistribuicao } from "./RemoverDistribuicao";
import { CadastrarSalas, SalasDasTurmas } from "./Salas";
import { Versoes } from "./Versoes";
import { abrirRelatorio, filtrar, useFiltro } from "./filtro";

export function Distribuicao() {
  const { dados, pessoa, simulacao } = useLoja(), edita = !pessoa || pessoa.edita;
  const f = useFiltro(), comVersoes = dados.versoes.length > 0 || dados.aulas.some((a) => a.professorId);
  const an = useMemo(() => analisar(dados), [dados]);
  const [aula, setAula] = useState<string | null>(null);
  const [salas, setSalas] = useState<"cadastro" | "turmas" | null>(null);
  const [nova, setNova] = useState(false);
  const [completando, setCompletando] = useState(false);
  const [removendo, setRemovendo] = useState(false);
  const [excluir, setExcluir] = useState<string | null>(null);
  const [trocando, setTrocando] = useState<string | null>(null);
  const [soPendentes, setSoPendentes] = useState(false);
  const [prof, setProf] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const meus = useMeus(dados.cursos), outros = dados.cursos.filter((c) => !meus.tem(c.id));
  const porProf = f.ver === "professores";
  const curso = dados.cursos.find((c) => c.id === f.curso) ?? meus.cursos[0];
  const porTurma = f.ver === "turmas", porSala = f.ver === "salas", matrizes = curso ? matrizesDe(dados, curso.id) : [];

  const mover = (id: string, dia: number | null) => {
    const a = an.porId.get(id);
    if (a && a.aula.dia !== dia) mudar(dia ? `${a.disc.nome} foi para ${nomeDia(dia)}.` : `${a.disc.nome} ficou sem dia.`, moverAula(dados, id, dia));
  };
  const cartao = (a: AulaCheia) => <Cartao key={a.aula.id} a={a} rotulo={porTurma ? "professor" : "ambos"} apagado={filtrando && !pede(a)} abrir={() => setAula(a.aula.id)} arrastar={porTurma ? setArrastando : undefined} />;

  if (!curso) return <div className="pagina"><h1 className="text-3xl font-semibold">Cadastre um curso primeiro</h1><p className="mt-2 text-suave">As turmas e o quadro nascem das disciplinas do curso.</p><a className="botao botao-forte mt-5" href="#cursos">Cadastrar curso</a></div>;

  const turmas = dados.turmas.filter((t) => t.cursoId === curso.id && t.turno === f.turno).sort((a, b) => a.periodo - b.periodo || a.numero - b.numero);
  const linhas: { id: string; nome: string; sub: string; aulas: AulaCheia[]; turma?: Turma }[] = porTurma
    ? turmas.map((t) => ({ id: t.id, nome: codigoTurma(dados, t), sub: `${t.periodo}º período${t.matriz ? `, matriz ${t.matriz}` : ""}${t.salaId ? `, ${nomeSala(dados.salas.find((s) => s.id === t.salaId)!).toLowerCase()}` : ""}`, aulas: an.aulas.filter((a) => a.turma.id === t.id), turma: t }))
    : porSala ? dados.salas.map((s) => { const l = an.aulas.filter((a) => a.sala?.id === s.id && a.turma.turno === f.turno && a.aula.dia && !a.junto), dias = new Set(l.map((a) => a.aula.dia)).size; return { id: s.id, nome: nomeSala(s), sub: dias ? `${dias} de 6 dias` : "Livre", aulas: l }; })
    : [];
  const pede = (a: AulaCheia) => incompleta(a) || a.alertas.length > 0;
  const pendentes = porTurma ? linhas.reduce((n, l) => n + l.aulas.filter(pede).length, 0) : 0, filtrando = soPendentes && porTurma && pendentes > 0;
  /** Sábado só ocupa espaço quando há aula nele. */
  const dias = DIAS.filter((d) => d.n < 6 || linhas.some((l) => l.aulas.some((a) => a.aula.dia === 6)));
  const vistas = filtrando ? linhas.filter((l) => l.aulas.some(pede)) : linhas;

  /** Onde gerar ou remover: do que está na tela até tudo. */
  const lugares: Lugar[] = [{ nome: `${curso.nome}, ${f.turno === "M" ? "manhã" : "noite"}`, serve: (a) => a.turma.cursoId === curso.id && a.turma.turno === f.turno }, ...(meus.filtra ? [{ nome: "Meus cursos", serve: (a: AulaCheia) => meus.tem(a.turma.cursoId) }] : []), { nome: "Todos os cursos e turnos", serve: () => true }];

  return (
    <>
      <div className="pagina">
      <Cabecalho titulo="Distribuição" sub={porSala ? "Veja onde cada sala está ocupada e onde há espaço." : porTurma ? "Clique em uma aula para escolher o professor. No computador, arraste para mudar o dia." : "A semana de cada professor, de manhã e à noite. Clique em uma aula para alterar."}>
        {porTurma && pendentes > 0 && <button type="button" data-guia="pendentes" aria-pressed={soPendentes} className="botao aria-pressed:border-principal aria-pressed:bg-plano" onClick={() => setSoPendentes(!soPendentes)}>{soPendentes ? "Mostrar todas as turmas" : <>Só pendentes <span className="rounded-md bg-aviso px-1.5 text-sm text-na-aviso">{pendentes}</span></>}</button>}
        <Menu rotulo="Mais opções" guia="mais-opcoes" itens={[
          ...(edita ? [{ nome: "Nova turma", texto: `Em ${curso.nome}.`, ir: () => setNova(true) }] : []),
          ...(edita && !simulacao ? [{ nome: "Simular", texto: "Teste em uma cópia só sua.", ir: simular }] : []),
          { nome: "Versões", texto: comVersoes ? "Guarde, compare ou volte a uma anterior." : "Aparecem quando houver aulas com professor.", parado: !comVersoes, ir: () => document.getElementById("versoes")?.scrollIntoView({ behavior: "smooth" }) },
          ...(edita ? [{ nome: "Salas das turmas", texto: "Cadastre as salas e indique a de cada turma.", ir: () => (dados.salas.length ? setSalas("turmas") : setSalas("cadastro")) }] : []),
          { nome: "Mapa para imprimir", texto: "Uma folha por curso e turno.", ir: () => abrirRelatorio("mapa", { curso: curso.id }) },
          ...(edita ? [{ nome: "Remover distribuição", texto: "Tira professor e dia das aulas.", perigo: true, parado: !dados.aulas.some((a) => a.professorId || a.dia), ir: () => setRemovendo(true) }] : []),
        ]} />
        {edita && <button type="button" data-guia="gerar" className="botao botao-forte" onClick={() => setCompletando(true)}>Gerar distribuição</button>}</Cabecalho>
      <div className="folha mb-4 flex flex-wrap items-center gap-3 !p-3">
        {porTurma ? <select aria-label="Curso" value={curso.id} onChange={(e) => filtrar({ curso: e.target.value })} className="campo w-auto max-w-full min-w-0 text-lg! font-semibold">{outros.length ? <><optgroup label="Meus cursos">{meus.cursos.map(opcao)}</optgroup><optgroup label="Outros cursos">{outros.map(opcao)}</optgroup></> : meus.cursos.map(opcao)}</select>
          : <p className="flex min-h-11 items-center px-2 text-lg font-semibold">{porSala ? "Uso das salas" : meus.filtra ? "Professores dos meus cursos" : "Semana dos professores"}</p>}
        <div className="flex flex-wrap gap-3 md:ml-auto">
          {!porProf && <Opcoes<Turno> rotulo="Turno" valor={f.turno} opcoes={TURNOS} mudar={(turno) => filtrar({ turno })} />}
          <span data-guia="ver-por"><Opcoes rotulo="Ver por" valor={f.ver} opcoes={[{ id: "turmas", nome: "Turmas" }, { id: "professores", nome: "Professores" }, { id: "salas", nome: "Salas" }]} mudar={(ver) => filtrar({ ver })} /></span>
        </div>
      </div>
      <div className="folha">
        {porSala && dados.salas.length > 0 && <div className="mb-5 flex flex-wrap items-center gap-3"><button type="button" className="botao botao-forte" onClick={() => setSalas("turmas")}>Salas das turmas</button><button type="button" className="botao" onClick={() => setSalas("cadastro")}>Cadastrar salas</button></div>}
        {porProf ? <SemanaProfessores an={an} serve={meus.tem} filtra={meus.filtra} abrirAula={setAula} abrirProfessor={setProf} /> : linhas.length ? <div className="grid gap-4 md:gap-0" style={{ "--dias": dias.length } as CSSProperties}>
          <div aria-hidden className="sticky top-[var(--faixa,0px)] z-10 hidden grid-cols-[120px_repeat(var(--dias),minmax(0,1fr))] gap-1.5 bg-fundo py-2 font-semibold text-suave md:grid"><span />{dias.map((d) => <span key={d.n} className="px-2">{d.curto}</span>)}</div>
          {vistas.map((l) => { const semDia = l.aulas.filter((a) => !a.aula.dia), ead = semDia.filter((a) => a.disc.modalidade === "EAD"), soltas = semDia.filter((a) => a.disc.modalidade !== "EAD"); return (
            <section key={l.id} id={l.turma ? `turma-${l.id}` : undefined} aria-label={l.nome} className="grid gap-1.5 border-t border-linha pt-3 pb-4 md:grid-cols-[120px_repeat(var(--dias),minmax(0,1fr))]">
              <div className="flex items-baseline justify-between gap-3 md:block md:pr-2"><div><h2 className="text-base font-semibold">{l.nome}</h2>{l.sub && <p className="text-xs text-suave">{l.sub}</p>}</div>
                {l.turma && <details className="text-right md:text-left"><summary className="min-h-10 list-none content-center text-suave underline decoration-linha underline-offset-4 hover:decoration-current [&::-webkit-details-marker]:hidden" aria-label={`Opções da turma ${l.nome}`}>Opções</summary><div className="flex gap-3 md:block">{matrizes.length > 1 && <button type="button" className="elo block min-h-10 text-left text-suave" aria-label={`Trocar a matriz da turma ${l.nome}`} onClick={() => setTrocando(l.id)}>Trocar matriz</button>}<button type="button" className="elo min-h-10 text-suave" aria-label={`Excluir turma ${l.nome}`} onClick={() => setExcluir(l.id)}>Excluir turma</button></div></details>}</div>
              {dias.map((d) => { const aqui = l.aulas.filter((a) => a.aula.dia === d.n); const daLinha = !!arrastando && l.aulas.some((a) => a.aula.id === arrastando); return (
                <Alvo key={d.n} ativo={porTurma && daLinha} soltar={(id) => mover(id, d.n)} className={`grid grid-cols-[44px_minmax(0,1fr)] items-start gap-1.5 rounded-xl md:flex md:min-h-18 md:flex-col md:bg-plano md:p-1.5 ${aqui.length ? "" : "hidden border-linha md:flex md:border md:border-dashed"}`}>
                  <span className="pt-2.5 font-semibold text-suave md:hidden">{d.curto}</span><div className="grid w-full grid-cols-1 gap-1.5">{aqui.map(cartao)}</div></Alvo>); })}
              {(soltas.length > 0 || (arrastando && porTurma && l.aulas.some((a) => a.aula.id === arrastando))) && <Alvo ativo={porTurma && !!arrastando && l.aulas.some((a) => a.aula.id === arrastando)} soltar={(id) => mover(id, null)} className="mt-1 rounded-xl md:col-start-2 md:-col-end-1">
                <SemDia rotulo="Sem dia definido" aulas={soltas} texto={(a) => `${a.prof?.nome ?? "Escolher professor"}${a.disc.modalidade !== "PRE" ? ` (${MODALIDADES[a.disc.modalidade]})` : ""}${a.junto ? `, junto de ${a.junto}` : ""}${a.sala && a.aula.salaId ? `, ${nomeSala(a.sala).toLowerCase()}` : ""}`} abrir={setAula} apagado={(a) => filtrando && !pede(a)} arrastar={porTurma ? setArrastando : undefined} /></Alvo>}
              {ead.length > 0 && <div className="md:col-start-2 md:-col-end-1"><SemDia rotulo="EAD" aulas={ead} apagado={(a) => filtrando && !pede(a)} texto={(a) => `${a.prof?.nome ?? "Escolher professor"}${a.junto ? `, junto de ${a.junto}` : ""}`} abrir={setAula} /></div>}
            </section>); })}
        </div> : porSala ? <div className="border-t border-linha py-8"><h2 className="text-xl font-semibold">Nenhuma sala cadastrada</h2><p className="mt-1 max-w-prose text-suave">Cadastre as salas e diga qual é a de cada turma. O sistema mostra onde há espaço e avisa quando duas turmas caem na mesma.</p><button type="button" className="botao botao-forte mt-4" onClick={() => setSalas("cadastro")}>Cadastrar salas</button></div>
        : porTurma ? <div className="border-t border-linha py-8"><h2 className="text-xl font-semibold">Nenhuma turma {f.turno === "M" ? "de manhã" : "à noite"} em {curso.nome}</h2>
            <p className="mt-1 text-suave">{dados.disciplinas.some((x) => x.cursoId === curso.id) ? "Crie uma turma e as disciplinas do período aparecem aqui." : "O curso ainda não tem disciplinas. Cadastre ou importe a grade antes de criar turmas."}</p>
            {!dados.disciplinas.some((x) => x.cursoId === curso.id) && <a className="botao mt-4" href="#cursos">Cadastrar disciplinas</a>}</div>
          : null}
      </div>{comVersoes && <div className="mt-4"><Versoes edita={edita} /></div>}</div>
      {aula && an.porId.has(aula) && <FichaAula id={aula} fechar={() => setAula(null)} />}
      {prof && <FichaProfessor id={prof} fechar={() => setProf(null)} />}
      {removendo && <RemoverDistribuicao lugares={[...lugares].reverse()} fechar={() => setRemovendo(false)} />}
      {completando && <Cenarios lugares={lugares} fechar={() => setCompletando(false)} />}
      {excluir && (() => { const l = linhas.find((x) => x.id === excluir); const com = l?.aulas.filter((a) => a.prof).length ?? 0; return l && <Pergunta titulo={`Excluir a turma ${l.nome}?`} texto={`Saem as ${l.aulas.length} aulas dela${com ? `, ${com} já com professor` : ""}.`} acao="Excluir turma" fechar={() => setExcluir(null)} confirmar={() => mudar(`Turma ${l.nome} excluída.`, excluirTurma(dados, l.id))} />; })()}
      {trocando && (() => { const l = linhas.find((x) => x.id === trocando), t = l?.turma; if (!l || !t) return null;
        const para = matrizes[(matrizes.indexOf(t.matriz) + 1) % matrizes.length], depois = trocarMatriz(dados, t.id, para), ficam = new Set(depois.aulas.map((a) => a.id)), perde = l.aulas.filter((a) => a.prof && !ficam.has(a.aula.id)).length;
        return <Pergunta titulo={`Passar ${l.nome} para a ${nomeMatriz(para).toLowerCase()}?`} texto={`A turma fica com as ${disciplinasDe(dados, { ...t, matriz: para }).length} disciplinas do ${t.periodo}º período dessa matriz. ${perde ? `${perde === 1 ? "1 aula já com professor sai" : `${perde} aulas já com professor saem`}, por não existir nela.` : "Nada do que você distribuiu se perde."}`} acao="Trocar matriz" fechar={() => setTrocando(null)} confirmar={() => mudar(`${l.nome} passou para a ${nomeMatriz(para).toLowerCase()}.`, depois)} />; })()}
      {salas === "cadastro" && <CadastrarSalas fechar={() => setSalas(null)} />}
      {salas === "turmas" && <SalasDasTurmas turno={f.turno} fechar={() => setSalas(null)} />}
      {nova && <NovaTurma cursoId={curso.id} turno={f.turno} fechar={() => setNova(false)} />}
    </>
  );
}

const opcao = (c: { id: string; nome: string }) => <option key={c.id} value={c.id}>{c.nome}</option>;

function Alvo({ ativo, soltar, className, children }: { ativo: boolean; soltar: (id: string) => void; className: string; children: ReactNode }) {
  const [sobre, setSobre] = useState(false);
  return (
    <div className={`${className} ${sobre && ativo ? "outline-3 outline-principal" : ""}`} onDragOver={(e) => { if (ativo) { e.preventDefault(); setSobre(true); } }}
      onDragLeave={(e: DragEvent<HTMLDivElement>) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSobre(false); }}
      onDrop={(e) => { setSobre(false); if (ativo) { e.preventDefault(); soltar(e.dataTransfer.getData("text/plain")); } }}>{children}</div>
  );
}

function Cartao({ a, rotulo, apagado, abrir, arrastar }: { a: AulaCheia; /** Já resolvida, enquanto só interessam as pendentes. */ apagado: boolean; rotulo: "professor" | "ambos"; abrir: () => void; arrastar?: (id: string | null) => void }) {
  const erro = a.alertas.length > 0;
  return (
    <button type="button" data-guia="aula" onClick={abrir} draggable={!!arrastar} style={tom(a.disc.nome)} title={erro ? a.alertas.join(" ") : undefined}
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", a.aula.id); e.dataTransfer.effectAllowed = "move"; setTimeout(() => arrastar?.(a.aula.id)); }} onDragEnd={() => arrastar?.(null)}
      className={`w-full rounded-lg border px-2.5 py-2 text-left text-base leading-snug hyphens-auto wrap-anywhere hover:border-principal ${erro ? "border-erro bg-erro-claro" : a.prof ? "cor" : rotulo !== "professor" ? "border-linha bg-cartao" : "border-dashed border-suave"} ${arrastar ? "md:cursor-grab" : ""} ${apagado ? "opacity-45 hover:opacity-100 focus-visible:opacity-100" : ""}`}>
      <span className="block font-semibold">{a.disc.nome}</span>
      <span className={`mt-0.5 block ${erro ? "text-erro" : "text-suave"}`}>{rotulo === "professor" ? a.prof?.nome ?? "Escolher professor" : `${a.codigo}, ${a.prof?.nome ?? "sem professor"}`}{a.disc.modalidade !== "PRE" && ` (${MODALIDADES[a.disc.modalidade]})`}{a.junto && `, junto de ${a.junto}`}{a.sala && rotulo === "professor" && a.aula.salaId && `, ${nomeSala(a.sala).toLowerCase()}`}{erro && <span className="sr-only">. Conflito: {a.alertas.join(" ")}</span>}</span>
    </button>
  );
}

function NovaTurma({ cursoId, turno, fechar }: { cursoId: string; turno: Turno; fechar: () => void }) {
  const { dados } = useLoja();
  const curso = dados.cursos.find((c) => c.id === cursoId)!;
  const [t, setT] = useState(turno);
  const [periodo, setPeriodo] = useState(1);
  const matrizes = matrizesDe(dados, cursoId), sugerida = matrizPara(dados, cursoId, periodo);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const matriz = escolhida ?? (matrizes.includes(sugerida) ? sugerida : ""), n = disciplinasDe(dados, { cursoId, periodo, matriz }).length;
  return (
    <Gaveta titulo="Nova turma" sub={curso.nome} fechar={fechar}>
      <form onSubmit={(e) => { e.preventDefault(); const r = criarTurma(dados, { cursoId, periodo, turno: t, matriz }); mudar(`Turma ${codigoTurma(r.dados, r.turma)} criada.`, r.dados); filtrar({ turno: t }); fechar(); }}>
        <label className="rotulo" htmlFor="nt-p">Período</label>
        <select id="nt-p" className="campo mb-5" value={periodo} onChange={(e) => setPeriodo(Number(e.target.value))}>{Array.from({ length: curso.periodos }, (_, i) => <option key={i} value={i + 1}>{i + 1}º período</option>)}</select>
        <p className="rotulo">Turno</p><Opcoes<Turno> rotulo="Turno da turma" valor={t} opcoes={TURNOS} mudar={setT} />
        {matrizes.length > 1 && <><label className="rotulo mt-5" htmlFor="nt-m">Matriz</label><select id="nt-m" className="campo" value={matriz} onChange={(e) => setEscolhida(e.target.value)}>{matrizes.map((m) => <option key={m} value={m}>{nomeMatriz(m)}</option>)}</select></>}
        <p className="my-5 text-suave">{n ? `A turma recebe as ${n} disciplinas do ${periodo}º período.` : `O ${periodo}º período não tem disciplinas nesta matriz. Cadastre em Cursos.`}</p>
        <button className="botao botao-forte" disabled={!n}>Criar turma</button>
      </form>
    </Gaveta>
  );
}
