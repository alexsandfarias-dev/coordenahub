import { useMemo } from "react";
import { mudar, useLoja } from "../loja";
import { analisar, type Analise, type AulaCheia } from "../regras";
import { resolver, type Ajuste } from "../resolver";
import { nomeDia } from "../tipos";
import { Gaveta } from "../ui/pecas";

/** Mostra como cada conflito pode ser resolvido, antes de mudar qualquer aula. */
export function ResolverConflitos({ escopo, nosCursos, fechar }: { escopo: (a: AulaCheia) => boolean; /** O conflito é dos cursos à vista? */ nosCursos: (c: Analise["conflitos"][number]) => boolean; fechar: () => void }) {
  const { dados } = useLoja();
  const an = useMemo(() => analisar(dados), [dados]), s = useMemo(() => resolver(dados, escopo), [dados]);
  const eram = an.conflitos.filter(nosCursos).length, ficam = useMemo(() => analisar(s.dados).conflitos.filter(nosCursos), [s]), saem = eram - ficam.length;
  const nome = (id: string | null) => dados.professores.find((p) => p.id === id)?.nome ?? "sem professor";
  const mudanca = ({ antes, depois }: Ajuste) => {
    const dia = (n: number | null) => (n ? nomeDia(n) : "sem dia"), troca = antes.professorId !== depois.professorId;
    return <><p>{troca ? <>{nome(antes.professorId)} <Seta /> <strong className="font-medium">{nome(depois.professorId)}</strong></> : nome(antes.professorId)}</p>
      <p>{antes.dia !== depois.dia ? <><span className="capitalize">{dia(antes.dia)}</span> <Seta /> <strong className="font-medium capitalize">{dia(depois.dia)}</strong></> : depois.dia ? <span className="capitalize">{dia(depois.dia)}</span> : null}</p></>;
  };
  const conflitos = (n: number) => (n === 1 ? "1 conflito" : `${n} conflitos`);
  return (
    <Gaveta titulo="Resolver automaticamente" sub="Confira as mudanças. Nada é gravado até você confirmar." fechar={fechar}>
      <p className="mb-5 rounded-xl bg-plano px-4 py-3"><strong className="text-2xl">{saem}</strong> de {conflitos(eram)} {saem === 1 ? "tem" : "têm"} solução. {saem > 0 && "O sistema troca primeiro o dia e só muda o professor por alguém que já leciona a disciplina."}</p>
      {saem > 0 && <><h3 className="titulo-cartao">{s.ajustes.length === 1 ? "1 aula muda" : `${s.ajustes.length} aulas mudam`}</h3>
        <ul className="mb-5 lista divide-y divide-linha">{s.ajustes.map((x) => { const a = an.porId.get(x.aulaId)!; return <li key={x.aulaId} className="py-2"><p className="font-medium">{a.disc.nome} <span className="font-normal text-sm text-suave">{a.codigo}</span></p><div className="text-sm text-suave [&_strong]:text-tinta">{mudanca(x)}</div></li>; })}</ul></>}
      {ficam.length > 0 && <><h3 className="titulo-cartao">{ficam.length === 1 ? "1 fica para você decidir" : `${ficam.length} ficam para você decidir`}</h3><p className="text-sm text-suave">Nenhuma troca de dia ou de professor resolve estes. Marque mais dias para o professor ou escolha outro em Resolver, na lista do Painel.</p>
        <ul className="mb-5 lista divide-y divide-linha">{ficam.map((c, i) => <li key={i} className="py-2">{c.texto}</li>)}</ul></>}
      {saem > 0 && <button type="button" className="botao botao-forte sticky bottom-4 w-full" onClick={() => { mudar(`${conflitos(saem)} ${saem === 1 ? "resolvido" : "resolvidos"}.`, s.dados); fechar(); }}>Resolver {conflitos(saem)}</button>}
    </Gaveta>
  );
}
const Seta = () => <><span aria-hidden>→</span><span className="sr-only">passa para</span></>;
