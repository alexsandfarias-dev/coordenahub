import { DIAS, TURNOS, type Casa } from "../tipos";

/** Dias e turnos marcados com um toque. O nome do turno marca de segunda a sexta. */
export function Horarios({ valor, mudar, alto = false }: { valor: Casa[]; mudar: (v: Casa[]) => void; alto?: boolean }) {
  const alternar = (c: Casa) => mudar(valor.includes(c) ? valor.filter((x) => x !== c) : [...valor, c]);
  const turnoTodo = (t: string) => { const casas = [1, 2, 3, 4, 5].map((n) => `${t}${n}` as Casa), cheio = casas.every((c) => valor.includes(c)); mudar(cheio ? valor.filter((c) => c[0] !== t) : [...new Set([...valor, ...casas])]); };
  return <>{TURNOS.map((t) => <div key={t.id} className="mb-1.5 grid grid-cols-[60px_repeat(6,minmax(0,1fr))] items-center gap-1.5"><button type="button" className="min-h-11 text-left font-semibold hover:underline" title="Marcar de segunda a sexta" onClick={() => turnoTodo(t.id)}>{t.nome}</button>
    {DIAS.map((d) => { const c = `${t.id}${d.n}` as Casa, sim = valor.includes(c); return <button key={c} type="button" aria-pressed={sim} aria-label={`${d.nome}, ${t.nome.toLowerCase()}`} onClick={() => alternar(c)} className={`${alto ? "min-h-14" : "min-h-11"} rounded-lg border font-semibold ${sim ? (t.id === "M" ? "border-manha bg-manha text-na-manha" : "border-noite bg-noite text-na-noite") : "border-linha text-suave"}`}>{d.curto}</button>; })}</div>)}</>;
}
