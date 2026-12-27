import { useEffect, useRef, useState } from "react";
import { mudar, useLoja } from "../loja";
import { horas, limiteDe, type Analise } from "../regras";
import { DIAS, SEMANA_TODA, TURNOS, nomeDia, type Casa, type Professor, type Turno } from "../tipos";
import { Barra } from "../ui/pecas";
import { abrirRelatorio } from "./filtro";

const ESPERA = 1100, LINK = "min-h-6 rounded text-xs font-medium text-link underline-offset-4 hover:underline";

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
  const vazios = lista.filter((p) => !(rascunho[p.id] ?? p.disponibilidade).length);
  /** Só quem está em branco: o que já foi informado não muda. */
  const preencherVazios = () => { for (const p of vazios) { agora.current.rascunho = { ...agora.current.rascunho, [p.id]: SEMANA_TODA }; aoMarcar(p.id); } guardar(); };
  return (
    <>
      {edita && vazios.length > 0 && <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl bg-principal-claro px-5 py-4"><p className="mr-auto"><strong className="font-medium">{vazios.length === 1 ? "1 professor sem dias" : `${vazios.length} professores sem dias`}</strong><span className="block text-sm text-suave">Podem em qualquer dia? Preencha todos de uma vez. Quem já informou não muda.</span></p>
        <button type="button" className="botao" onClick={preencherVazios}>Marcar todos os dias para {vazios.length === 1 ? "ele" : `os ${vazios.length}`}</button></div>}
      <p className="mb-3 text-sm text-suave">{edita ? "Toque em um dia para marcar ou desmarcar. Todos, Manhã e Noite marcam de segunda a sexta. " : ""}<span className="whitespace-nowrap">O ponto <span aria-hidden className="mx-0.5 inline-block size-1.5 rounded-full bg-tinta align-middle" /> indica dia em que já há aula.</span></p>
      <ul className="divide-y divide-linha border-y border-linha">{lista.map((p) => {
        const c = an.cargas.get(p.id)!, tem = rascunho[p.id] ?? p.disponibilidade, comAula = new Set(c.aulas.filter((a) => a.aula.dia).map((a) => `${a.turma.turno}${a.aula.dia}` as Casa));
        const fora = tem.length ? c.aulas.filter((a) => a.aula.dia && !tem.includes(`${a.turma.turno}${a.aula.dia}` as Casa)).length : 0;
        const regras = [p.maxDias !== null && `até ${p.maxDias === 1 ? "1 dia" : `${p.maxDias} dias`}`, p.umTurno && "um turno por dia"].filter(Boolean).join(", ");
        return (
          <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 py-2.5 lg:grid-cols-[minmax(0,1fr)_auto_100px] lg:px-2">
            <div className="min-w-0"><button type="button" className="min-h-7 max-w-full text-left font-medium hover:underline" onClick={() => abrir(p.id)}>{p.nome}</button>
              <p className="truncate text-xs text-suave" title={p.disciplinas.join(", ")}>{p.disciplinas.length ? `${p.disciplinas.slice(0, 2).join(", ")}${p.disciplinas.length > 2 ? ` e mais ${p.disciplinas.length - 2}` : ""}` : "Nenhuma disciplina informada"}</p>
              {regras && <p className="text-xs text-suave">Pode {regras}</p>}
              {fora > 0 ? <button type="button" className="min-h-7 text-left text-xs font-medium text-erro underline underline-offset-4" onClick={() => abrirRelatorio("professor", { professor: p.id })}>{fora === 1 ? "1 aula fora destes dias" : `${fora} aulas fora destes dias`}</button>
                : salvos.includes(p.id) && !rascunho[p.id] && tem.length > 0 && <p className="text-xs font-medium text-certo">✓ Salvo</p>}</div>
            <div className="text-right text-sm lg:order-last"><span className={c.alerta ? "font-medium text-erro" : ""} title={c.alerta ?? undefined}>{horas(c.horas)} de {limiteDe(p)}</span><div className="mt-1.5 hidden lg:block"><Barra fina valor={c.horas} total={limiteDe(p)} alem={!!c.alerta} /></div></div>
            <div className="col-span-2 grid justify-start gap-1 lg:col-span-1">
              {edita && (() => { const tudo = SEMANA_TODA.every((c) => tem.includes(c)); return <div className="flex gap-4 pl-14">
                <button type="button" className={LINK} aria-label={`${tudo ? "Limpar os dias" : "Marcar todos os dias"} de ${p.nome}`} onClick={() => marcar(p, tudo ? [] : [...new Set([...tem, ...SEMANA_TODA])])}>{tudo ? "Limpar" : "Todos"}</button>
                {TURNOS.map((t) => <button key={t.id} type="button" className={LINK} aria-label={`${t.nome} de segunda a sexta, ${p.nome}`} title={`Marcar ${t.nome.toLowerCase()} de segunda a sexta`} onClick={() => turno(p, t.id, tem)}>{t.nome}</button>)}</div>; })()}
              {TURNOS.map((t) => (
              <div key={t.id} role="group" aria-label={`${p.nome}, ${t.nome.toLowerCase()}`} className="grid grid-cols-[52px_repeat(6,32px)] items-center gap-1">
                <span className="text-xs text-suave">{t.nome}</span>
                {DIAS.map((d) => { const casa = `${t.id}${d.n}` as Casa, sim = tem.includes(casa), aula = comAula.has(casa); return (
                  <button key={casa} type="button" disabled={!edita} aria-pressed={sim} aria-label={`${nomeDia(d.n)}${aula ? ", já há aula" : ""}`} onClick={() => marcar(p, sim ? tem.filter((x) => x !== casa) : [...tem, casa])}
                    className={`relative h-7 rounded-md text-xs disabled:cursor-default ${sim ? "bg-principal font-medium text-na-principal" : `${aula && tem.length ? "bg-erro-claro text-erro" : "bg-plano text-suave"} enabled:hover:bg-principal-claro enabled:hover:text-na-principal-claro`}`}>{d.curto}{aula && <span aria-hidden className="absolute top-0.5 right-0.5 size-1 rounded-full bg-current" />}</button>); })}</div>))}</div>
          </li>); })}</ul>
    </>
  );
}
