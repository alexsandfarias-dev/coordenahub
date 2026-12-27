/** O que mudou para quem usa, em poucas linhas. O registro completo está no CHANGELOG.md. Quem só consulta não vê as que são de edição. */
export interface Novidade { titulo: string; texto: string; /** Tela onde ela está. */ tela?: string; edita?: boolean }
export const NOVIDADES: { versao: string; itens: Novidade[] }[] = [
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
