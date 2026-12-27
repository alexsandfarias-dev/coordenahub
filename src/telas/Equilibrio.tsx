import { useState } from "react";
import { useLoja } from "../loja";
import { horas, limiteDe, type Analise } from "../regras";
import { Barra } from "../ui/pecas";
import { abrirRelatorio } from "./filtro";

type Ver = "mais" | "menos" | "sem";
const QUANTOS = 8;
/** Quem está mais e menos carregado, contando as aulas de todos os cursos. */
export function Equilibrio({ an, abrir, largo }: { an: Analise; abrir: (id: string) => void; /** Ocupa a largura toda: usa duas colunas. */ largo: boolean }) {
  const { dados } = useLoja();
  const [ver, setVer] = useState<Ver>("mais");
  const l = dados.professores.map((p) => ({ p, c: an.cargas.get(p.id)! })), com = l.filter((x) => x.c.aulas.length), sem = l.filter((x) => !x.c.aulas.length);
  const lista = (ver === "sem" ? sem : [...com].sort((a, b) => (b.c.horas - a.c.horas) * (ver === "mais" ? 1 : -1))).slice(0, QUANTOS);
  const media = com.reduce((n, x) => n + x.c.horas, 0) / (com.length || 1);
  const abas: [Ver, string][] = [["mais", "Mais horas"], ["menos", "Menos horas"], ...(sem.length ? [["sem", `Sem aula ${sem.length}`] as [Ver, string]] : [])];
  return (
    <section className="folha"><h2 className="titulo-cartao">Equilíbrio da carga</h2><p className="mt-1 text-sm text-suave">Média de {horas(Math.round(media * 2) / 2)} entre os {com.length} professores com aula.</p>
      <div role="group" aria-label="Mostrar" className="mt-3 flex flex-wrap gap-1">{abas.map(([id, nome]) => <button key={id} type="button" aria-pressed={ver === id} onClick={() => setVer(id)} className="min-h-11 rounded-lg px-4 font-medium hover:bg-plano aria-pressed:bg-principal-claro aria-pressed:text-na-principal-claro">{nome}</button>)}</div>
      <ul className={`mt-2 grid gap-x-14 gap-y-0.5 ${largo ? "lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-4" : ""}`}>{lista.map(({ p, c }) => (
        <li key={p.id}><button type="button" onClick={() => abrir(p.id)} className="-mx-2 grid min-h-10 w-[calc(100%+16px)] grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 text-left hover:bg-plano">
          <span className="truncate">{p.nome}</span><Barra valor={c.horas} total={limiteDe(p)} alem={!!c.alerta} /><span className={`min-w-24 text-right ${c.alerta ? "font-medium text-erro" : "text-sm text-suave"}`}>{horas(c.horas)} de {limiteDe(p)}</span></button></li>))}</ul>
      <button type="button" className="elo mt-2 min-h-11" onClick={() => abrirRelatorio("professor", { situacao: "com" })}>Ver relatório por professor</button></section>
  );
}
