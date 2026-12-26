import { useDeferredValue, useMemo, useState } from "react";
import { mudar, useLoja } from "../loja";
import { analisar, aprovar, planejar } from "../regras";
import { DIAS, type Curso, type Turno } from "../tipos";
import { Gaveta } from "../ui/pecas";

/** Mostra o que o preenchimento vai fazer antes de fazer. */
export function Completar({ curso, turno, fechar }: { curso: Curso; turno: Turno; fechar: () => void }) {
  const { dados } = useLoja();
  const [todos, setTodos] = useState(false);
  const [teto, setTeto] = useState("20");
  const [aceitas, setAceitas] = useState<Set<string>>(new Set());
  const horas = useDeferredValue(Math.min(60, Math.max(1, Number(teto) || 20)));
  const plano = useMemo(() => planejar(dados, (a) => todos || (a.turma.cursoId === curso.id && a.turma.turno === turno), horas), [dados, todos, curso.id, turno, horas]);
  const an = useMemo(() => analisar(dados), [dados]);
  const escolhidas = plano.propostas.filter((p) => aceitas.has(p.aulaId)), total = plano.feitas + escolhidas.length;
  const aulas = (n: number) => (n === 1 ? "1 aula" : `${n} aulas`);
  const alternar = (id: string) => { const s = new Set(aceitas); if (!s.delete(id)) s.add(id); setAceitas(s); };
  return (
    <Gaveta titulo="Completar automaticamente" sub="Não muda o que você já definiu." fechar={fechar}>
      <label className="rotulo" htmlFor="cp-o">Onde</label>
      <select id="cp-o" className="campo mb-4" value={todos ? "1" : ""} onChange={(e) => { setTodos(!!e.target.value); setAceitas(new Set()); }}><option value="">{curso.nome}, {turno === "M" ? "manhã" : "noite"}</option><option value="1">Todos os cursos e turnos</option></select>
      <label className="rotulo" htmlFor="cp-t">Máximo de horas para quem está sem limite</label>
      <input id="cp-t" className="campo mb-5" type="number" min={1} max={60} value={teto} onChange={(e) => { setTeto(e.target.value); setAceitas(new Set()); }} />
      <ul aria-live="polite" className="mb-5 divide-y divide-linha border-y border-linha">
        <li className="flex justify-between gap-4 py-2.5"><span>Com quem já leciona a disciplina</span><strong>{plano.feitas}</strong></li>
        <li className="flex justify-between gap-4 py-2.5"><span>Propostas para você aprovar</span><strong>{plano.propostas.length}</strong></li>
        <li className="flex justify-between gap-4 py-2.5"><span>Sem professor disponível</span><strong>{plano.semNinguem}</strong></li></ul>
      {plano.propostas.length > 0 && <fieldset className="mb-5"><legend className="text-lg font-bold">Propostas</legend>
        <p className="text-suave">São professores que lecionam algo de nome parecido. Marque só os que fazem sentido.</p>
        <button type="button" className="elo min-h-11" onClick={() => setAceitas(escolhidas.length === plano.propostas.length ? new Set() : new Set(plano.propostas.map((p) => p.aulaId)))}>{escolhidas.length === plano.propostas.length ? "Desmarcar todas" : "Marcar todas"}</button>
        <ul className="divide-y divide-linha">{plano.propostas.map((p) => { const a = an.porId.get(p.aulaId)!; return (
          <li key={p.aulaId}><label className="flex cursor-pointer gap-3 py-2.5"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-noite dark:accent-manha" checked={aceitas.has(p.aulaId)} onChange={() => alternar(p.aulaId)} />
            <span><strong className="font-semibold">{a.disc.nome}</strong> <span className="text-suave">{a.codigo}{p.dia ? `, ${DIAS[p.dia - 1].curto}` : ""}</span><br />{dados.professores.find((x) => x.id === p.professorId)!.nome}, <span className="text-suave">que leciona {p.parecida}</span></span></label></li>); })}</ul></fieldset>}
      <button type="button" className="botao botao-forte sticky bottom-4 w-full disabled:opacity-100 disabled:bg-plano disabled:text-suave disabled:border-linha" disabled={!total} onClick={() => { mudar(`${aulas(total)} ${total === 1 ? "completada" : "completadas"}.`, aprovar(plano.dados, escolhidas)); fechar(); }}>{total ? `Completar ${aulas(total)}` : plano.propostas.length ? "Marque uma proposta para aprovar" : "Nada para completar"}</button>
    </Gaveta>
  );
}
