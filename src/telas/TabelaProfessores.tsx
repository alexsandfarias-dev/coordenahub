import { useState } from "react";
import { mudar, useLoja } from "../loja";
import { DIAS, TURNOS, type Casa, type Professor, type Turno } from "../tipos";
import { rascunhar, useProfessores, type Rascunho } from "./filtro";

/** Limite e disponibilidade de todos na mesma tela. Nada muda até salvar; o rascunho resiste à troca de página. */
export function TabelaProfessores({ lista }: { lista: Professor[] }) {
  const { dados } = useLoja();
  const { rascunho } = useProfessores();
  const [padrao, setPadrao] = useState("20");
  const atual = (p: Professor): Rascunho => rascunho[p.id] ?? { limite: p.limite?.toString() ?? "", disponibilidade: p.disponibilidade };
  const mexer = (p: Professor, m: Partial<Rascunho>) => rascunhar({ ...rascunho, [p.id]: { ...atual(p), ...m } });
  const numero = (t: string) => (t.trim() ? Number(t.replace(",", ".")) : null);
  const valido = (t: string) => { const n = numero(t); return n === null || (n >= 1 && n <= 60); };
  const mudados = dados.professores.filter((p) => { const r = rascunho[p.id]; return r && (numero(r.limite) !== p.limite || [...r.disponibilidade].sort().join() !== [...p.disponibilidade].sort().join()); });
  const invalidos = mudados.filter((p) => !valido(rascunho[p.id].limite)).length;
  const semLimite = lista.filter((p) => !atual(p).limite);
  const turno = (p: Professor, t: Turno) => {
    const r = atual(p), casas = [1, 2, 3, 4, 5].map((n) => `${t}${n}` as Casa), cheio = casas.every((c) => r.disponibilidade.includes(c));
    mexer(p, { disponibilidade: cheio ? r.disponibilidade.filter((c) => c[0] !== t) : [...new Set([...r.disponibilidade, ...casas])] });
  };
  const salvar = () => {
    mudar(mudados.length === 1 ? `${mudados[0].nome} atualizado.` : `${mudados.length} professores atualizados.`, { ...dados, professores: dados.professores.map((p) => (mudados.includes(p) ? { ...p, limite: numero(rascunho[p.id].limite), disponibilidade: rascunho[p.id].disponibilidade } : p)) });
    rascunhar({});
  };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-3"><p className="mr-auto max-w-prose text-suave">Marque os dias em que cada um pode dar aula. Tocar em Manhã ou Noite marca de segunda a sexta.</p>
        {semLimite.length > 0 && <div className="flex items-center gap-2"><label htmlFor="tb-p">Limite para os {semLimite.length} em branco</label><input id="tb-p" className="campo w-20" type="number" min={1} max={60} value={padrao} onChange={(e) => setPadrao(e.target.value)} />
          <button type="button" className="botao" disabled={!padrao || !valido(padrao)} onClick={() => rascunhar({ ...rascunho, ...Object.fromEntries(semLimite.map((p) => [p.id, { ...atual(p), limite: padrao }])) })}>Aplicar</button></div>}</div>
      <ul className="divide-y divide-linha border-y border-linha">{lista.map((p) => { const r = atual(p); return (
        <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2 py-2.5 lg:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
          <span className={mudados.includes(p) ? "font-bold" : "font-semibold"}>{p.nome}</span>
          <label className="flex items-center gap-2"><input className={`campo w-20 ${valido(r.limite) ? "" : "border-erro"}`} inputMode="decimal" aria-label={`Limite de horas de ${p.nome}`} aria-invalid={!valido(r.limite)} value={r.limite} onChange={(e) => mexer(p, { limite: e.target.value })} /><span className="text-suave">h</span></label>
          {TURNOS.map((t) => <div key={t.id} role="group" aria-label={`${p.nome}, ${t.nome.toLowerCase()}`} className="col-span-2 grid grid-cols-[68px_repeat(6,minmax(0,1fr))] gap-1 lg:col-span-1 lg:grid-cols-[68px_repeat(6,40px)]">
            <button type="button" className="min-h-10 rounded-md text-left font-semibold hover:underline" onClick={() => turno(p, t.id)}>{t.nome}</button>
            {DIAS.map((d) => { const c = `${t.id}${d.n}` as Casa, sim = r.disponibilidade.includes(c); return <button key={c} type="button" aria-pressed={sim} aria-label={d.nome} onClick={() => mexer(p, { disponibilidade: sim ? r.disponibilidade.filter((x) => x !== c) : [...r.disponibilidade, c] })} className={`min-h-10 rounded-md border text-[14px] font-semibold ${sim ? (t.id === "M" ? "border-manha bg-manha text-na-manha" : "border-noite bg-noite text-na-noite") : "border-linha text-suave hover:border-tinta"}`}>{d.curto}</button>; })}</div>)}
        </li>); })}</ul>
      {mudados.length > 0 && <div className="sticky bottom-16 z-10 mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-tinta px-5 py-3 text-fundo md:bottom-4"><span className="mr-auto">{invalidos ? "O limite precisa ficar entre 1 e 60 horas." : `${mudados.length === 1 ? "1 professor alterado" : `${mudados.length} professores alterados`}, ainda não salvo${mudados.length === 1 ? "" : "s"}`}</span>
        <button type="button" className="min-h-11 rounded-lg px-4 font-semibold underline underline-offset-4" onClick={() => rascunhar({})}>Descartar</button><button type="button" className="min-h-11 rounded-lg bg-fundo px-5 font-bold text-tinta disabled:opacity-60" disabled={!!invalidos} onClick={salvar}>Salvar</button></div>}
    </>
  );
}
