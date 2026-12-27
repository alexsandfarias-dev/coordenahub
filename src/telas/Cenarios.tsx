import { useEffect, useMemo, useState } from "react";
import { MODOS, aConfirmar, capacidade, gerarCenario, medirCenario, type Modo } from "../cenarios";
import type { Pedido } from "../cenarios.worker";
import { mudar, simular, useLoja } from "../loja";
import { incompleta } from "../meus";
import { LIMITE, analisar, horas, type AulaCheia } from "../regras";
import { SERVIDOR } from "../servidor";
import type { Aula, Dados } from "../tipos";
import { PREVIA } from "../ui/entregar";
import { Gaveta } from "../ui/pecas";
import { MAXIMO, guardarVersao, temVersaoIgual } from "../versoes";

export interface Lugar { nome: string; serve: (a: AulaCheia) => boolean }
const aulas = (n: number) => (n === 1 ? "1 aula" : `${n} aulas`), profs = (n: number) => (n === 1 ? "1 professor" : `${n} professores`);
const meia = (n: number) => horas(Math.round(n * 2) / 2);

/** Monta os três cenários, um por vez, e avisa a cada um que fica pronto. */
function montar(dados: Dados, serve: Lugar["serve"], manter: boolean, pronto: (m: Modo, a: Aula[]) => void, falhou: () => void) {
  if (PREVIA) {
    let vivo = true;
    const ir = (i: number) => setTimeout(() => { if (!vivo || !MODOS[i]) return; pronto(MODOS[i].id, gerarCenario(dados, MODOS[i].id, { escopo: serve, manter }).aulas); ir(i + 1); }, 30);
    ir(0);
    return () => { vivo = false; };
  }
  const w = new Worker(new URL("../cenarios.worker.ts", import.meta.url), { type: "module" });
  w.onmessage = ({ data }: MessageEvent<{ modo: Modo; aulas: Aula[] }>) => pronto(data.modo, data.aulas);
  w.onerror = falhou;
  w.postMessage({ dados: { ...dados, versoes: [] }, ids: analisar(dados).aulas.filter(serve).map((a) => a.aula.id), manter } satisfies Pedido);
  return () => w.terminate();
}

/** Compara três formas de distribuir. Nada muda até a pessoa escolher uma. */
export function Cenarios({ lugares, fechar }: { lugares: Lugar[]; fechar: () => void }) {
  const { dados, simulacao } = useLoja();
  const an = useMemo(() => analisar(dados), [dados]);
  const [onde, setOnde] = useState(lugares.length - 1);
  const daqui = useMemo(() => an.aulas.filter(lugares[onde].serve), [an, onde]), definidas = daqui.filter((a) => a.prof && !a.junto).length;
  const [manter, setManter] = useState(() => an.aulas.some(incompleta));
  const [modo, setModo] = useState<Modo>(definidas ? "completa" : "equilibrada");
  const [prontos, setProntos] = useState<Partial<Record<Modo, Dados>>>({});
  const [falha, setFalha] = useState(false);
  useEffect(() => { setProntos({}); setFalha(false); return montar(dados, lugares[onde].serve, manter, (m, l) => setProntos((x) => ({ ...x, [m]: { ...dados, aulas: l } })), () => setFalha(true)); }, [dados, onde, manter]);

  const cap = useMemo(() => capacidade(dados), [dados]), cheios = Math.floor(cap.demanda / LIMITE);
  const resumo = useMemo(() => Object.fromEntries(MODOS.flatMap(({ id }) => { const d = prontos[id]; if (!d) return []; const a = analisar(d), eram = new Map(dados.aulas.map((x) => [x.id, x]));
    return [[id, { m: medirCenario(d, lugares[onde].serve), cargas: d.professores.map((p) => a.cargas.get(p.id)!.horas).sort((x, y) => y - x), mudam: d.aulas.filter((x) => { const e = eram.get(x.id)!; return e.professorId && (e.professorId !== x.professorId || e.dia !== x.dia); }).length, sem: a.aulas.filter((x) => !x.prof && lugares[onde].serve(x)), confirmar: aConfirmar(a.aulas.filter(lugares[onde].serve)) }]]; })), [prontos]) as Partial<Record<Modo, Resumo>>;
  const r = resumo[modo], escolhido = MODOS.find((x) => x.id === modo)!, igual = !!prontos[modo] && prontos[modo]!.aulas.every((a, i) => a.professorId === dados.aulas[i].professorId && a.dia === dados.aulas[i].dia);
  const usar = () => {
    const novo = prontos[modo]!, guarda = !simulacao && dados.aulas.some((a) => a.professorId) && !temVersaoIgual(dados) && dados.versoes.length < MAXIMO;
    const quando = new Date().toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    mudar(`${escolhido.nome}: ${r!.m.com} de ${r!.m.total} aulas com professor.`, { ...novo, versoes: guarda ? guardarVersao(dados, `Antes do cenário, ${quando}`).versoes : dados.versoes });
    fechar(); scrollTo(0, 0);
  };
  return (
    <Gaveta larga titulo="Gerar distribuição" sub="Compare três cenários e escolha um. Nada muda até você confirmar." fechar={fechar}>
      <div className="mb-5 flex flex-wrap items-end gap-x-8 gap-y-3">
        <div className="w-full sm:w-80"><label className="rotulo" htmlFor="cn-o">Onde</label><select id="cn-o" className="campo" value={onde} onChange={(e) => setOnde(Number(e.target.value))}>{lugares.map((l, i) => <option key={l.nome} value={i}>{l.nome}</option>)}</select></div>
        {definidas > 0 && <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 shrink-0 accent-principal" checked={manter} onChange={(e) => setManter(e.target.checked)} /><span>Manter {definidas === 1 ? "a aula que já tem" : `as ${definidas} aulas que já têm`} professor</span></label>}
      </div>
      {falha ? <p role="alert" className="mb-5 rounded-lg bg-erro-claro px-4 py-3 text-erro">Não foi possível montar os cenários. Recarregue a página e tente de novo.</p>
        : <fieldset className="grid gap-3 lg:grid-cols-3"><legend className="sr-only">Cenário</legend>{MODOS.map((c) => { const x = resumo[c.id], sim = c.id === modo; return (
          <label key={c.id} data-cenario={c.id} className={`flex cursor-pointer flex-col rounded-xl border p-4 has-focus-visible:outline-2 has-focus-visible:outline-principal ${sim ? "border-principal bg-plano dark:border-principal" : "border-borda hover:border-principal"}`}>
            <span className="flex items-center gap-3"><input type="radio" name="cenario" className="size-5 shrink-0 accent-principal outline-none dark:accent-manha" checked={sim} onChange={() => setModo(c.id)} /><strong className="text-lg leading-tight">{c.nome}</strong></span>
            <span className="mt-2 text-sm text-suave lg:min-h-18">{c.texto}</span>
            {x ? <><span className="mt-3 flex items-baseline gap-2"><strong className="numero">{x.m.com}</strong><span>de {x.m.total} aulas com professor</span></span>
              <Cargas valores={x.cargas} />
              <span className="mt-3 grid lista divide-y divide-linha border-t border-linha">
                <Linha nome="Horas por professor" valor={x.m.menor === x.m.maior ? horas(x.m.maior) : `${horas(x.m.menor)} a ${horas(x.m.maior)}`} />
                <Linha nome="Com 27 h ou mais" valor={x.m.cheios ? profs(x.m.cheios) : "Ninguém"} />
                <Linha nome="Sem carga horária" valor={x.m.semAula ? profs(x.m.semAula) : "Ninguém"} />
                <Linha nome="Conflitos" valor={x.m.conflitos ? String(x.m.conflitos) : "Nenhum"} ruim={x.m.conflitos > 0} />
                {x.m.semDia > 0 && <Linha nome="Sem dia livre na semana" valor={aulas(x.m.semDia)} />}
                {definidas > 0 && <Linha nome="Mudam em relação a hoje" valor={x.mudam ? aulas(x.mudam) : "Nenhuma"} />}</span></>
              : <span role="status" className="mt-3 grid min-h-60 place-items-center rounded-xl bg-plano text-sm text-suave motion-safe:animate-pulse">Montando</span>}
          </label>); })}</fieldset>}
      <p className="mt-3 text-sm text-suave">{cap.texto} {cap.demanda < cap.oferta ? `Por isso, no máximo ${profs(cheios)} podem chegar a ${horas(LIMITE)}.` : "A demanda passa do limite: faltam professores."} Aula EAD não ocupa dia nem soma horas.</p>
      {r && <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {r.confirmar.length > 0 && <section><h3 className="titulo-cartao">{aulas(r.m.novas)} para confirmar depois</h3><p className="mt-1 max-w-[62ch] text-sm text-suave">Ninguém tem estas disciplinas no cadastro ou não havia horário com quem tem. O sistema indicou alguém da mesma área. Depois de usar o cenário, o Painel mostra a lista para você confirmar ou trocar.</p>
          <details className="mt-2"><summary className="min-h-11 content-center font-medium">Ver indicações</summary><ul className="lista divide-y divide-linha border-y border-linha">{r.confirmar.map((x) => <li key={x.id} className="py-2"><strong className="font-medium">{x.nome}</strong><span className="block text-sm text-suave">{x.professor.nome}, {aulas(x.aulas.length)}</span></li>)}</ul></details></section>}
        {r.sem.length > 0 && <section><h3 className="titulo-cartao text-erro">{r.sem.length === 1 ? "1 aula fica" : `${r.sem.length} aulas ficam`} sem professor</h3><p className="mt-1 text-sm text-suave">Não há professor com dia e horas livres. Marque mais dias em Professores e gere de novo.</p><ul className="mt-2 lista divide-y divide-linha border-y border-linha">{r.sem.slice(0, 12).map((a) => <li key={a.aula.id} className="py-2">{a.disc.nome} <span className="text-sm text-suave">{a.codigo}</span></li>)}</ul>{r.sem.length > 12 && <p className="mt-2 text-sm text-suave">E mais {r.sem.length - 12}.</p>}</section>}
      </div>}
      <div className="sticky bottom-0 -mx-5 mt-6 flex flex-wrap items-center gap-3 border-t border-linha bg-fundo px-5 py-4">
        <button type="button" className="botao botao-forte grow sm:grow-0" disabled={!r || igual} onClick={usar}>{igual ? "Igual à distribuição atual" : `Usar ${escolhido.nome.toLowerCase()}`}</button>
        {!simulacao && <button type="button" className="botao grow sm:grow-0" disabled={!r || igual} onClick={() => { simular(); usar(); }}>Testar em simulação</button>}
        <p className="hidden text-sm text-suave sm:block">{simulacao ? "Fica só na sua simulação." : `Usar vale ${SERVIDOR ? "para todos os coordenadores" : "na hora"}. Dá para desfazer.`}</p></div>
    </Gaveta>
  );
}
interface Resumo { m: ReturnType<typeof medirCenario>; cargas: number[]; mudam: number; sem: AulaCheia[]; confirmar: ReturnType<typeof aConfirmar> }
const Linha = ({ nome, valor, ruim = false }: { nome: string; valor: string; ruim?: boolean }) => <span className="flex justify-between gap-4 py-2"><span className="text-sm text-suave">{nome}</span><strong className={`text-right font-medium ${ruim ? "text-erro" : ""}`}>{valor}</strong></span>;
/** Uma barra por professor, da maior carga para a menor. A linha marca o limite de 30 h. */
function Cargas({ valores }: { valores: number[] }) {
  const com = valores.filter((h) => h > 0), media = com.reduce((a, b) => a + b, 0) / (com.length || 1);
  return <span role="img" aria-label={`Carga de cada professor. Média de ${meia(media)} entre os ${com.length} com carga.`} className="mt-4 block">
    <span className="mb-1 flex justify-between text-sm text-suave"><span>Carga de cada professor</span><span>{LIMITE} h</span></span>
    <span className="flex h-20 items-end gap-px border-t border-b border-t-linha border-b-suave">{valores.map((h, i) => <span key={i} title={horas(h)} className="min-w-0 flex-1 rounded-t-sm bg-principal" style={{ height: `${Math.min(100, (h / LIMITE) * 100)}%` }} />)}</span></span>;
}
