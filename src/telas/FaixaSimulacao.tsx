import { useMemo, useState } from "react";
import { aplicarSimulacao, descartarSimulacao, guardarSimulacao, useLoja } from "../loja";
import { horas } from "../regras";
import { SERVIDOR } from "../servidor";
import { juntar, type Simulacao } from "../simulacao";
import { Gaveta, Pergunta } from "../ui/pecas";
import { MAXIMO, medir, type Medida } from "../versoes";

/** Fica no alto de todas as telas enquanto a pessoa simula. No papel, avisa que não é a distribuição real. */
export function FaixaSimulacao({ s }: { s: Simulacao }) {
  const [concluir, setConcluir] = useState(false);
  return (
    <>
      <div role="status" className="sticky top-0 z-15 flex min-h-15 flex-wrap items-center gap-x-4 gap-y-1 bg-manha px-4 py-2 text-na-manha md:px-6 print:hidden"><p className="mr-auto leading-snug"><strong>Simulação.</strong> <span className="hidden sm:inline">Só você vê estas mudanças. </span>{s.passos === 0 ? "Mexa à vontade." : s.passos === 1 ? "1 mudança." : `${s.passos} mudanças.`}</p>
        <button type="button" className="min-h-11 rounded-lg bg-na-manha px-4 font-medium text-manha hover:opacity-90" onClick={() => setConcluir(true)}>Encerrar</button></div>
      <p className="hidden pb-2 font-semibold print:block">Simulação. Esta não é a distribuição oficial.</p>
      {concluir && <Concluir s={s} fechar={() => setConcluir(false)} />}
    </>
  );
}

const LINHAS: { nome: string; ver: (m: Medida) => string; valor: (m: Medida) => number; mais: boolean }[] = [
  { nome: "Aulas com professor", ver: (m) => `${m.com} de ${m.total}`, valor: (m) => m.com, mais: true },
  { nome: "Conflitos", ver: (m) => String(m.conflitos), valor: (m) => m.conflitos, mais: false },
  { nome: "Dias de trabalho", ver: (m) => String(m.dias), valor: (m) => m.dias, mais: false },
  { nome: "Maior carga", ver: (m) => horas(m.maior), valor: (m) => m.maior, mais: false },
];
function Concluir({ s, fechar }: { s: Simulacao; fechar: () => void }) {
  const { dados } = useLoja();
  const [perguntar, setPerguntar] = useState<"aplicar" | "descartar" | null>(null);
  const real = useMemo(() => medir(s.real), [s.real]), minha = useMemo(() => medir(dados), [dados]), { repetidos } = useMemo(() => juntar(s.base, dados, s.real), [s, dados]);
  const nada = s.passos === 0, cheio = s.real.versoes.length >= MAXIMO;
  const opcao = (titulo: string, texto: string, acao: string, ir: () => void, forte = false, pode = true) => <li className="py-4"><h3 className="text-lg font-semibold">{titulo}</h3><p className="mt-1 mb-3 text-suave">{texto}</p><button type="button" disabled={!pode} className={`botao w-full ${forte ? "botao-forte" : ""}`} onClick={ir}>{acao}</button></li>;
  return (
    <Gaveta titulo="Encerrar a simulação" sub="Compare com os dados reais e escolha o que fazer." fechar={fechar}>
      <table className="w-full border-collapse text-left"><thead><tr className="border-b border-linha text-suave"><td /><th scope="col" className="py-2 pr-3 font-normal">Real</th><th scope="col" className="py-2 font-normal">Simulação</th></tr></thead>
        <tbody>{LINHAS.map((l) => { const melhor = l.valor(minha) !== l.valor(real) && l.valor(minha) > l.valor(real) === l.mais; return <tr key={l.nome} className="border-b border-linha"><th scope="row" className="py-2.5 pr-3 font-semibold">{l.nome}</th><td className="pr-3">{l.ver(real)}</td><td><span className={melhor ? "-ml-2 rounded-md bg-manha px-2 py-0.5 font-semibold text-na-manha" : ""}>{l.ver(minha)}</span></td></tr>; })}</tbody></table>
      <p className="mt-2 text-base text-suave">Em destaque, o que a simulação melhora. Dias de trabalho soma os dias em que cada professor precisa vir.</p>
      <ul className="mt-3 divide-y divide-linha">
        {!nada && opcao("Aplicar", `As mudanças passam a valer${SERVIDOR ? " para todos os coordenadores" : ""}.${repetidos ? ` ${repetidos === 1 ? "1 item também foi mudado" : `${repetidos} itens também foram mudados`} por outra pessoa durante a simulação; vale o que você simulou.` : ""}`, "Aplicar a simulação", () => setPerguntar("aplicar"), true)}
        {!nada && opcao("Guardar para depois", cheio ? `Já existem ${MAXIMO} versões guardadas. Exclua uma para guardar outra.` : "Fica em Versões, na tela Distribuição, sem mudar nada agora. Guarda o professor, o dia e a sala de cada aula; mudanças no cadastro não vão junto.", "Guardar em Versões", () => { fechar(); guardarSimulacao(); }, false, !cheio)}
        {opcao(nada ? "Sair" : "Descartar", nada ? "Você ainda não mudou nada." : "Volta aos dados reais e apaga o que foi simulado.", nada ? "Sair da simulação" : "Descartar a simulação", () => { if (!nada) return setPerguntar("descartar"); fechar(); descartarSimulacao(); })}</ul>
      {perguntar === "descartar" && <Pergunta titulo="Descartar a simulação?" texto={`${s.passos === 1 ? "A mudança simulada se perde" : `As ${s.passos} mudanças simuladas se perdem`}. Não dá para desfazer.`} acao="Descartar" fechar={() => setPerguntar(null)} confirmar={() => { fechar(); descartarSimulacao(); }} />}
      {perguntar === "aplicar" && <Pergunta titulo="Aplicar a simulação?" texto={`Suas mudanças entram nos dados reais${SERVIDOR ? ", para todos os coordenadores" : ""}. Você pode desfazer logo em seguida.`} acao="Aplicar" fechar={() => setPerguntar(null)} confirmar={() => { fechar(); aplicarSimulacao(); }} />}
    </Gaveta>
  );
}
