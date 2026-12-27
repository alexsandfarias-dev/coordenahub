import { DIAS, SEMANA_TODA, TURNOS, type Casa } from "../tipos";

/** Dias e turnos marcados com um toque. O nome do turno marca de segunda a sexta. */
export function Horarios({ valor, mudar, alto = false, fixo = false }: { valor: Casa[]; mudar: (v: Casa[]) => void; alto?: boolean; /** Só mostra, sem atalhos. */ fixo?: boolean }) {
  const alternar = (c: Casa) => mudar(valor.includes(c) ? valor.filter((x) => x !== c) : [...valor, c]);
  const turnoTodo = (t: string) => { const casas = [1, 2, 3, 4, 5].map((n) => `${t}${n}` as Casa), cheio = casas.every((c) => valor.includes(c)); mudar(cheio ? valor.filter((c) => c[0] !== t) : [...new Set([...valor, ...casas])]); };
  const tudo = SEMANA_TODA.every((c) => valor.includes(c));
  return <>{!fixo && <button type="button" className={`botao mb-3 w-full ${alto ? "min-h-14" : ""}`} onClick={() => mudar(tudo ? [] : [...new Set([...valor, ...SEMANA_TODA])])}>{tudo ? "Limpar os dias" : "Marcar todos os dias, manhã e noite"}</button>}
  {TURNOS.map((t) => <div key={t.id} className="mb-1.5 grid grid-cols-[60px_repeat(6,minmax(0,1fr))] items-center gap-1.5"><button type="button" className="min-h-11 text-left font-medium hover:underline" title="Marcar de segunda a sexta" onClick={() => turnoTodo(t.id)}>{t.nome}</button>
    {DIAS.map((d) => { const c = `${t.id}${d.n}` as Casa, sim = valor.includes(c); return <button key={c} type="button" aria-pressed={sim} aria-label={`${d.nome}, ${t.nome.toLowerCase()}`} onClick={() => alternar(c)} className={`${alto ? "min-h-14" : "min-h-11"} rounded-lg border font-medium ${sim ? (t.id === "M" ? "border-principal bg-principal-claro text-na-principal-claro" : "border-principal bg-principal text-na-principal") : "border-linha text-suave"}`}>{d.curto}</button>; })}</div>)}</>;
}
