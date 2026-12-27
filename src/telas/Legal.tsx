/** Política de Privacidade e Termos de Uso. Abrem sem login, em #privacidade e #termos. O texto só pode prometer o que o sistema faz: ao mudar um, confira o outro. */
import type { ReactNode } from "react";
import { MESES_FORMULARIO } from "../formulario";
import { Marca } from "../ui/pecas";
import { Autoria } from "./Rodape";

export const RESPONSAVEL = "Prof. Alexsander Farias";
/** E-mail para pedidos sobre dados pessoais. Vazio: a página indica procurar o responsável na coordenação. */
export const CONTATO: string = "alexsandfarias@gmail.com";
const ATUALIZADA = "27 de dezembro de 2026";
export type PaginaLegal = "privacidade" | "termos";
export const legalDaUrl = (h: string): PaginaLegal | null => (h === "#privacidade" ? "privacidade" : h === "#termos" ? "termos" : null);
export const LinkLegal = ({ qual, children }: { qual: PaginaLegal; children: ReactNode }) => <a className="elo" href={`#${qual}`} target="_blank" rel="noopener">{children}</a>;

const Contato = () => (CONTATO ? <a className="elo font-medium text-tinta" href={`mailto:${CONTATO}`}>{CONTATO}</a> : <>procure o {RESPONSAVEL}, na coordenação dos cursos de computação da Fametro</>);
const L = ({ children }: { children: ReactNode[] }) => <ul className="grid list-disc gap-2 pl-5">{children.map((c, i) => <li key={i}>{c}</li>)}</ul>;
type Parte = [titulo: string, texto: ReactNode];

const PRIVACIDADE: { resumo: string; partes: Parte[] } = {
  resumo: "O CoordenaHub usa dados de professores e coordenadores só para planejar as aulas dos cursos de computação da Fametro. Não vende dados, não mostra anúncios e não acompanha a navegação de ninguém.",
  partes: [
    ["Quem é o responsável", <p>O controlador dos dados, que decide como eles são usados e responde por eles, é o {RESPONSAVEL}. Para tirar dúvidas ou fazer um pedido, {CONTATO ? "escreva para " : ""}<Contato />.</p>],
    ["Quais dados são usados", <L>{[
      <><strong>De professores:</strong> nome, disciplinas que leciona, dias e turnos em que pode dar aula, limite de horas, regras de horário, aulas atribuídas e, se quiser informar no formulário, as horas desejadas e uma observação.</>,
      <><strong>De coordenadores e outros usuários:</strong> nome, e-mail institucional, tipo de acesso e o registro das alterações que fizeram, com data e hora.</>,
      "O sistema não pede documentos, endereço, telefone, dados de saúde nem dados de alunos. Não escreva informações assim na observação do formulário."]}</L>],
    ["Para que servem", <L>{["Distribuir as aulas do semestre conforme a disponibilidade e as disciplinas de cada professor.", "Informar a cada professor o horário dele.", "Controlar quem acessa o sistema e saber quem mudou o quê."]}</L>],
    ["O que permite esse uso", <p>O legítimo interesse em organizar as aulas, previsto no artigo 7º, inciso IX, da Lei Geral de Proteção de Dados (Lei 13.709/2018), com uso limitado ao necessário. Você pode se opor, pelo contato desta página.</p>],
    ["Quem vê os dados", <L>{["Os usuários autorizados pela administração do sistema veem o planejamento completo. Só quem edita vê as respostas do formulário.", "Quem abre o link de um formulário vê apenas os dados daquele professor. Por isso, não encaminhe o seu link.", "Mapas de turmas e horários podem ser divulgados pela coordenação a professores e alunos."]}</L>],
    ["Onde ficam guardados", <><p>No Google Firebase, com o banco de dados em São Paulo. O login usa a conta Google, e o site é entregue pelo GitHub Pages. Essas empresas podem tratar dados técnicos, como o endereço IP, em outros países, conforme as políticas delas.</p>
      <p className="mt-3">O navegador de quem coordena guarda cópias de segurança e preferências. O navegador do professor guarda a resposta dele, para que possa corrigi-la. O sistema não usa cookies de publicidade nem de estatística.</p></>],
    ["Por quanto tempo", <L>{[`Links e respostas do formulário: até ${MESES_FORMULARIO} meses depois do prazo de resposta. Depois disso, são apagados quando a coordenação abre o sistema.`, "Cadastro, aulas e histórico de alterações: enquanto o sistema for usado no planejamento, ou até um pedido de exclusão aceito.", "Cópias no navegador de quem coordena: até quinze, as mais recentes. Backups baixados ficam sob a guarda de quem os baixou."]}</L>],
    ["Seus direitos", <><p>Você pode pedir confirmação de que seus dados são usados, acesso, correção, cópia, exclusão do que não for mais necessário e informação sobre com quem foram compartilhados, além de se opor ao uso. O pedido é gratuito, e a cópia completa é entregue em até 15 dias.</p>
      <p className="mt-3">Se não ficar satisfeito com a resposta, você pode procurar a Autoridade Nacional de Proteção de Dados (ANPD).</p></>],
    ["Decisões automáticas", <p>O sistema sugere distribuições de aulas por cálculo. Nenhuma vale sozinha: quem decide é a coordenação. Você pode pedir a revisão do seu horário a ela.</p>],
    ["Segurança", <p>O acesso exige conta institucional e autorização prévia, a comunicação é criptografada e o banco de dados confere a permissão em cada leitura e gravação. Nenhum sistema é totalmente imune. Se um incidente puder causar risco relevante a você, o responsável avisará você e a ANPD.</p>],
    ["Mudanças neste texto", <p>A data no alto mostra a última atualização. Mudanças importantes serão avisadas no sistema ou pela coordenação.</p>],
  ],
};
const TERMOS: typeof PRIVACIDADE = {
  resumo: "Estes termos valem para quem usa o CoordenaHub com login e para quem responde ao formulário de disponibilidade.",
  partes: [
    ["O que é o CoordenaHub", <p>Uma ferramenta de apoio para planejar a distribuição das aulas dos cursos de computação da Fametro, mantida pelo {RESPONSAVEL}. O sistema sugere, e a coordenação decide.</p>],
    ["Quem pode usar", <L>{["O acesso com login é pessoal e depende de autorização da administração do sistema.", "O link do formulário é individual. Só o professor a quem foi enviado deve respondê-lo."]}</L>],
    ["O que se espera de você", <L>{["Usar os dados só para planejar as aulas e não os repassar sem necessidade.", "Não compartilhar a sua conta nem o seu link.", "Sair do sistema ao usar um computador que não é só seu, apagando os dados dele.", "Guardar em lugar seguro as planilhas e os backups que baixar.", "Informar dados verdadeiros e avisar logo se notar um acesso estranho ou um vazamento."]}</L>],
    ["O que não é permitido", <L>{["Tentar acessar dados sem autorização, burlar a segurança ou prejudicar o funcionamento.", "Usar os dados para fins comerciais, políticos ou para expor alguém.", "Copiar dados em massa para fora da finalidade do sistema."]}</L>],
    ["Limites do sistema", <p>As sugestões dependem do que foi cadastrado e podem ter erros. Confira a distribuição antes de divulgá-la. O sistema pode ficar fora do ar por manutenção ou por falha de serviços de terceiros, por isso baixe backups. Nada aqui afasta responsabilidades previstas em lei.</p>],
    ["Fim do acesso", <p>A administração pode retirar o acesso de quem descumprir estes termos ou deixar a função. Você pode pedir a saída a qualquer momento.</p>],
    ["Lei e contato", <p>Vale a lei brasileira. Para dúvidas, {CONTATO ? "escreva para " : ""}<Contato />.</p>],
  ],
};

export function Legal({ qual }: { qual: PaginaLegal }) {
  const { resumo, partes } = qual === "privacidade" ? PRIVACIDADE : TERMOS, titulo = qual === "privacidade" ? "Política de Privacidade" : "Termos de Uso", outra: PaginaLegal = qual === "privacidade" ? "termos" : "privacidade";
  document.title = `${titulo} | CoordenaHub`;
  return (
    <div className="min-h-dvh"><header className="bg-principal text-na-principal"><div className="mx-auto max-w-[760px] px-4 pt-5 pb-8 md:pt-8"><a href="#painel" className="inline-flex items-center gap-2.5 text-lg font-medium tracking-tight"><Marca />CoordenaHub</a><h1 className="mt-6 text-3xl leading-tight font-semibold md:text-4xl">{titulo}</h1><p className="mt-2">Atualização: {ATUALIZADA}</p></div></header>
      <main className="mx-auto max-w-[760px] px-4 py-6"><p className="text-xl leading-relaxed">{resumo}</p>
        {partes.map(([t, c]) => <section key={t} className="mt-8 leading-relaxed"><h2 className="mb-2 text-xl font-semibold">{t}</h2>{c}</section>)}
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-x-6 border-t border-linha pt-4 text-suave print:hidden"><p><Autoria /></p><a className="elo flex min-h-11 items-center" href={`#${outra}`}>{outra === "termos" ? "Termos de Uso" : "Política de Privacidade"}</a></footer></main></div>
  );
}
