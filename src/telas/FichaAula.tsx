import { useMemo, useState } from "react";
import { juntar, moverAula, mudarAula, mudarSala, separar } from "../acoes";
import { mudar, useLoja } from "../loja";
import { analisar, candidatos, diaPara, horas, limiteDe, nomeSala, semAcento, semelhanca, type AulaCheia, type Candidato } from "../regras";
import { DIAS, MODALIDADES, nomeDia } from "../tipos";
import { abrirEspaco, type Solucao } from "../resolver";
import { Gaveta } from "../ui/pecas";

export function FichaAula({ id, fechar }: { id: string; fechar: () => void }) {
  const { dados } = useLoja();
  const [busca, setBusca] = useState("");
  const [espaco, setEspaco] = useState<{ p: string; s: Solucao | null } | null>(null);
  const an = useMemo(() => analisar(dados), [dados]);
  const a = an.porId.get(id);
  if (!a) return null;
  const lista = candidatos(dados, an, a).filter((c) => semAcento(c.prof.nome).includes(semAcento(busca)));
  const indicados = lista.filter((c) => c.leciona || c.parecida || c.atual), outros = lista.filter((c) => !c.leciona && !c.parecida && !c.atual);
  const atribuir = (professorId: string | null, dia: number | null) => {
    const nome = dados.professores.find((p) => p.id === professorId)?.nome;
    mudar(nome ? `${a.disc.nome}: ${nome}${dia ? `, ${nomeDia(dia)}` : ""}.` : `${a.disc.nome} ficou sem professor.`, mudarAula(dados, id, { professorId, dia }));
    fechar(); // o aviso com "Desfazer" só responde fora da gaveta
  };
  const seguem = an.aulas.filter((x) => x.aula.juntoDe === id);
  const podem = an.aulas.filter((x) => !x.junto && x.turma.id !== a.turma.id && x.turma.turno === a.turma.turno && semelhanca(x.disc.nome, a.disc.nome) >= 0.6 && !seguem.some((s) => s.turma.id === x.turma.id));
  if (a.junto) return (
    <Gaveta titulo={a.disc.nome} sub={a.codigo} fechar={fechar}>
      <p className="mb-5">Assiste junto de <strong>{a.junto}</strong>. O professor e o dia são os daquela turma ({a.prof?.nome ?? "sem professor"}, {a.aula.dia ? nomeDia(a.aula.dia) : "sem dia"}), e as horas contam uma vez só.</p>
      {a.alertas.map((t) => <p key={t} className="mb-3 rounded-lg bg-erro-claro px-4 py-3 text-erro">{t}</p>)}
      <button type="button" className="botao" onClick={() => { mudar(`${a.codigo} separada de ${a.junto}.`, separar(dados, id)); fechar(); }}>Separar as turmas</button>
    </Gaveta>
  );
  const presencial = a.disc.modalidade === "PRE";
  /** O primeiro que leciona, cabe na carga e tem o dia livre. */
  const sugestao = a.prof ? undefined : candidatos(dados, an, a).filter((c) => c.leciona && !c.excesso).map((c) => ({ c, dia: diaPara(a, c) })).find((x) => x.dia !== undefined);
  if (espaco) { const p = dados.professores.find((x) => x.id === espaco.p)!, dia = (n: number | null) => (n ? nomeDia(n) : "sem dia"), nome = (x: string | null) => dados.professores.find((y) => y.id === x)?.nome ?? "sem professor"; return (
    <Gaveta titulo={espaco.s ? `Abrir espaço para ${p.nome}` : "Não há como abrir espaço"} sub={`${a.disc.nome}, ${a.codigo}`} fechar={fechar}>
      {espaco.s ? <><p className="mb-3 text-sm text-suave">Estas aulas mudam para tudo caber sem conflito.</p><ul className="mb-5 lista divide-y divide-linha border-y border-linha">{espaco.s.ajustes.map((x) => { const y = an.porId.get(x.aulaId)!; return <li key={x.aulaId} className="py-2"><strong className="font-medium">{y.disc.nome}</strong> <span className="text-sm text-suave">{y.codigo}</span><p>{x.antes.professorId !== x.depois.professorId && <>{nome(x.antes.professorId)} → <strong className="font-medium">{nome(x.depois.professorId)}</strong>, </>}{x.antes.dia !== x.depois.dia ? <>{dia(x.antes.dia)} → <strong className="font-medium">{dia(x.depois.dia)}</strong></> : dia(x.depois.dia)}</p></li>; })}</ul>
        <button type="button" className="botao botao-forte mb-3 w-full" onClick={() => { mudar(`${a.disc.nome}: ${p.nome}.`, espaco.s!.dados); fechar(); }}>{espaco.s.ajustes.length === 1 ? "Confirmar" : `Confirmar as ${espaco.s.ajustes.length} mudanças`}</button></> : <p className="mb-5">Nenhuma troca de dia faz esta aula caber na semana de {p.nome}. Escolha outro professor ou marque mais dias para ele.</p>}
      <button type="button" className="botao w-full" onClick={() => setEspaco(null)}>Voltar</button></Gaveta>); }
  const linha = (c: Candidato) => <Linha key={c.prof.id} c={c} a={a} atribuir={atribuir} abrir={() => setEspaco({ p: c.prof.id, s: abrirEspaco(dados, id, c.prof.id) })} />;
  return (
    <Gaveta titulo={a.disc.nome} sub={`${a.codigo}, ${horas(a.horas)} por semana${a.disc.modalidade === "PRE" ? "" : `, ${MODALIDADES[a.disc.modalidade]}`}${dados.contam.includes(a.disc.modalidade) ? "" : ", não soma na carga"}`} fechar={fechar}>
      {a.alertas.map((t) => <p key={t} className="mb-3 rounded-lg bg-erro-claro px-4 py-3 text-erro">{t}</p>)}
      {seguem.length > 0 && <p className="mb-4">Assistem junto: <strong>{seguem.map((x) => x.codigo).join(", ")}</strong>.</p>}
      <div className="mb-4 flex items-center gap-3"><span className="font-medium">Dia</span>
        <select aria-label="Dia" className="campo w-auto" value={a.aula.dia ?? ""} onChange={(e) => { const dia = Number(e.target.value) || null; mudar(dia ? `${a.disc.nome} foi para ${nomeDia(dia)}.` : `${a.disc.nome} ficou sem dia.`, moverAula(dados, id, dia)); }}>
          <option value="">Sem dia</option>{DIAS.map((d) => <option key={d.n} value={d.n}>{d.nome}</option>)}</select>
        {dados.salas.length > 0 && <><span className="ml-auto font-medium">Sala</span><select aria-label="Sala" className="campo w-auto min-w-0" value={a.aula.salaId ?? ""} onChange={(e) => { const s = dados.salas.find((x) => x.id === e.target.value); mudar(s ? `${a.disc.nome} vai para ${nomeSala(s)}.` : `${a.disc.nome} ficou sem sala própria.`, mudarSala(dados, id, s?.id ?? null)); }}>
          <option value="">{(() => { const s = dados.salas.find((x) => x.id === a.turma.salaId); return s && a.disc.modalidade !== "EAD" ? `Da turma (${s.nome})` : "Sem sala"; })()}</option>{dados.salas.map((s) => <option key={s.id} value={s.id}>{nomeSala(s)}</option>)}</select></>}</div>
      {sugestao && <section className="mb-5 rounded-xl bg-plano p-4"><h3 className="text-sm text-suave">Sugestão</h3><p className="text-lg font-medium">{sugestao.c.prof.nome}{sugestao.dia ? `, ${nomeDia(sugestao.dia)}` : ""}</p><p className="mb-3 text-sm text-suave">Já leciona a disciplina e está com {horas(sugestao.c.horas)} de {limiteDe(sugestao.c.prof)}.</p><button type="button" className="botao botao-forte w-full" onClick={() => atribuir(sugestao.c.prof.id, sugestao.dia ?? null)}>Atribuir</button></section>}
      <input className="campo" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar professor" aria-label="Buscar professor" />
      {presencial ? <><p className="mt-3 text-sm text-suave">Toque em um dia livre para atribuir professor e dia de uma vez.</p>
        <ul aria-label="Legenda" className="mt-2 mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-suave">{([["livre", "Livre"], ["ocupado", "Professor não pode"], ["turma", "A turma já tem aula"]] as const).map(([e, t]) => <li key={e} className="flex items-center gap-2"><span aria-hidden className={`grid h-6 w-9 place-items-center rounded-lg border text-xs ${e === "livre" ? "border-borda-botao bg-cartao text-tinta" : ESTILO[e]}`}>Seg</span>{t}</li>)}</ul></> : <p className="mt-3 mb-2 text-sm text-suave">Esta aula não ocupa um dia da semana. Basta escolher o professor.</p>}
      {indicados.length ? <ul>{indicados.map(linha)}</ul> : !busca && <p className="py-3">Nenhum professor tem esta disciplina no cadastro.</p>}
      {outros.length > 0 && <details open={!!busca || !indicados.length} className="border-t border-linha pt-3"><summary className="min-h-11 content-center font-medium">Outros professores ({outros.length})</summary><ul>{outros.map(linha)}</ul></details>}
      {podem.length > 0 && <details className="mt-3 border-t border-linha pt-3"><summary className="min-h-11 content-center font-medium">Assistir junto de outra turma</summary><ul>{podem.map((x) => (
        <li key={x.aula.id} className="flex items-center justify-between gap-3 py-2"><span><strong className="font-medium">{x.codigo}</strong><br /><span className="text-sm text-suave">{x.prof?.nome ?? "Sem professor"}</span></span>
          <button type="button" className="botao" onClick={() => { mudar(`${a.codigo} assiste ${a.disc.nome} junto de ${x.codigo}.`, juntar(dados, id, x.aula.id)); fechar(); }}>Juntar</button></li>))}</ul></details>}
      {!lista.length && <p className="py-3">{busca ? "Nenhum professor com esse nome." : "Cadastre os professores para começar a atribuir."}</p>}
    </Gaveta>
  );
}

const ESTILO = {
  livre: "border-linha bg-cartao hover:border-principal hover:bg-principal-claro hover:text-na-principal-claro",
  ocupado: "border-transparent bg-plano text-suave line-through",
  indisponivel: "border-transparent bg-plano text-suave line-through",
  turma: "border-dashed border-linha text-suave",
};
function Linha({ c, a, atribuir, abrir }: { /** Procura trocas de dia que façam a aula caber. */ abrir: () => void; c: Candidato; a: AulaCheia; atribuir: (p: string | null, d: number | null) => void }) {
  return (
    <li className={`border-t border-linha py-2 ${c.atual ? "-mx-5 border-transparent bg-plano px-5" : ""}`}>
      <div className="flex items-baseline justify-between gap-3"><strong className="font-medium">{c.prof.nome}</strong>
        <span className={c.excesso ? "text-erro" : "text-suave"}>{horas(c.horas)} de {limiteDe(c.prof)}</span></div>
      {c.parecida && <p className="text-sm text-suave">Leciona {c.parecida}</p>}
      {(c.atual || c.excesso) && <p className={`text-sm ${c.excesso ? "text-erro" : "text-suave"}`}>{c.excesso ? `${c.atual ? "Está em" : "Iria a"} ${c.excesso}` : "Professor atual"}</p>}
      {(a.disc.modalidade === "PRE" || a.aula.dia) && <div className="mt-2 grid grid-cols-6 gap-2">
        {c.dias.map((d) => { const aqui = c.atual && a.aula.dia === d.n; return (
          <button key={d.n} type="button" disabled={d.estado !== "livre" || aqui} title={d.motivo} aria-label={`${c.prof.nome}, ${aqui ? `${nomeDia(d.n)}: dia atual` : d.motivo}`} onClick={() => atribuir(c.prof.id, d.n)}
            className={`min-h-11 rounded-lg border font-medium ${aqui ? "border-principal bg-principal text-na-principal" : ESTILO[d.estado]}`}>{DIAS[d.n - 1].curto}</button>); })}
      </div>}
      <div className="flex flex-wrap gap-x-5">{!c.excesso && !c.atual && a.disc.modalidade === "PRE" && !c.dias.some((d) => d.estado === "livre" && d.n < 6) && <button type="button" className="elo mt-1 min-h-10 font-medium" onClick={abrir}>Abrir espaço na semana</button>}
      <button type="button" className="elo mt-1 min-h-10" onClick={() => (c.atual ? atribuir(null, a.aula.dia) : atribuir(c.prof.id, a.aula.dia))}>
        {c.atual ? "Retirar professor" : a.aula.dia ? `Atribuir e manter ${nomeDia(a.aula.dia)}` : a.disc.modalidade === "PRE" ? "Atribuir sem definir o dia" : "Atribuir"}</button></div>
    </li>
  );
}
