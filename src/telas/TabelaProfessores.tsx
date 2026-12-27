import { useEffect, useRef, useState } from "react";
import { mudar, useLoja } from "../loja";
import { horas, limiteDe, type Analise } from "../regras";
import { DIAS, TURNOS, nomeDia, type Casa, type Professor, type Turno } from "../tipos";
import { Barra } from "../ui/pecas";
import { abrirRelatorio } from "./filtro";

const ESPERA = 1100;

/** Os dias de cada professor, marcados na própria lista. Salva sozinho quando a pessoa para de tocar. */
export function TabelaProfessores({ lista, an, edita, abrir, aoMarcar }: { lista: Professor[]; an: Analise; edita: boolean; abrir: (id: string) => void; /** Avisa quem foi mexido, para não sumir da lista no meio do preenchimento. */ aoMarcar: (id: string) => void }) {
  const { dados } = useLoja();
  const [rascunho, setRascunho] = useState<Record<string, Casa[]>>({});
  const [salvos, setSalvos] = useState<string[]>([]);
  const agora = useRef({ rascunho, dados }), relogio = useRef(0);
  agora.current.dados = dados;
  const guardar = () => {
    clearTimeout(relogio.current);
    const r = agora.current.rascunho, d = agora.current.dados;
    const quem = d.professores.filter((p) => r[p.id] && [...r[p.id]].sort().join() !== [...p.disponibilidade].sort().join());
    agora.current.rascunho = {};
    if (quem.length) mudar(quem.length === 1 ? `Dias de ${quem[0].nome} salvos.` : `Dias de ${quem.length} professores salvos.`, { ...d, professores: d.professores.map((p) => (quem.includes(p) ? { ...p, disponibilidade: r[p.id] } : p)) });
    setRascunho({}); setSalvos((s) => [...new Set([...s, ...quem.map((p) => p.id)])]);
  };
  // Sair da tela ou fechar a página também salva.
  useEffect(() => { addEventListener("pagehide", guardar); return () => { removeEventListener("pagehide", guardar); guardar(); }; }, []);
  const marcar = (p: Professor, casas: Casa[]) => {
    agora.current.rascunho = { ...agora.current.rascunho, [p.id]: casas };
    setRascunho(agora.current.rascunho); aoMarcar(p.id);
    clearTimeout(relogio.current); relogio.current = window.setTimeout(guardar, ESPERA);
  };
  const turno = (p: Professor, t: Turno, tem: Casa[]) => {
    const casas = [1, 2, 3, 4, 5].map((n) => `${t}${n}` as Casa), cheio = casas.every((c) => tem.includes(c));
    marcar(p, cheio ? tem.filter((c) => c[0] !== t) : [...new Set([...tem, ...casas])]);
  };
  return (
    <>
      <p className="mb-3 text-suave">{edita ? "Toque nos dias em que cada um pode lecionar. Manhã e Noite marcam de segunda a sexta. " : ""}<span className="whitespace-nowrap">O ponto <span aria-hidden className="mx-0.5 inline-block size-1.5 rounded-full bg-tinta align-middle" /> indica dia em que já há aula.</span></p>
      <ul className="divide-y divide-linha border-y border-linha">{lista.map((p) => {
        const c = an.cargas.get(p.id)!, tem = rascunho[p.id] ?? p.disponibilidade, comAula = new Set(c.aulas.filter((a) => a.aula.dia).map((a) => `${a.turma.turno}${a.aula.dia}` as Casa));
        const fora = tem.length ? c.aulas.filter((a) => a.aula.dia && !tem.includes(`${a.turma.turno}${a.aula.dia}` as Casa)).length : 0;
        const regras = [p.maxDias !== null && `até ${p.maxDias === 1 ? "1 dia" : `${p.maxDias} dias`}`, p.umTurno && "um turno por dia"].filter(Boolean).join(", ");
        return (
          <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2.5 py-3 xl:grid-cols-[minmax(0,1fr)_auto_120px] xl:px-2">
            <div className="min-w-0"><button type="button" className="elo min-h-8 max-w-full text-left font-semibold" onClick={() => abrir(p.id)}>{p.nome}</button>
              <p className="truncate text-[15px] text-suave" title={p.disciplinas.join(", ")}>{p.disciplinas.length ? `${p.disciplinas.slice(0, 2).join(", ")}${p.disciplinas.length > 2 ? ` e mais ${p.disciplinas.length - 2}` : ""}` : "Nenhuma disciplina informada"}</p>
              {regras && <p className="text-[15px] text-suave">Pode {regras}</p>}
              {fora > 0 ? <button type="button" className="min-h-8 text-left text-[15px] font-semibold text-erro underline underline-offset-4" onClick={() => abrirRelatorio("professor", { professor: p.id })}>{fora === 1 ? "1 aula fora destes dias" : `${fora} aulas fora destes dias`}</button>
                : salvos.includes(p.id) && !rascunho[p.id] && <p className="text-[15px] font-semibold text-certo">✓ Salvo</p>}</div>
            <div className="text-right xl:order-last"><span className={c.alerta ? "font-semibold text-erro" : ""} title={c.alerta ?? undefined}>{horas(c.horas)} de {limiteDe(p)}</span><div className="mt-1.5 hidden xl:block"><Barra valor={c.horas} total={limiteDe(p)} alem={!!c.alerta} /></div></div>
            <div className="col-span-2 grid gap-1 sm:grid-cols-2 sm:gap-x-5 xl:col-span-1 xl:grid-cols-1">{TURNOS.map((t) => (
              <div key={t.id} role="group" aria-label={`${p.nome}, ${t.nome.toLowerCase()}`} className="grid grid-cols-[62px_repeat(6,minmax(0,1fr))] gap-1 xl:grid-cols-[62px_repeat(6,46px)]">
                <button type="button" disabled={!edita} className="min-h-10 rounded-md text-left font-semibold enabled:hover:underline disabled:cursor-default xl:min-h-9" title={edita ? `Marcar ${t.nome.toLowerCase()} de segunda a sexta` : undefined} onClick={() => turno(p, t.id, tem)}>{t.nome}</button>
                {DIAS.map((d) => { const casa = `${t.id}${d.n}` as Casa, sim = tem.includes(casa), aula = comAula.has(casa); return (
                  <button key={casa} type="button" disabled={!edita} aria-pressed={sim} aria-label={`${nomeDia(d.n)}${aula ? ", já há aula" : ""}`} onClick={() => marcar(p, sim ? tem.filter((x) => x !== casa) : [...tem, casa])}
                    className={`relative min-h-10 rounded-md border text-[14px] font-semibold disabled:cursor-default xl:min-h-9 ${sim ? (t.id === "M" ? "border-manha bg-manha text-na-manha" : "border-noite bg-noite text-na-noite") : `${aula && tem.length ? "border-erro text-erro" : "border-linha text-suave"} enabled:hover:border-tinta`}`}>{d.curto}{aula && <span aria-hidden className="absolute top-1 right-1 size-1.5 rounded-full bg-current" />}</button>); })}</div>))}</div>
          </li>); })}</ul>
    </>
  );
}
