import { useMemo, useState } from "react";
import { removerDistribuicao } from "../acoes";
import { guardarCopia } from "../copias";
import { mudar, useLoja } from "../loja";
import { analisar } from "../regras";
import { SERVIDOR } from "../servidor";
import { Gaveta } from "../ui/pecas";
import { MAXIMO, guardarVersao, temVersaoIgual } from "../versoes";
import type { Lugar } from "./Cenarios";

/** Tira professor e dia das aulas, para recomeçar. Antes, guarda a distribuição como versão, que qualquer coordenador pode usar de volta. */
export function RemoverDistribuicao({ lugares, fechar }: { lugares: Lugar[]; fechar: () => void }) {
  const { dados, simulacao } = useLoja();
  const [onde, setOnde] = useState(0);
  const an = useMemo(() => analisar(dados), [dados]);
  const saem = lugares.map((l) => an.aulas.filter((a) => l.serve(a) && (a.aula.professorId || a.aula.dia)));
  const n = saem[onde].length, aulas = n === 1 ? "1 aula" : `${n} aulas`;
  const guardada = temVersaoIgual(dados), cheio = !guardada && dados.versoes.length >= MAXIMO;
  const nome = `Antes de remover, ${new Date().toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`;
  const remover = () => {
    void guardarCopia(dados, "antes").catch((e) => console.warn("Cópia não gravada", e));
    const ids = new Set(saem[onde].map((a) => a.aula.id));
    mudar(`Distribuição removida de ${aulas}.`, removerDistribuicao(simulacao || guardada || cheio ? dados : guardarVersao(dados, nome), ids));
    fechar(); scrollTo(0, 0);
  };
  return (
    <Gaveta titulo="Remover distribuição" sub="Tira o professor e o dia das aulas, para recomeçar." fechar={fechar}>
      <fieldset><legend className="rotulo">De onde</legend>
        <div className="lista divide-y divide-linha border-y border-linha">{lugares.map((l, i) => <label key={l.nome} className="flex min-h-11 cursor-pointer items-center gap-3"><input type="radio" name="rd-onde" className="size-5 accent-principal" checked={onde === i} onChange={() => setOnde(i)} /><span className="mr-auto font-medium">{l.nome}</span><span className="shrink-0 text-sm text-suave">{saem[i].length === 1 ? "1 aula" : `${saem[i].length} aulas`}</span></label>)}</div></fieldset>
      <dl className="mt-5 grid gap-3">
        <div><dt className="font-medium">Continua como está</dt><dd className="text-sm text-suave">Turmas, disciplinas, salas, professores e os dias que eles informaram.</dd></div>
        <div><dt className="font-medium">Como voltar atrás</dt><dd className="text-sm text-suave">{simulacao ? "Isto é uma simulação: os dados reais não mudam. Use Desfazer ou encerre a simulação." : cheio ? `Já existem ${MAXIMO} versões guardadas, e não cabe mais uma. Exclua uma em Versões antes de continuar, ou conte só com o Desfazer e a cópia deste navegador.` : guardada ? "A distribuição atual já está guardada em Versões. Clique em Usar para voltar a ela." : "A distribuição atual fica guardada em Versões, no fim desta página. Clique em Usar para voltar a ela."}</dd></div></dl>
      {SERVIDOR && !simulacao && <p className="mt-5 rounded-lg bg-erro-claro px-4 py-3 text-erro">A remoção vale para todos os coordenadores.</p>}
      <div className="mt-5 flex flex-wrap gap-3"><button type="button" className="botao" onClick={fechar}>Cancelar</button><button type="button" className="botao grow border-erro text-erro" disabled={!n} onClick={remover}>{n ? `Remover de ${aulas}` : "Nada para remover aqui"}</button></div>
    </Gaveta>
  );
}
