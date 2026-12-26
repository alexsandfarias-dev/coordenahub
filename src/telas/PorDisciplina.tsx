import { useDeferredValue, useMemo } from "react";
import { mudar, useLoja } from "../loja";
import { analisar, escolherPorDisciplina, horas, semQuemLecione, semelhanca, type AulaCheia } from "../regras";
import { Gaveta } from "../ui/pecas";
import { escolherDono, limparDonos, useDonos } from "./filtro";

/** Mesmo teto do preenchimento automático: acima disto, avisa. */
const ALTA = 20;
const aulas = (n: number) => (n === 1 ? "1 aula" : `${n} aulas`);

/** Uma escolha por disciplina resolve todas as turmas dela. As escolhas ficam guardadas até distribuir. */
export function PorDisciplina({ serve, fechar }: { serve: (a: AulaCheia) => boolean; fechar: () => void }) {
  const { dados } = useLoja();
  const donos = useDonos(), adiados = useDeferredValue(donos);
  const an = useMemo(() => analisar(dados), [dados]);
  const grupos = useMemo(() => semQuemLecione(dados, an, serve), [dados, an]);
  const depois = useMemo(() => escolherPorDisciplina(dados, grupos, adiados), [dados, grupos, adiados]);
  const an2 = useMemo(() => analisar(depois), [depois]);
  const nomes = useMemo(() => [...dados.professores].sort((a, b) => a.nome.localeCompare(b.nome)), [dados]);
  const escolhidos = grupos.filter((g) => adiados[g.chave] && dados.professores.some((p) => p.id === adiados[g.chave]));
  const cabem = (l: AulaCheia[]) => l.filter((a) => an2.porId.get(a.aula.id)?.prof).length;
  const total = escolhidos.reduce((n, g) => n + cabem(g.aulas), 0);
  const distribuir = () => { mudar(`${aulas(total)} ${total === 1 ? "distribuída" : "distribuídas"}.`, depois); limparDonos(); fechar(); };
  return (
    <Gaveta titulo="Quem vai dar estas disciplinas?" sub="Ninguém leciona estas disciplinas no cadastro. Sua escolha vale para todas as turmas." fechar={fechar}>
      <ul className="mb-5 divide-y divide-linha border-y border-linha">{grupos.map((g) => {
        const dono = donos[g.chave] ?? "", prof = dados.professores.find((p) => p.id === adiados[g.chave]), n = cabem(g.aulas);
        const parecidos = nomes.map((p) => ({ p, s: Math.max(0, ...p.disciplinas.map((x) => semelhanca(x, g.nome))) })).filter((x) => x.s >= 0.5).sort((a, b) => b.s - a.s).slice(0, 6).map((x) => x.p);
        const opcao = (p: (typeof nomes)[number]) => <option key={p.id} value={p.id}>{p.nome}, {horas(an2.cargas.get(p.id)!.horas)}</option>;
        const cursos = [...new Set(g.aulas.map((a) => dados.cursos.find((c) => c.id === a.turma.cursoId)!.sigla))].join(", ");
        return (
          <li key={g.chave} className="py-3"><label htmlFor={`pd-${g.chave}`} className="block leading-snug font-semibold">{g.nome}</label>
            <p className="mb-2 text-suave">{aulas(g.aulas.length)}, {cursos}</p>
            <select id={`pd-${g.chave}`} className="campo" value={dono} onChange={(e) => escolherDono(g.chave, e.target.value)}>
              <option value="">Escolher professor</option>
              {parecidos.length > 0 && <optgroup label="Lecionam algo parecido">{parecidos.map(opcao)}</optgroup>}
              <optgroup label={parecidos.length ? "Outros professores" : "Professores"}>{nomes.filter((p) => !parecidos.includes(p)).map(opcao)}</optgroup></select>
            {prof && prof.limite === null && an2.cargas.get(prof.id)!.horas > ALTA && <p className="mt-1.5 text-erro">{prof.nome} ficaria com {horas(an2.cargas.get(prof.id)!.horas)} por semana, sem limite no cadastro.</p>}
            {prof && n < g.aulas.length && <p className="mt-1.5 text-erro">{n ? `Só ${n} de ${g.aulas.length} cabem` : "Nenhuma aula cabe"} nos horários e no limite dele. As outras continuam sem professor.</p>}</li>); })}</ul>
      <button type="button" className="botao botao-forte sticky bottom-4 w-full disabled:border-linha disabled:bg-plano disabled:text-suave disabled:opacity-100" disabled={!escolhidos.length || donos !== adiados} onClick={distribuir}>
        {escolhidos.length ? (total ? `Distribuir ${aulas(total)}` : "Salvar no cadastro") : "Escolha pelo menos um professor"}</button>
    </Gaveta>
  );
}
