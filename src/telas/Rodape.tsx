import { useState } from "react";
import { NUVEM, SERVIDOR } from "../servidor";
import { Novidades } from "./Novidades";
declare const __VERSAO__: string;

export const DUVIDAS: [string, string][] = [
  ["Por onde eu começo?", "Pela etapa em destaque no Painel. Ao concluir uma, a próxima fica em destaque."],
  ["Qual é a diferença entre os três cenários?", "Carga cheia concentra as aulas para levar o máximo de professores a 30 horas. Carga equilibrada divide as horas conforme a disponibilidade. Completar e corrigir preenche o que falta e resolve conflitos, mudando o mínimo."],
  ["Gerar a distribuição muda o que eu já fiz?", "Só se você quiser. Deixe marcado Manter as aulas que já têm professor. O cenário Completar e corrigir pode trocar alguma para resolver conflito, e mostra quantas mudam. A distribuição anterior fica em Versões."],
  ["Por que nem todo professor chega a 30 horas?", "Porque a soma das aulas do semestre é menor que a soma dos limites. A janela Gerar distribuição mostra a conta e quantos professores podem chegar lá."],
  ["Como envio o horário a cada professor?", "Em Professores, use Enviar horários. O sistema monta a imagem e a mensagem de cada um para o WhatsApp, e avisa se o horário mudar depois do envio."],
  ["Onde encontro o mapa de turmas?", "Em Relatórios, em Mapa de turmas. Sai uma folha por curso e turno, para imprimir ou abrir no Excel."],
  ["Posso testar outra distribuição sem perder a atual?", "Sim. Em Distribuição, abra Mais opções. Em Versões, guarde a atual e mude o que quiser; em Simular, teste em uma cópia só sua. A tabela compara as duas, e você volta à anterior quando quiser."],
  ["Onde ficam os dados?", SERVIDOR ? `${NUVEM ? "Na nuvem" : "No servidor"}, e são os mesmos para todos os coordenadores. O que um muda aparece para os outros em segundos.` : "Só neste navegador. Se ele for limpo, tudo se perde. Baixe o backup em Arquivos sempre que avançar no trabalho."],
  SERVIDOR ? ["Quem mudou uma aula?", "O Painel mostra as últimas alterações. Em Ver todas, o histórico traz quem mudou o quê e quando."] : ["Como envio meu trabalho a outro coordenador?", "Em Arquivos, baixe o Backup completo e envie o arquivo. Quem recebe importa no mesmo lugar, e os dados dele são substituídos pelos seus."],
  ["E se alguém apagar ou importar algo errado?", "Use Desfazer logo em seguida. Se já passou, abra Arquivos e restaure uma das cópias automáticas ou o último backup baixado. A troca vale para todos os coordenadores."],
  ["Quantas horas cada professor pode ter?", "Até 15 horas de manhã e 15 à noite, 30 por semana. Aula presencial, estágio e TCC valem 3 horas cada, e extensão, 4. O sistema não passa disso ao distribuir e avisa se alguém passar."],
  ["Como informo os horários e as regras de um professor?", "Em Professores, toque nos dias em que ele pode, na própria lista. O sistema salva sozinho. Para o máximo de dias, um limite menor de horas ou as disciplinas, clique no nome dele. Também dá para importar do Excel em Arquivos."],
  ["O que conta na carga do professor?", "Presencial, extensão, estágio e TCC, conforme a escolha no fim da tela Professores. EAD nunca conta. Turmas que assistem juntas contam uma vez."],
  ["Por que turmas do mesmo curso têm disciplinas diferentes?", "Cada turma segue a matriz com que entrou. Em Distribuição, use Trocar matriz se alguma for exceção."],
];

export function Duvidas({ lista = DUVIDAS, abertas = false }: { lista?: typeof DUVIDAS; abertas?: boolean }) {
  return (
    <section id="duvidas" aria-labelledby="duvidas-t" className="scroll-mt-4"><div className="folha grid gap-x-8 gap-y-3 lg:grid-cols-[260px_minmax(0,1fr)]">
      <div><h2 id="duvidas-t" className="titulo-cartao">Dúvidas comuns</h2><p className="mt-1 text-sm text-suave">Se a sua não estiver aqui, fale com o administrador do sistema.</p></div>
      <div className="lista divide-y divide-linha border-y border-linha">{lista.map(([p, r]) => (
        <details key={p} open={abertas} className="group"><summary className="flex min-h-11 list-none items-center justify-between gap-4 py-2 font-medium hover:underline [&::-webkit-details-marker]:hidden">{p}<Seta /></summary><p className="max-w-[68ch] pb-4 text-sm text-suave">{r}</p></details>))}</div>
    </div></section>
  );
}
/** Gira quando o <details className="group"> em volta abre. */
export const Seta = () => <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-sm text-suave transition-transform group-open:rotate-180 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>;

/** Autoria, no formato usado nos sistemas do professor. */
export const Autoria = () => <>© 2026 CoordenaHub · Prof. Alexsander Farias</>;

export function Rodape({ abrirArquivos }: { abrirArquivos: () => void }) {
  const [novidades, setNovidades] = useState(false);
  return (
    <footer className="mt-6 border-t border-linha bg-fundo text-base print:hidden"><div className="mx-auto flex w-full max-w-[1420px] flex-col-reverse items-center gap-x-8 px-4 py-3 md:px-6 lg:flex-row lg:justify-between">
      <p className="py-2 text-center text-sm text-suave"><Autoria /></p>
      <nav aria-label="Rodapé" className="flex flex-wrap justify-center gap-x-6"><a className="elo flex min-h-11 items-center" href="#como-usar">Como usar</a><a className="elo flex min-h-11 items-center" href="#duvidas">Dúvidas</a><button type="button" className="elo min-h-11" onClick={abrirArquivos}>Backup e planilhas</button><a className="elo flex min-h-11 items-center" href="#privacidade" target="_blank" rel="noopener">Privacidade</a><a className="elo flex min-h-11 items-center" href="#termos" target="_blank" rel="noopener">Termos</a>
        <button type="button" className="elo min-h-11" onClick={() => setNovidades(true)}>Novidades da versão {__VERSAO__}</button></nav>
      </div>{novidades && <Novidades fechar={() => setNovidades(false)} />}</footer>
  );
}
