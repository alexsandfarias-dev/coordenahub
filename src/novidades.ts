/** O que mudou para quem usa, em poucas linhas. O registro completo está no CHANGELOG.md. Quem só consulta não vê as que são de edição. */
export interface Novidade { titulo: string; texto: string; /** Tela onde ela está. */ tela?: string; edita?: boolean }
export const NOVIDADES: { versao: string; itens: Novidade[] }[] = [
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
