import { useState } from "react";
import { excluirCurso, excluirDisciplina, matrizesDe, salvarCurso, salvarDisciplina } from "../acoes";
import { igual } from "../diferenca";
import { temGradePronta, usarGrade } from "../exemplo";
import { mudar, useLoja } from "../loja";
import { chave, horas, horasDe, semAcento } from "../regras";
import { MODALIDADES, nomeMatriz, novoId, type Curso, type Disciplina, type Modalidade } from "../tipos";
import { Cabecalho, Gaveta, Opcoes, Pergunta } from "../ui/pecas";
import { filtrar, useFiltro } from "./filtro";

const totalCh = (l: Disciplina[]) => l.reduce((s, d) => s + d.ch, 0).toLocaleString("pt-BR");

export function Cursos() {
  const { dados } = useLoja();
  const f = useFiltro();
  const [curso, setCurso] = useState<Curso | null>(null);
  const [disc, setDisc] = useState<Disciplina | null>(null);
  const c = dados.cursos.find((x) => x.id === f.curso) ?? dados.cursos[0];
  const [pedida, setPedida] = useState(""), matrizes = c ? matrizesDe(dados, c.id) : [], matriz = matrizes.includes(pedida) ? pedida : "";
  const lista = dados.disciplinas.filter((d) => d.cursoId === c?.id && d.matriz === matriz);
  return (
    <div className="pagina">
      <Cabecalho titulo="Cursos" sub="Matrizes, períodos e carga horária das disciplinas. Clique em uma disciplina para editar."><button type="button" className="botao" onClick={() => setCurso({ id: novoId(), sigla: "", nome: "", periodos: 8 })}>Novo curso</button></Cabecalho>
      {c ? <>
        <select aria-label="Curso" className="campo mb-4 font-medium md:hidden" value={c.id} onChange={(e) => filtrar({ curso: e.target.value })}>{dados.cursos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>
        <nav aria-label="Cursos" className="mb-4 hidden gap-1 overflow-x-auto p-1 md:flex">{dados.cursos.map((x) => <button key={x.id} type="button" aria-pressed={x.id === c.id} aria-label={`${x.sigla}, ${x.nome}`} title={x.nome} onClick={() => filtrar({ curso: x.id })} className="min-h-10 shrink-0 rounded-lg px-4 font-medium hover:bg-plano aria-pressed:bg-principal-claro aria-pressed:text-na-principal-claro">{x.sigla}</button>)}</nav>
        <div className="mb-4 flex flex-wrap items-center gap-3"><h2 className="mr-auto text-xl font-semibold">{c.nome}</h2>
          <button type="button" className="botao" onClick={() => setCurso(c)}>Editar curso</button><button type="button" className="botao botao-forte" onClick={() => setDisc({ id: novoId(), cursoId: c.id, periodo: 1, nome: "", ch: 66, modalidade: "PRE", matriz })}>Nova disciplina</button></div>
        {matrizes.length > 1 && <Opcoes className="mb-4" rotulo="Matriz" valor={matriz} opcoes={matrizes.map((m) => ({ id: m, nome: nomeMatriz(m) }))} mudar={setPedida} />}
        <dl className="mb-4 grid grid-cols-3 gap-3">{([[c.periodos, "períodos"], [lista.length, "disciplinas"], [`${totalCh(lista)} h`, "carga total"]] as const).map(([n, nome]) => <div key={nome} className="folha flex flex-col-reverse !p-4"><dt className="text-sm text-suave">{nome}</dt><dd className="text-4xl font-semibold">{n}</dd></div>)}</dl>
        {lista.length ? <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: c.periodos }, (_, i) => i + 1).map((n) => { const l = lista.filter((d) => d.periodo === n); return l.length > 0 && (
          <section key={n} className="folha !p-4"><div className="mb-1 flex items-baseline justify-between gap-3"><h3 className="text-lg font-semibold">{n}º período</h3><span className="text-sm text-suave">{totalCh(l)} h</span></div><ul className="divide-y divide-linha border-t border-linha">{l.map((d) => (
            <li key={d.id}><button type="button" onClick={() => setDisc(d)} className="grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-1.5 text-left hover:bg-plano"><span>{d.nome}{d.modalidade !== "PRE" && <span className="text-suave"> ({MODALIDADES[d.modalidade]})</span>}</span><span className="text-right text-suave">{d.ch} h</span></button></li>))}</ul></section>); })}</div>
          : <div className="folha py-8"><h3 className="text-xl font-semibold">{c.nome} ainda não tem disciplinas</h3><p className="mt-1 max-w-prose text-suave">Cadastre uma a uma ou importe a grade inteira em Arquivos, com uma planilha do Excel.</p>{temGradePronta(dados, c) && <button type="button" className="botao botao-forte mt-4" onClick={() => mudar(`Grade de ${c.nome} incluída.`, usarGrade(dados, c))}>Usar a grade pronta</button>}</div>}
      </> : <p className="folha py-8 text-suave">Cadastre o primeiro curso para montar a grade.</p>}
      {curso && <FichaCurso inicial={curso} fechar={() => setCurso(null)} />}
      {disc && <FichaDisciplina inicial={disc} periodos={c.periodos} fechar={() => setDisc(null)} />}
    </div>
  );
}

function FichaCurso({ inicial, fechar }: { inicial: Curso; fechar: () => void }) {
  const { dados } = useLoja();
  const existe = dados.cursos.some((c) => c.id === inicial.id);
  const [c, setC] = useState(inicial);
  const [erro, setErro] = useState("");
  const [perguntar, setPerguntar] = useState(false);
  const salvar = () => {
    const novo = { ...c, nome: c.nome.trim(), sigla: c.sigla.trim().toUpperCase() };
    const maior = Math.max(0, ...dados.disciplinas.filter((d) => d.cursoId === c.id).map((d) => d.periodo));
    if (existe && !igual(inicial, dados.cursos.find((x) => x.id === c.id))) return setErro("Outra pessoa mudou este curso enquanto a ficha estava aberta. Feche e abra de novo.");
    if (!novo.nome || !novo.sigla) return setErro("Informe nome e sigla.");
    if (dados.cursos.some((x) => x.id !== c.id && semAcento(x.sigla) === semAcento(novo.sigla))) return setErro(`A sigla ${novo.sigla} já está em uso.`);
    if (!(c.periodos >= 1 && c.periodos <= 20)) return setErro("O curso precisa ter de 1 a 20 períodos.");
    if (c.periodos < maior) return setErro(`Há disciplinas no ${maior}º período. Mova ou exclua antes de reduzir.`);
    mudar(`${novo.nome} ${existe ? "atualizado" : "cadastrado"}.`, salvarCurso(dados, novo)); filtrar({ curso: c.id }); fechar();
  };
  return (
    <Gaveta titulo={existe ? "Editar curso" : "Novo curso"} mudou={!igual(c, inicial)} fechar={fechar}><form onSubmit={(e) => { e.preventDefault(); salvar(); }}>
      <label className="rotulo" htmlFor="c-n">Nome</label><input id="c-n" className="campo mb-5" maxLength={120} value={c.nome} onChange={(e) => setC({ ...c, nome: e.target.value })} />
      <div className="mb-6 grid grid-cols-2 gap-3"><div><label className="rotulo" htmlFor="c-s">Sigla</label><input id="c-s" className="campo" maxLength={8} value={c.sigla} onChange={(e) => setC({ ...c, sigla: e.target.value })} /></div>
        <div><label className="rotulo" htmlFor="c-p">Períodos</label><input id="c-p" className="campo" type="number" min={1} max={20} value={c.periodos || ""} onChange={(e) => setC({ ...c, periodos: Math.trunc(Number(e.target.value)) })} /></div></div>
      {erro && <p role="alert" className="mb-3 text-erro">{erro}</p>}
      <button className="botao botao-forte">Salvar</button></form>
      {existe && <div className="mt-10 border-t border-linha pt-4"><button type="button" className="elo min-h-11 text-erro" onClick={() => setPerguntar(true)}>Excluir curso</button></div>}
      {perguntar && <Pergunta titulo={`Excluir ${inicial.nome}?`} texto={`Saem também ${dados.disciplinas.filter((d) => d.cursoId === c.id).length} disciplinas e ${dados.turmas.filter((t) => t.cursoId === c.id).length} turmas, com tudo o que foi distribuído nelas.`} acao="Excluir curso" fechar={() => setPerguntar(false)} confirmar={() => { mudar(`${inicial.nome} excluído.`, excluirCurso(dados, c.id)); fechar(); }} />}</Gaveta>
  );
}

function FichaDisciplina({ inicial, periodos, fechar }: { inicial: Disciplina; periodos: number; fechar: () => void }) {
  const { dados } = useLoja();
  const existe = dados.disciplinas.some((d) => d.id === inicial.id);
  const [d, setD] = useState(inicial);
  const [erro, setErro] = useState("");
  const [perguntar, setPerguntar] = useState(false);
  const turmas = dados.turmas.filter((t) => t.cursoId === d.cursoId && t.periodo === d.periodo && t.matriz === d.matriz).length;
  const salvar = () => {
    const nome = d.nome.trim().replace(/\s+/g, " ");
    if (existe && !igual(inicial, dados.disciplinas.find((x) => x.id === d.id))) return setErro("Outra pessoa mudou esta disciplina enquanto a ficha estava aberta. Feche e abra de novo.");
    if (!nome) return setErro("Informe o nome.");
    if (!(d.ch >= 1 && d.ch <= 1000)) return setErro("Informe a carga horária.");
    if (dados.disciplinas.some((x) => x.id !== d.id && x.cursoId === d.cursoId && x.periodo === d.periodo && x.matriz === d.matriz && chave(x.nome) === chave(nome))) return setErro(`O ${d.periodo}º período já tem essa disciplina.`);
    mudar(`${nome} ${existe ? "atualizada" : "cadastrada"}.`, salvarDisciplina(dados, { ...d, nome })); fechar();
  };
  return (
    <Gaveta titulo={existe ? "Editar disciplina" : "Nova disciplina"} mudou={!igual(d, inicial)} fechar={fechar}><form onSubmit={(e) => { e.preventDefault(); salvar(); }}>
      <label className="rotulo" htmlFor="d-n">Nome</label><input id="d-n" className="campo mb-5" maxLength={160} value={d.nome} onChange={(e) => setD({ ...d, nome: e.target.value })} />
      <div className="mb-5 grid grid-cols-2 gap-3"><div><label className="rotulo" htmlFor="d-p">Período</label><select id="d-p" className="campo" value={d.periodo} onChange={(e) => setD({ ...d, periodo: Number(e.target.value) })}>{Array.from({ length: periodos }, (_, i) => <option key={i} value={i + 1}>{i + 1}º</option>)}</select></div>
        <div><label className="rotulo" htmlFor="d-c">Carga horária</label><input id="d-c" className="campo" type="number" min={1} max={1000} value={d.ch || ""} onChange={(e) => setD({ ...d, ch: Math.trunc(Number(e.target.value)) })} /></div></div>
      <label className="rotulo" htmlFor="d-m">Modalidade</label><select id="d-m" className="campo mb-5" value={d.modalidade} onChange={(e) => setD({ ...d, modalidade: e.target.value as Modalidade })}>{Object.entries(MODALIDADES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
      <p className="mb-5 text-suave">{d.ch > 0 && `${horas(horasDe(d))} por semana. `}{turmas > 0 && `Vale para ${turmas === 1 ? "a turma" : `as ${turmas} turmas`} do ${d.periodo}º período.`}</p>
      {erro && <p role="alert" className="mb-3 text-erro">{erro}</p>}
      <button className="botao botao-forte">Salvar</button></form>
      {existe && <div className="mt-10 border-t border-linha pt-4"><button type="button" className="elo min-h-11 text-erro" onClick={() => setPerguntar(true)}>Excluir disciplina</button></div>}
      {perguntar && <Pergunta titulo={`Excluir ${inicial.nome}?`} texto={`Ela sai da grade e de ${dados.aulas.filter((a) => a.disciplinaId === d.id).length} turmas, com o professor e o dia já definidos.`} acao="Excluir disciplina" fechar={() => setPerguntar(false)} confirmar={() => { mudar(`${inicial.nome} excluída.`, excluirDisciplina(dados, d.id)); fechar(); }} />}</Gaveta>
  );
}
