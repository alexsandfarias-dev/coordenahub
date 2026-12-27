import { useMemo, useState } from "react";
import { excluirProfessor, salvarProfessor } from "../acoes";
import { useCorreio } from "../correio";
import { igual } from "../diferenca";
import { dataCurta, situacoes } from "../formulario";
import { mudar, useLoja } from "../loja";
import { LIMITE, LIMITE_TURNO, analisar, chave, horas, limiteDe, semAcento } from "../regras";
import { CONTAVEIS, DIAS, MODALIDADES, novoId, type Professor } from "../tipos";
import { NUVEM } from "../servidor";
import { Horarios } from "../ui/Horarios";
import { Barra, Cabecalho, Gaveta, Pergunta } from "../ui/pecas";
import { Envios } from "./Envios";
import { Quadros } from "./Quadros";
import { TabelaProfessores } from "./TabelaProfessores";
import { TODOS, abrirRelatorio, mostrarProfessores, useProfessores, verEnvios, verQuadros, verTabela, type Pendencia } from "./filtro";

export function Professores() {
  const { dados, pessoa } = useLoja();
  const an = useMemo(() => analisar(dados), [dados]);
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<"nome" | "mais" | "menos">("nome");
  const [aberto, setAberto] = useState<string | null>(null);
  const { mostrar, tabela, envios, quadros } = useProfessores();
  const falta: Record<Exclude<Pendencia, "">, (p: Professor) => boolean> = { disciplina: (p) => !p.disciplinas.length, disponibilidade: (p) => !p.disponibilidade.length, acima: (p) => !!an.cargas.get(p.id)!.alerta };
  const abas: [Pendencia, string][] = [["", "Todos"], ["disciplina", "Sem disciplina"], ["disponibilidade", "Sem disponibilidade"], ["acima", "Acima do limite"]];
  const b = semAcento(busca);
  const lista = dados.professores.filter((p) => semAcento(`${p.nome} ${p.disciplinas.join(" ")}`).includes(b) && (!mostrar || falta[mostrar](p))).sort((x, y) => (ordem === "nome" ? 0 : (an.cargas.get(y.id)!.horas - an.cargas.get(x.id)!.horas) * (ordem === "mais" ? 1 : -1)) || x.nome.localeCompare(y.nome));
  return (
    <div className="pagina">
      <Cabecalho titulo="Professores" sub="Disciplinas, limite de horas, dias livres e regras de cada um. Clique no nome para editar.">
        {NUVEM && pessoa?.edita && dados.professores.length > 0 && <button type="button" data-guia="formulario" className="botao botao-forte" onClick={() => verEnvios(true)}>Enviar formulário</button>}
        {dados.aulas.some((a) => a.professorId) && <button type="button" data-guia="horarios" className="botao" onClick={() => verQuadros("")}>Enviar horários</button>}
        <button type="button" className="botao" aria-pressed={tabela} onClick={() => verTabela(!tabela)}>{tabela ? "Voltar à lista" : "Editar todos"}</button>
        <button type="button" data-guia="novo-professor" className="botao" onClick={() => setAberto("novo")}>Novo professor</button></Cabecalho>
      <div className="folha">
      <div className="mb-3 flex flex-wrap gap-3">{!tabela && <select className="campo w-auto" aria-label="Ordenar" value={ordem} onChange={(e) => setOrdem(e.target.value as typeof ordem)}><option value="nome">Por nome</option><option value="mais">Mais horas primeiro</option><option value="menos">Menos horas primeiro</option></select>}<input type="search" className="campo order-first sm:w-72" placeholder="Nome ou disciplina" aria-label="Buscar professores" value={busca} onChange={(e) => setBusca(e.target.value)} /></div>
      <div role="group" aria-label="Mostrar" className="-mx-4 mb-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:px-0">{abas.map(([id, nome]) => { const n = id ? dados.professores.filter(falta[id]).length : dados.professores.length; return (!id || n > 0 || id === mostrar) && <button key={id} type="button" aria-pressed={mostrar === id} onClick={() => mostrarProfessores(id)} className="min-h-11 shrink-0 rounded-lg px-4 font-semibold hover:bg-plano aria-pressed:bg-noite aria-pressed:text-na-noite">{nome} <span className="font-normal opacity-80">{n}</span></button>; })}</div>
      {tabela && lista.length ? <TabelaProfessores lista={lista} /> : lista.length ? <ul className="divide-y divide-linha border-y border-linha">{lista.map((p) => { const c = an.cargas.get(p.id)!; return (
        <li key={p.id}><button type="button" onClick={() => setAberto(p.id)} className="group grid min-h-16 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 py-3 text-left hover:bg-plano md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_110px] md:px-2">
          <span className="min-w-0"><strong className="font-semibold">{p.nome}</strong>{(p.maxDias !== null || p.umTurno) && <span className="ml-3 text-[15px] text-suave">{[p.maxDias !== null && `até ${p.maxDias === 1 ? "1 dia" : `${p.maxDias} dias`}`, p.umTurno && "um turno por dia"].filter(Boolean).join(", ")}</span>}{p.disciplinas.length ? <span className="mt-1.5 flex flex-wrap gap-1.5">{p.disciplinas.slice(0, 3).map((x) => <span key={x} className="max-w-full truncate rounded-md bg-plano px-2 py-0.5 text-[15px] group-hover:bg-cartao">{x}</span>)}{p.disciplinas.length > 3 && <span className="py-0.5 text-[15px] text-suave">mais {p.disciplinas.length - 3}</span>}</span> : <span className="block text-suave">Nenhuma disciplina informada</span>}</span>
          <span className={`text-right md:order-last ${c.alerta ? "font-semibold text-erro" : ""}`}>{horas(c.horas)} de {limiteDe(p)}</span>
          <span className="col-span-2 md:col-span-1"><Barra valor={c.horas} total={limiteDe(p)} alem={!!c.alerta} /></span></button></li>); })}</ul>
        : <p className="border-t border-linha py-8 text-suave">{busca || mostrar ? "Nenhum professor encontrado." : "Cadastre o primeiro professor ou importe uma planilha em Arquivos."}</p>}
      {dados.professores.length > 0 && <fieldset className="mt-8"><legend className="font-semibold">O que conta na carga do professor</legend><div className="mt-2 flex flex-wrap gap-x-6">{CONTAVEIS.map((m) => (
        <label key={m} className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-noite dark:accent-manha" checked={dados.contam.includes(m)} onChange={() => { const sim = dados.contam.includes(m); mudar(`${MODALIDADES[m]} ${sim ? "não conta mais" : "passou a contar"} na carga.`, { ...dados, contam: sim ? dados.contam.filter((x) => x !== m) : [...dados.contam, m] }); }} />{MODALIDADES[m]}</label>))}</div></fieldset>}
      </div>
      {quadros !== null && !aberto && <Quadros id={quadros} fechar={() => verQuadros(null)} />}
      {envios && !aberto && <Envios abrirProfessor={setAberto} fechar={() => verEnvios(false)} />}
      {aberto && <FichaProfessor id={aberto} fechar={() => setAberto(null)} />}
    </div>
  );
}

export function FichaProfessor({ id, fechar }: { id: string; fechar: () => void }) {
  const { dados } = useLoja();
  const original = dados.professores.find((p) => p.id === id);
  const an = useMemo(() => analisar(dados), [dados]);
  const [p, setP] = useState<Professor>(original ?? { id: novoId(), nome: "", limite: null, disponibilidade: [], maxDias: null, umTurno: false, disciplinas: [] });
  const [aoAbrir] = useState(original);
  const [limite, setLimite] = useState(p.limite?.toString() ?? "");
  const [busca, setBusca] = useState("");
  const [erro, setErro] = useState("");
  const [perguntar, setPerguntar] = useState(false);
  const carga = original && an.cargas.get(id), correio = useCorreio(), resposta = situacoes(dados, correio.convites, correio.respostas).find((x) => x.prof.id === id)?.resposta;
  const mudou = p.nome !== (aoAbrir?.nome ?? "") || limite !== (aoAbrir?.limite?.toString() ?? "") || p.maxDias !== (aoAbrir?.maxDias ?? null) || p.umTurno !== (aoAbrir?.umTurno ?? false) || [...p.disciplinas].sort().join() !== [...(aoAbrir?.disciplinas ?? [])].sort().join() || [...p.disponibilidade].sort().join() !== [...(aoAbrir?.disponibilidade ?? [])].sort().join();
  const tem = new Set(p.disciplinas.map(chave));
  const todas = useMemo(() => [...new Map(dados.disciplinas.map((d) => [chave(d.nome), d.nome])).values()].sort((a, b) => a.localeCompare(b)), [dados.disciplinas]);
  const achadas = busca ? todas.filter((n) => !tem.has(chave(n)) && semAcento(n).includes(semAcento(busca))).slice(0, 6) : [];
  const salvar = () => {
    const nome = p.nome.trim().replace(/\s+/g, " "), n = limite ? Number(limite) : null;
    if (!igual(aoAbrir, original)) return setErro("Outra pessoa mudou este professor enquanto a ficha estava aberta. Feche e abra de novo.");
    if (!nome) return setErro("Informe o nome.");
    if (dados.professores.some((x) => x.id !== p.id && semAcento(x.nome) === semAcento(nome))) return setErro("Já existe um professor com esse nome.");
    if (n !== null && !(n >= 1 && n <= LIMITE)) return setErro(`O limite precisa ficar entre 1 e ${LIMITE} horas.`);
    mudar(`${nome} ${original ? "atualizado" : "cadastrado"}.`, salvarProfessor(dados, { ...p, nome, limite: n }));
    fechar();
  };
  return (
    <Gaveta titulo={original?.nome ?? "Novo professor"} sub={carga ? `${horas(carga.porTurno.M)} de manhã e ${horas(carga.porTurno.N)} à noite` : undefined} mudou={mudou} fechar={fechar}>
      {carga?.alerta && <p className="mb-4 rounded-lg bg-erro-claro px-4 py-3 text-erro">{carga.alerta}</p>}
      {resposta && <section className="mb-5 rounded-lg bg-plano px-4 py-3"><h3 className="font-semibold">Respondeu ao formulário em {dataCurta(resposta.quando)}</h3>{resposta.obs && <p className="mt-1 whitespace-pre-line">{resposta.obs}</p>}
        {resposta.horas !== null && <p className="mt-1 text-suave">Gostaria de {horas(resposta.horas)} por semana. {resposta.horas < LIMITE && limite !== String(resposta.horas) && <button type="button" className="elo min-h-10 font-semibold text-tinta" onClick={() => setLimite(String(resposta.horas))}>Usar como limite</button>}</p>}</section>}
      <form onSubmit={(e) => { e.preventDefault(); salvar(); }}>
        <div className="mb-5 grid grid-cols-[minmax(0,1fr)_110px] gap-3"><div><label className="rotulo" htmlFor="pf-n">Nome</label><input id="pf-n" className="campo" maxLength={140} value={p.nome} onChange={(e) => setP({ ...p, nome: e.target.value })} /></div>
          <div><label className="rotulo" htmlFor="pf-l">Limite (h)</label><input id="pf-l" className="campo" type="number" min={1} max={LIMITE} placeholder={String(LIMITE)} step="0.5" value={limite} onChange={(e) => setLimite(e.target.value)} /></div></div>
        <p className="-mt-3 mb-5 text-suave">Em branco, vale o limite geral: {LIMITE} h por semana, com até {LIMITE_TURNO} h por turno.</p>
        <fieldset className="mb-5"><legend className="rotulo">Quando pode dar aula</legend>
          <Horarios valor={p.disponibilidade} mudar={(disponibilidade) => setP({ ...p, disponibilidade })} />
          <p className="text-suave">{p.disponibilidade.length ? "Toque em Manhã ou Noite para marcar de segunda a sexta." : "Sem marcação, qualquer horário é aceito."}</p></fieldset>
        <fieldset className="mb-5"><legend className="rotulo">Regras</legend>
          <label className="flex min-h-11 items-center justify-between gap-4">Dias de aula por semana<select className="campo w-auto" value={p.maxDias ?? ""} onChange={(e) => setP({ ...p, maxDias: Number(e.target.value) || null })}><option value="">Sem máximo</option>{DIAS.map((d) => <option key={d.n} value={d.n}>{d.n === 1 ? "No máximo 1 dia" : `No máximo ${d.n} dias`}</option>)}</select></label>
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 py-1">Não dar aula de manhã e à noite no mesmo dia<input type="checkbox" className="size-5 shrink-0 accent-noite dark:accent-manha" checked={p.umTurno} onChange={(e) => setP({ ...p, umTurno: e.target.checked })} /></label></fieldset>
        <div className="mb-6"><label className="rotulo" htmlFor="pf-d">Disciplinas que leciona</label>
          {p.disciplinas.length > 0 && <ul className="mb-2 flex flex-wrap gap-1.5">{p.disciplinas.map((n) => <li key={n}><button type="button" className="min-h-10 rounded-lg bg-plano px-3 text-left hover:line-through" aria-label={`Retirar ${n}`} onClick={() => setP({ ...p, disciplinas: p.disciplinas.filter((x) => x !== n) })}>{n} <span aria-hidden className="text-suave">✕</span></button></li>)}</ul>}
          <input id="pf-d" className="campo" value={busca} onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && busca) { e.preventDefault(); if (achadas[0]) { setP({ ...p, disciplinas: [...p.disciplinas, achadas[0]] }); setBusca(""); } } }} placeholder="Digite para adicionar" autoComplete="off" />
          {busca && (achadas.length ? <ul className="mt-1 rounded-lg border border-linha">{achadas.map((n) => <li key={n}><button type="button" className="min-h-11 w-full px-3 text-left hover:bg-plano" onClick={() => { setP({ ...p, disciplinas: [...p.disciplinas, n] }); setBusca(""); }}>{n}</button></li>)}</ul> : <p className="mt-1 text-suave">Nenhuma disciplina com esse nome nos cursos.</p>)}</div>
        {(mudou || erro) && <div className="sticky bottom-0 z-10 -mx-5 border-t border-linha bg-fundo px-5 py-3">{erro && <p role="alert" className="mb-2 text-erro">{erro}</p>}<button className="botao botao-forte min-h-12 w-full">Salvar</button></div>}
      </form>
      {!mudou && !!carga?.aulas.length && <button type="button" className="botao mt-5 mr-5" onClick={() => { fechar(); verQuadros(id); location.hash = "professores"; }}>Enviar quadro de horários</button>}
      {!mudou && original && <button type="button" className="elo mt-5 min-h-10" onClick={() => { fechar(); abrirRelatorio("semana", { professor: id, curso: TODOS }); }}>Ver a semana no relatório</button>}
      {!!carga?.aulas.length && <section className="mt-8"><h3 className="mb-1 text-lg font-bold">Aulas em {dados.semestre}</h3><ul className="divide-y divide-linha">{carga.aulas.map((a) => <li key={a.aula.id} className="py-2"><span className="font-semibold">{a.disc.nome}</span><br /><span className="text-suave">{a.codigo}, {a.aula.dia ? DIAS[a.aula.dia - 1].nome : "sem dia"}, {horas(a.horas)}</span></li>)}</ul></section>}
      {original && <div className="mt-10 border-t border-linha pt-4"><button type="button" className="elo min-h-11 text-erro" onClick={() => setPerguntar(true)}>Excluir professor</button></div>}
      {perguntar && original && <Pergunta titulo={`Excluir ${original.nome}?`} texto={carga?.aulas.length ? `${carga.aulas.length === 1 ? "1 aula fica" : `${carga.aulas.length} aulas ficam`} sem professor.` : "O cadastro sai da lista. Nenhuma aula é afetada."} acao="Excluir professor" fechar={() => setPerguntar(false)} confirmar={() => { mudar(`${original.nome} excluído.`, excluirProfessor(dados, id)); fechar(); }} />}
    </Gaveta>
  );
}
