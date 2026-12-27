import { useLoja } from "../loja";
import { NUVEM, SERVIDOR } from "../servidor";
declare const __VERSAO__: string;

const REPOSITORIO = "https://github.com/alexsandfarias-dev/coordenahub";
export const DUVIDAS: [string, string][] = [
  ["Por onde eu começo?", "Pela etapa em destaque no Painel. Ao concluir uma, a próxima fica em destaque."],
  ["Gerar a distribuição muda o que eu já fiz?", "Não. O sistema só completa aulas vazias e mostra uma prévia antes de gravar. Se não gostar, use Desfazer ou Ctrl+Z."],
  ["Como envio o horário a cada professor?", "Em Professores, use Enviar horários. O sistema monta a imagem e a mensagem de cada um para o WhatsApp, e avisa se o horário mudar depois do envio."],
  ["Onde encontro o mapa de turmas?", "Em Relatórios, em Mapa de turmas. Sai uma folha por curso e turno, para imprimir ou abrir no Excel."],
  ["Posso testar outra distribuição sem perder a atual?", "Sim. Em Distribuição, na parte Versões, guarde a atual e mude o que quiser. A tabela compara as duas, e você volta à anterior quando quiser."],
  ["Onde ficam os dados?", SERVIDOR ? `${NUVEM ? "Na nuvem" : "No servidor"}, e são os mesmos para todos os coordenadores. O que um muda aparece para os outros em segundos.` : "Só neste navegador. Se ele for limpo, tudo se perde. Baixe o backup em Arquivos sempre que avançar no trabalho."],
  SERVIDOR ? ["Quem mudou uma aula?", "O Painel mostra as últimas alterações. Em Ver todas, o histórico traz quem mudou o quê e quando."] : ["Como envio meu trabalho a outro coordenador?", "Em Arquivos, baixe o Backup completo e envie o arquivo. Quem recebe importa no mesmo lugar, e os dados dele são substituídos pelos seus."],
  ["E se alguém apagar ou importar algo errado?", "Use Desfazer logo em seguida. Se já passou, abra Arquivos e restaure uma das cópias automáticas ou o último backup baixado. A troca vale para todos os coordenadores."],
  ["Quantas horas cada professor pode ter?", "Até 15 horas de manhã e 15 à noite, 30 por semana. Aula presencial, estágio e TCC valem 3 horas cada, e extensão, 4. O sistema não passa disso ao distribuir e avisa se alguém passar."],
  ["Como informo os horários e as regras de um professor?", "Clique no nome dele em Professores. Marque os dias em que pode, o máximo de dias e, se for menor que o geral, o limite de horas. Para vários de uma vez, use Editar todos ou importe do Excel em Arquivos."],
  ["O que conta na carga do professor?", "Presencial, extensão, estágio e TCC, conforme a escolha no fim da tela Professores. EAD nunca conta. Turmas que assistem juntas contam uma vez."],
  ["Por que turmas do mesmo curso têm disciplinas diferentes?", "Cada turma segue a matriz com que entrou. Em Distribuição, use Trocar matriz se alguma for exceção."],
];

export function Duvidas({ lista = DUVIDAS, abertas = false }: { lista?: typeof DUVIDAS; abertas?: boolean }) {
  return (
    <section id="duvidas" aria-labelledby="duvidas-t" className="scroll-mt-4"><div className="folha grid gap-x-14 gap-y-3 lg:grid-cols-[260px_minmax(0,1fr)]">
      <div><h2 id="duvidas-t" className="text-2xl font-bold">Dúvidas comuns</h2><p className="mt-1 text-suave">Se a sua não estiver aqui, fale com o administrador do sistema.</p></div>
      <div className="divide-y divide-linha border-y border-linha">{lista.map(([p, r]) => (
        <details key={p} open={abertas} className="group"><summary className="flex min-h-13 list-none items-center justify-between gap-4 py-3 font-semibold hover:underline [&::-webkit-details-marker]:hidden">{p}<Seta /></summary><p className="max-w-[68ch] pb-4 text-suave">{r}</p></details>))}</div>
    </div></section>
  );
}
/** Gira quando o <details className="group"> em volta abre. */
export const Seta = () => <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-suave transition-transform group-open:rotate-180 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>;

export function Rodape({ abrirArquivos }: { abrirArquivos: () => void }) {
  const { dados } = useLoja();
  return (
    <footer className="mt-6 border-t border-linha bg-fundo print:hidden"><div className="pagina"><div className="flex flex-wrap items-start justify-between gap-x-14 gap-y-5">
      <div><p className="font-bold">CoordenaHub</p><p className="mt-1 max-w-[46ch] text-suave">Distribuição de aulas dos cursos de computação da Fametro, semestre {dados.semestre}. {SERVIDOR ? `Dados ${NUVEM ? "na nuvem" : "no servidor"}, com acesso por login.` : "Seus dados ficam só neste navegador."}</p></div>
      <nav aria-label="Rodapé" className="flex flex-wrap gap-x-7"><a className="elo flex min-h-11 items-center" href="#como-usar">Como usar o sistema</a><a className="elo flex min-h-11 items-center" href="#duvidas">Dúvidas</a><button type="button" className="elo min-h-11" onClick={abrirArquivos}>Backup e planilhas</button>
        <a className="elo flex min-h-11 items-center" href={`${REPOSITORIO}/blob/main/CHANGELOG.md`} target="_blank" rel="noreferrer">Novidades da versão {__VERSAO__}</a></nav>
      </div><p className="mt-6 border-t border-linha pt-5 text-suave">dev responsável: <strong className="font-semibold text-tinta">Alexsand Farias</strong></p></div></footer>
  );
}
