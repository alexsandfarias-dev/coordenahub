/** O que mudou para quem usa, em poucas linhas. O registro completo está no CHANGELOG.md. Quem só consulta não vê as que são de edição. */
export interface Novidade { titulo: string; texto: string; /** Tela onde ela está. */ tela?: string; edita?: boolean }
export const NOVIDADES: { versao: string; itens: Novidade[] }[] = [
  { versao: "0.37.0", itens: [
    { titulo: "Visual mais leve", texto: "Letras menos pesadas, bordas suaves e o mesmo desenho de botões e abas em todas as telas." },
    { titulo: "Painel reorganizado", texto: "Título e ações no alto, e o andamento dos cursos em até três colunas.", tela: "painel" },
    { titulo: "Foco mais claro", texto: "Quem usa o teclado vê um contorno na cor principal no item selecionado." },
  ] },
  { versao: "0.36.0", itens: [
    { titulo: "Novo visual", texto: "Cores mais calmas, modo escuro mais suave e o amarelo só para avisos." },
    { titulo: "Cursos por abas", texto: "Escolha a sigla e veja o resumo do curso e um cartão por período.", tela: "cursos" },
    { titulo: "Indicadores do Painel", texto: "Cada um diz se está Pendente ou Tudo certo e leva ao que falta.", tela: "painel" },
  ] },
  { versao: "0.35.0", itens: [
    { titulo: "Tutorial atualizado", texto: "Inclui os cenários, a confirmação de professores, a semana de cada um e a simulação. Clique em Ver tutorial.", tela: "como-usar" },
    { titulo: "Semana do professor", texto: "Manhã e noite aparecem juntas, com busca e total de horas. Em Distribuição, escolha Professores.", tela: "distribuicao" },
    { titulo: "Distribuição mais simples", texto: "Nova turma, Simular, Versões, Salas e Remover agora ficam em Mais opções.", tela: "distribuicao", edita: true },
  ] },
  { versao: "0.34.0", itens: [
    { titulo: "Privacidade e termos", texto: "A Política de Privacidade e os Termos de Uso abrem no rodapé, na entrada e no formulário do professor." },
    { titulo: "Sair e apagar deste computador", texto: "Para computador compartilhado: tira as cópias que ficam no navegador. Está em seu nome, no menu." },
  ] },
  { versao: "0.33.0", itens: [
    { titulo: "Três cenários de distribuição", texto: "Carga cheia, equilibrada ou completar e corrigir. Todas as aulas recebem professor e dia, e você compara antes de escolher.", tela: "distribuicao", edita: true },
    { titulo: "Abrir espaço na semana", texto: "Na ficha da aula, o sistema acha as trocas de dia para um professor sem horário livre assumi-la.", tela: "distribuicao", edita: true },
    { titulo: "Indicadores", texto: "Ocupação dos professores, dias mais cheios e disciplinas que dependem de uma só pessoa.", tela: "relatorios" },
  ] },
  { versao: "0.32.0", itens: [
    { titulo: "Conflitos resolvidos de uma vez", texto: "O botão Resolver automaticamente, no Painel, mostra a solução de cada conflito e aplica todas com um clique.", tela: "painel", edita: true },
  ] },
  { versao: "0.31.0", itens: [
    { titulo: "Todos os dias com um toque", texto: "O botão Todos marca a semana inteira de um professor. Também dá para preencher de uma vez quem está sem dias.", tela: "professores", edita: true },
  ] },
  { versao: "0.30.0", itens: [
    { titulo: "Simulação", texto: "Teste à vontade em uma cópia só sua. No fim, compare com os dados reais e escolha aplicar, guardar ou descartar.", tela: "distribuicao", edita: true },
  ] },
  { versao: "0.29.0", itens: [
    { titulo: "Remover distribuição", texto: "Tira o professor e o dia das aulas para recomeçar. A distribuição anterior fica guardada em Versões.", tela: "distribuicao", edita: true },
  ] },
  { versao: "0.28.0", itens: [
    { titulo: "Dias dos professores na própria lista", texto: "Toque nos dias ao lado do nome. O sistema salva sozinho e mostra onde já há aula.", tela: "professores", edita: true },
    { titulo: "Escolha o professor sem abrir a aula", texto: "Nos relatórios, cada aula sem professor traz uma lista de quem pode assumi-la.", tela: "relatorios", edita: true },
  ] },
  { versao: "0.27.0", itens: [
    { titulo: "Novidades dentro do sistema", texto: "Esta janela conta o que mudou, sem sair do CoordenaHub." },
  ] },
  { versao: "0.26.0", itens: [
    { titulo: "Tutorial novo", texto: "Percorre as telas na ordem do trabalho, com uma demonstração em cada passo.", tela: "como-usar" },
  ] },
  { versao: "0.25.0", itens: [
    { titulo: "Cópias automáticas neste computador", texto: "O navegador guarda uma cópia por dia. Para restaurar, abra Arquivos, no menu.", edita: true },
  ] },
  { versao: "0.24.0", itens: [
    { titulo: "Busca em Como usar", texto: "Escreva o que quer fazer e o sistema mostra, na tela, onde clicar.", tela: "como-usar" },
  ] },
  { versao: "0.23.0", itens: [
    { titulo: "Relatórios por objetivo", texto: "Escolha entre divulgar, conferir ou ter uma visão geral.", tela: "relatorios" },
  ] },
  { versao: "0.21.0", itens: [
    { titulo: "Mapa de turmas automático", texto: "Uma folha por curso e turno, para imprimir ou abrir no Excel.", tela: "relatorios" },
    { titulo: "Horário de cada professor pelo WhatsApp", texto: "Imagem e mensagem prontas. O sistema avisa se o horário mudar depois do envio.", tela: "professores", edita: true },
  ] },
  { versao: "0.17.0", itens: [
    { titulo: "Formulário de disponibilidade", texto: "O professor responde por um link, e a resposta entra no cadastro.", tela: "professores", edita: true },
  ] },
];
