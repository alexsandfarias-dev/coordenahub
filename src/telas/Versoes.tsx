import { useMemo, useState } from "react";
import { mudar, useLoja } from "../loja";
import { horas } from "../regras";
import type { Dados } from "../tipos";
import { Pergunta } from "../ui/pecas";
import { MAXIMO, excluirVersao, guardarVersao, medir, nomeSugerido, usarVersao, type Medida } from "../versoes";

const COLUNAS: { nome: string; ver: (m: Medida) => string; valor: (m: Medida) => number; /** Mais é melhor? */ mais: boolean }[] = [
  { nome: "Com professor", ver: (m) => `${m.com} de ${m.total}`, valor: (m) => m.com, mais: true },
  { nome: "Conflitos", ver: (m) => String(m.conflitos), valor: (m) => m.conflitos, mais: false },
  { nome: "Dias de trabalho", ver: (m) => String(m.dias), valor: (m) => m.dias, mais: false },
  { nome: "Maior carga", ver: (m) => horas(m.maior), valor: (m) => m.maior, mais: false },
];
const quando = (t: string) => new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const igualA = (a: Dados, b: Dados) => a.aulas.every((x, i) => { const y = b.aulas[i]; return x.professorId === y.professorId && x.dia === y.dia && x.juntoDe === y.juntoDe && x.salaId === y.salaId; });

export function Versoes({ edita }: { edita: boolean }) {
  const { dados } = useLoja();
  const [nome, setNome] = useState<string | null>(null);
  const [pede, setPede] = useState<{ acao: "usar" | "excluir"; id: string } | null>(null);
  const linhas = useMemo(() => {
    const l = dados.versoes.map((v) => { const d = usarVersao(dados, v); return { id: v.id, nome: v.nome, quando: quando(v.quando), m: medir(d), agora: igualA(d, dados) }; });
    return [{ id: "", nome: "Atual", quando: "", m: medir(dados), agora: false }, ...l];
  }, [dados]);
  const guardada = linhas.some((l) => l.agora), v = pede && dados.versoes.find((x) => x.id === pede.id), cheio = dados.versoes.length >= MAXIMO;
  const melhor = (c: (typeof COLUNAS)[number], l: (typeof linhas)[number]) => { const t = linhas.map((x) => c.valor(x.m)), alvo = c.mais ? Math.max(...t) : Math.min(...t); return new Set(t).size > 1 && c.valor(l.m) === alvo; };
  return (
    <section id="versoes" className="folha scroll-mt-6"><h2 className="text-2xl font-bold">Versões</h2>
      <p className="mt-1 max-w-[70ch] text-suave">{dados.versoes.length ? "Compare e escolha. Em destaque, o melhor de cada coluna. Dias de trabalho soma os dias em que cada professor precisa vir." : "Guarde a distribuição atual antes de testar outra ideia. Depois compare as duas e fique com a melhor."}</p>
      {dados.versoes.length > 0 && <table className="mt-3 w-full border-collapse text-left"><thead className="hidden md:table-header-group"><tr className="border-b border-linha text-suave"><th scope="col" className="py-2 font-normal">Versão</th>{COLUNAS.map((c) => <th key={c.nome} scope="col" className="py-2 pr-4 font-normal">{c.nome}</th>)}<th scope="col"><span className="sr-only">Ações</span></th></tr></thead>
        <tbody>{linhas.map((l) => <tr key={l.id} className="grid grid-cols-2 gap-x-4 gap-y-1 border-b border-linha py-3 md:table-row md:py-0">
          <th scope="row" className="col-span-2 font-semibold md:py-3 md:pr-4">{l.nome}{l.quando && <span className="ml-2 font-normal text-suave">{l.quando}{l.agora && ", igual à atual"}</span>}</th>
          {COLUNAS.map((c) => <td key={c.nome} className="md:py-3 md:pr-4"><span className="block text-[15px] text-suave md:hidden">{c.nome}</span><span className={melhor(c, l) ? "rounded-md bg-manha px-2 py-0.5 font-bold text-na-manha md:-ml-2" : ""}>{c.ver(l.m)}</span></td>)}
          <td className="col-span-2 md:text-right">{l.id && edita && <span className="inline-flex gap-2">{!l.agora && <button type="button" className="botao" aria-label={`Usar ${l.nome}`} onClick={() => setPede({ acao: "usar", id: l.id })}>Usar</button>}<button type="button" className="elo min-h-11 px-2 text-suave" aria-label={`Excluir ${l.nome}`} onClick={() => setPede({ acao: "excluir", id: l.id })}>Excluir</button></span>}</td></tr>)}</tbody></table>}
      {edita && (cheio ? <p className="mt-4 text-suave">Já são {MAXIMO} versões. Exclua uma para guardar outra.</p> : !guardada && <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); const n = nome?.trim() || nomeSugerido(dados); mudar(`${n} guardada.`, guardarVersao(dados, n)); setNome(null); }}>
        <div><label className="rotulo" htmlFor="vs-n">Nome</label><input id="vs-n" className="campo w-56" maxLength={60} value={nome ?? nomeSugerido(dados)} onChange={(e) => setNome(e.target.value)} /></div><button className="botao">Guardar versão atual</button></form>)}
      {v && pede.acao === "usar" && <Pergunta titulo={`Usar ${v.nome}?`} texto={`Professores, dias e salas das aulas voltam a ser os dela. ${guardada ? "A distribuição atual já está guardada." : "A distribuição atual não está guardada como versão, mas você pode desfazer logo em seguida."}`} acao="Usar esta versão" fechar={() => setPede(null)} confirmar={() => mudar(`${v.nome} em uso.`, usarVersao(dados, v))} />}
      {v && pede.acao === "excluir" && <Pergunta titulo={`Excluir ${v.nome}?`} texto="A distribuição atual não muda." acao="Excluir versão" fechar={() => setPede(null)} confirmar={() => mudar(`${v.nome} excluída.`, excluirVersao(dados, v.id))} />}
    </section>
  );
}
