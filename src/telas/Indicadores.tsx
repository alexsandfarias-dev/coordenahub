import { FAIXAS, indicadores } from "../indicadores";
import { useLoja } from "../loja";
import { horas, type AulaCheia } from "../regras";
import { DIAS, TURNOS } from "../tipos";
import { Barra } from "../ui/pecas";
import { useMemo } from "react";

/** Os números que ajudam a decidir. A carga dos professores soma sempre todos os cursos. */
export function Indicadores({ aulas, parcial }: { aulas: AulaCheia[]; parcial: boolean }) {
  const { dados } = useLoja(), i = useMemo(() => indicadores(dados, aulas), [dados, aulas]);
  const maior = Math.max(1, ...i.faixas), cheio = Math.max(1, ...i.dias.flatMap((t) => t.n)), ninguem = i.risco.filter((r) => !r.professor), um = i.risco.filter((r) => r.professor), pct = Math.round((i.dadas / (i.limite || 1)) * 100);
  const lista = (l: typeof i.risco) => <ul className="mt-1 divide-y divide-linha border-y border-linha">{l.map((r) => <li key={r.nome} className="flex justify-between gap-4 py-2"><span>{r.nome}{r.professor && <span className="block text-sm text-suave">{r.professor}</span>}</span><span className="shrink-0 text-sm text-suave">{r.aulas === 1 ? "1 aula" : `${r.aulas} aulas`}</span></li>)}</ul>;
  return (
    <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
      <section className="break-inside-avoid"><h2 className="titulo-secao">Ocupação dos professores</h2>
        <p className="mt-1 text-sm text-suave">{horas(i.dadas)} de {horas(i.limite)} possíveis, ou {pct}%.{i.comCarga > 0 && ` Média de ${horas(Math.round(i.media * 2) / 2)} entre os ${i.comCarga} com carga.`}{parcial && " Soma todos os cursos."}</p>
        <ul className="mt-3 grid gap-1.5">{FAIXAS.map((f, k) => <li key={f.nome} className="grid min-h-8 grid-cols-[92px_minmax(0,1fr)_28px] items-center gap-3"><span>{f.nome}</span><span aria-hidden className="h-4"><span className="block h-full rounded-r-[4px] bg-principal" style={{ width: `${(i.faixas[k] / maior) * 100}%` }} /></span><span className="text-right font-medium">{i.faixas[k]}<span className="sr-only"> professores</span></span></li>)}</ul></section>
      <section className="break-inside-avoid"><h2 className="titulo-secao">Aulas por dia</h2><p className="mt-1 text-sm text-suave">Quanto mais forte a cor, mais turmas em aula ao mesmo tempo.</p>
        <table className="mt-3 w-full table-fixed border-separate border-spacing-0.5 text-center"><thead><tr><td className="w-18" />{DIAS.map((x) => <th key={x.n} scope="col" className="pb-1 font-normal text-sm text-suave">{x.curto}</th>)}</tr></thead>
          <tbody>{i.dias.map((t) => <tr key={t.id}><th scope="row" className="text-left font-normal">{TURNOS.find((x) => x.id === t.id)!.nome}</th>{t.n.map((n, k) => { const p = n / cheio; return <td key={k} className={`h-12 rounded-md font-medium ${p > 0.55 ? "text-na-principal" : ""}`} style={{ background: n ? `color-mix(in oklab, var(--principal) ${Math.round(12 + p * 88)}%, var(--fundo))` : "var(--plano)" }}>{n}</td>; })}</tr>)}</tbody></table>
        <ul className="mt-5 grid gap-3">{i.turnos.filter((t) => t.aulas).map((t) => <li key={t.id}><span className="mb-1 flex justify-between"><span>{TURNOS.find((x) => x.id === t.id)!.nome}</span><span className="text-sm text-suave">{t.com} de {t.aulas} com professor</span></span><Barra valor={t.com} total={t.aulas} meta /></li>)}</ul></section>
      {i.risco.length > 0 && <section className="lg:col-span-2"><h2 className="titulo-secao">Disciplinas em risco</h2><p className="mt-1 max-w-[72ch] text-sm text-suave">Dependem de uma só pessoa ou não têm ninguém no cadastro. Vale indicar um segundo nome.</p>
        <div className="mt-2 grid items-start gap-x-14 lg:grid-cols-2">{([["Ninguém no cadastro", ninguem], ["Só um professor", um]] as const).map(([t, l]) => l.length > 0 && <details key={t}><summary className="min-h-11 content-center font-medium">{t} <span className="font-normal text-sm text-suave">{l.length}</span></summary>{lista(l)}</details>)}</div></section>}
    </div>
  );
}
