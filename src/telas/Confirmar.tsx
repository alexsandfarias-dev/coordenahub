import { useMemo, useState } from "react";
import { passarPara } from "../acoes";
import { aConfirmar, confirmar, type AConfirmar, type Ligacao } from "../cenarios";
import { mudar, useLoja } from "../loja";
import { analisar, chave, horas, type AulaCheia } from "../regras";
import { Gaveta } from "../ui/pecas";

const motivo = (l: Ligacao) => (l.tipo === "parecida" ? `Leciona ${l.com}, de nome parecido.` : l.tipo === "area" ? `Leciona ${l.com}, da mesma área.` : "Não leciona nada da mesma área. Confira com atenção.");
const aulas = (n: number) => (n === 1 ? "1 aula" : `${n} aulas`);

/** Professores em disciplina nova para eles. Confirmar inclui a disciplina no cadastro; trocar passa as aulas a outro. */
export function Confirmar({ serve, fechar }: { serve: (a: AulaCheia) => boolean; fechar: () => void }) {
  const { dados } = useLoja();
  const an = useMemo(() => analisar(dados), [dados]), lista = useMemo(() => aConfirmar(an.aulas.filter(serve)), [an]);
  const [recado, setRecado] = useState("");
  const nomes = useMemo(() => [...dados.professores].sort((a, b) => a.nome.localeCompare(b.nome)), [dados]);
  const grupos = useMemo(() => { const m = new Map<string, AConfirmar[]>(); for (const x of lista) m.set(chave(x.nome), [...(m.get(chave(x.nome)) ?? []), x]); return [...m.values()]; }, [lista]);
  const aceitar = (l: AConfirmar[], texto: string) => { setRecado(texto); mudar(texto, confirmar(dados, l)); };
  const trocar = (x: AConfirmar, id: string) => {
    const p = dados.professores.find((y) => y.id === id)!, r = passarPara(dados, x.aulas.map((a) => a.aula.id), id), n = x.aulas.length;
    setRecado(r.passaram === n ? `${x.nome} passou para ${p.nome}.` : r.passaram ? `${r.passaram} de ${n} aulas passaram para ${p.nome}. As outras não cabem na semana dele.` : `Nenhuma aula de ${x.nome} cabe na semana de ${p.nome}. Nada mudou.`);
    if (r.passaram) mudar(`${x.nome}: ${aulas(r.passaram)} para ${p.nome}.`, r.dados);
  };
  return (
    <Gaveta titulo="Confirmar professores" sub="O sistema indicou estes professores para disciplinas que não estão no cadastro deles. Confirme ou troque." fechar={fechar}>
      <p role="status" className={recado ? "mb-4 rounded-lg bg-plano px-4 py-3" : ""}>{recado}</p>
      {!lista.length ? <p className="text-lg">Tudo confirmado. Cada professor tem no cadastro as disciplinas que vai dar.</p>
        : <><button type="button" className="botao mb-4 w-full" onClick={() => aceitar(lista, `${lista.length === 1 ? "1 indicação confirmada" : `${lista.length} indicações confirmadas`}.`)}>Confirmar {lista.length === 1 ? "a indicação" : `todas as ${lista.length}`}</button>
          <div className="divide-y divide-linha border-y border-linha">{grupos.map((g) => <section key={chave(g[0].nome)} className="py-4"><h3 className="text-lg leading-snug font-semibold">{g[0].nome}</h3>
            <ul>{g.map((x) => <li key={x.id} className="mt-3"><p><strong className="font-semibold">{x.professor.nome}</strong><span className="text-suave">, {x.aulas.map((a) => a.codigo).join(", ")}</span></p><p className={x.ligacao.tipo === "nenhuma" ? "text-erro" : "text-suave"}>{motivo(x.ligacao)}</p>
              <div className="mt-2 flex gap-2"><button type="button" className="botao" aria-label={`Confirmar ${x.professor.nome} em ${x.nome}`} onClick={() => aceitar([x], `${x.professor.nome} confirmado em ${x.nome}.`)}>Confirmar</button>
                <select className="campo min-w-0" aria-label={`Trocar ${x.professor.nome} em ${x.nome}`} value="" onChange={(e) => trocar(x, e.target.value)}><option value="">Trocar professor</option>{nomes.filter((p) => p.id !== x.professor.id).map((p) => <option key={p.id} value={p.id}>{p.nome}, {horas(an.cargas.get(p.id)!.horas)}</option>)}</select></div></li>)}</ul></section>)}</div></>}
    </Gaveta>
  );
}
