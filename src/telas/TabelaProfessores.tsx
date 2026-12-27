import { useEffect, useRef, useState } from "react";
import { mudar, useLoja } from "../loja";
import { horas, limiteDe, type Analise } from "../regras";
import { DIAS, SEMANA_TODA, TURNOS, nomeDia, type Casa, type Professor, type Turno } from "../tipos";
import { Barra } from "../ui/pecas";
import { abrirRelatorio } from "./filtro";

const FORTE = "border-suave bg-cartao font-medium", ESPERA = 1100, BOTAO = "min-h-10 rounded-md border px-1 text-base hover:border-principal hover:bg-plano xl:min-h-9";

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
      {edita && vazios.length > 0 && <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl bg-plano px-5 py-4"><p className="mr-auto"><strong className="font-semibold">{vazios.length === 1 ? "1 professor sem dias" : `${vazios.length} professores sem dias`}</strong><span className="block text-suave">Podem em qualquer dia? Preencha todos de uma vez. Quem já informou não muda.</span></p>
        <button type="button" className="botao bg-fundo" onClick={preencherVazios}>Marcar todos os dias para {vazios.length === 1 ? "ele" : `os ${vazios.length}`}</button></div>}
      <p className="mb-3 text-suave">{edita ? "Toque em um dia para marcar ou desmarcar. Todos, Manhã e Noite marcam de segunda a sexta. " : ""}<span className="whitespace-nowrap">O ponto <span aria-hidden className="mx-0.5 inline-block size-1.5 rounded-full bg-tinta align-middle" /> indica dia em que já há aula.</span></p>
      <ul className="divide-y divide-linha border-y border-linha">{lista.map((p) => {
        const c = an.cargas.get(p.id)!, tem = rascunho[p.id] ?? p.disponibilidade, comAula = new Set(c.aulas.filter((a) => a.aula.dia).map((a) => `${a.turma.turno}${a.aula.dia}` as Casa));
        const fora = tem.length ? c.aulas.filter((a) => a.aula.dia && !tem.includes(`${a.turma.turno}${a.aula.dia}` as Casa)).length : 0;
        const regras = [p.maxDias !== null && `até ${p.maxDias === 1 ? "1 dia" : `${p.maxDias} dias`}`, p.umTurno && "um turno por dia"].filter(Boolean).join(", ");
        return (
          <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2.5 py-3 xl:grid-cols-[minmax(0,1fr)_auto_120px] xl:px-2">
            <div className="min-w-0"><button type="button" className="elo min-h-8 max-w-full text-left font-medium" onClick={() => abrir(p.id)}>{p.nome}</button>
              <p className="truncate text-base text-suave" title={p.disciplinas.join(", ")}>{p.disciplinas.length ? `${p.disciplinas.slice(0, 2).join(", ")}${p.disciplinas.length > 2 ? ` e mais ${p.disciplinas.length - 2}` : ""}` : "Nenhuma disciplina informada"}</p>
              {regras && <p className="text-base text-suave">Pode {regras}</p>}
              {fora > 0 ? <button type="button" className="min-h-8 text-left text-base font-medium text-erro underline underline-offset-4" onClick={() => abrirRelatorio("professor", { professor: p.id })}>{fora === 1 ? "1 aula fora destes dias" : `${fora} aulas fora destes dias`}</button>
                : salvos.includes(p.id) && !rascunho[p.id] && tem.length > 0 && <p className="text-base font-semibold text-certo">✓ Salvo</p>}</div>
            <div className="text-right xl:order-last"><span className={c.alerta ? "font-semibold text-erro" : ""} title={c.alerta ?? undefined}>{horas(c.horas)} de {limiteDe(p)}</span><div className="mt-1.5 hidden xl:block"><Barra valor={c.horas} total={limiteDe(p)} alem={!!c.alerta} /></div></div>
            <div className={`col-span-2 grid gap-1 sm:grid-cols-2 sm:gap-x-5 xl:col-span-1 xl:gap-x-1 ${edita ? "xl:grid-cols-[72px_auto]" : "xl:grid-cols-1"}`}>
              {edita && (() => { const tudo = SEMANA_TODA.every((c) => tem.includes(c)); return <button type="button" className={`${BOTAO} ${tudo ? "border-transparent text-suave" : FORTE} sm:col-span-2 xl:col-span-1 xl:row-span-2`} aria-label={`${tudo ? "Limpar os dias" : "Marcar todos os dias"} de ${p.nome}`} onClick={() => marcar(p, tudo ? [] : [...new Set([...tem, ...SEMANA_TODA])])}>{tudo ? "Limpar" : <>Todos<span className="xl:hidden"> os dias</span></>}</button>; })()}
              {TURNOS.map((t) => (
              <div key={t.id} role="group" aria-label={`${p.nome}, ${t.nome.toLowerCase()}`} className="grid grid-cols-[66px_repeat(6,minmax(0,1fr))] gap-1 xl:grid-cols-[66px_repeat(6,46px)]">
                <button type="button" disabled={!edita} className={edita ? `${BOTAO} ${FORTE}` : "min-h-10 text-left font-medium xl:min-h-9"} title={edita ? `Marcar ${t.nome.toLowerCase()} de segunda a sexta` : undefined} onClick={() => turno(p, t.id, tem)}>{t.nome}</button>
                {DIAS.map((d) => { const casa = `${t.id}${d.n}` as Casa, sim = tem.includes(casa), aula = comAula.has(casa); return (
                  <button key={casa} type="button" disabled={!edita} aria-pressed={sim} aria-label={`${nomeDia(d.n)}${aula ? ", já há aula" : ""}`} onClick={() => marcar(p, sim ? tem.filter((x) => x !== casa) : [...tem, casa])}
                    className={`relative min-h-10 rounded-md border text-sm font-medium disabled:cursor-default xl:min-h-9 ${sim ? (t.id === "M" ? "border-principal bg-principal-claro text-na-principal-claro" : "border-principal bg-principal text-na-principal") : `${aula && tem.length ? "border-erro text-erro" : "border-linha text-suave"} enabled:hover:border-principal`}`}>{d.curto}{aula && <span aria-hidden className="absolute top-1 right-1 size-1.5 rounded-full bg-current" />}</button>); })}</div>))}</div>
          </li>); })}</ul>
    </>
  );
}
