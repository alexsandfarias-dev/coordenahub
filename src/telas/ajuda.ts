/** Tarefas do dia a dia: o que fazer e onde clicar. */
import { avisar } from "../loja";
import { filtrar, pedirAjuda } from "./filtro";

export interface Tarefa { nome: string; grupo: string; passos: string[]; /** Outras palavras com que alguém procuraria. */ tambem?: string;
  tela: string; /** Nomes de data-guia, do preferido ao alternativo. */ onde: string[]; /** O que dizer junto do destaque. */ dica: string; /** Se o botão ainda não existe na tela. */ falta?: string; /** Opção dentro do menu Mais opções. */ item?: string;
  quem?: "edita" | "administra"; antes?: () => void }

const turmas = () => filtrar({ ver: "turmas" });
export const TAREFAS: Tarefa[] = [
  { grupo: "Aulas", nome: "Distribuir todas as aulas de uma vez", tambem: "gerar cenário automático preencher completar equilibrar carga cheia 30 horas", quem: "edita", tela: "distribuicao", antes: turmas, onde: ["gerar"], dica: "Compara três cenários. Nada muda até você escolher um.",
    passos: ["Em Distribuição, clique em Gerar distribuição.", "Compare carga cheia, carga equilibrada e completar e corrigir. As barras mostram a carga de cada professor.", "Clique em Usar, ou em Testar em simulação para mexer antes de valer.", "No Painel, confirme os professores indicados para disciplina nova."] },
  { grupo: "Aulas", nome: "Escolher ou trocar o professor de uma aula", tambem: "atribuir mudar docente", quem: "edita", tela: "distribuicao", antes: turmas, onde: ["aula"], dica: "Clique em uma aula para ver quem pode assumi-la.", falta: "Este curso e turno ainda não têm turmas. Escolha outro na faixa do alto.",
    passos: ["Em Distribuição, escolha o curso e o turno.", "Clique na aula. O sistema mostra uma sugestão e quem já leciona a disciplina.", "Toque em um dia livre do professor. Ele e o dia ficam definidos de uma vez."] },
  { grupo: "Aulas", nome: "Mudar o dia de uma aula", tambem: "arrastar mover horário", quem: "edita", tela: "distribuicao", antes: turmas, onde: ["aula"], dica: "No computador, arraste a aula para outro dia. No celular, toque nela e troque o dia.", falta: "Este curso e turno ainda não têm turmas. Escolha outro na faixa do alto.",
    passos: ["No computador, arraste a aula para outro dia da mesma turma.", "No celular, toque na aula e escolha o dia no alto da ficha.", "Se houver choque, a aula fica em vermelho e diz o motivo."] },
  { grupo: "Aulas", nome: "Encontrar o que ainda falta resolver", tambem: "pendente pendência sem professor conflito", tela: "distribuicao", antes: turmas, onde: ["pendentes"], dica: "Mostra só as turmas com aula sem professor, sem dia ou em conflito.", falta: "Nada pendente neste curso e turno. Confira os outros na faixa do alto.",
    passos: ["O Painel mostra quantas aulas estão sem professor e quantos conflitos existem.", "Em Distribuição, use Só pendentes para esconder as turmas prontas."] },
  { grupo: "Aulas", nome: "Juntar duas turmas na mesma aula", tambem: "unir turma conjunta", quem: "edita", tela: "distribuicao", antes: turmas, onde: ["aula"], dica: "Clique na aula de uma das turmas e procure Assistir junto de outra turma.", falta: "Este curso e turno ainda não têm turmas. Escolha outro na faixa do alto.",
    passos: ["Clique na aula de uma das turmas.", "No fim da ficha, abra Assistir junto de outra turma e clique em Juntar.", "As duas passam a ter o mesmo professor e dia, e as horas contam uma vez."] },
  { grupo: "Aulas", nome: "Criar ou excluir uma turma", tambem: "abrir nova turma apagar matriz", quem: "edita", tela: "distribuicao", antes: turmas, onde: ["mais-opcoes"], item: "Nova turma", dica: "A turma já vem com as disciplinas do período.",
    passos: ["Em Distribuição, abra Mais opções, clique em Nova turma e escolha o período e o turno.", "Para excluir ou trocar a matriz, use Opções, abaixo do código da turma."] },
  { grupo: "Aulas", nome: "Resolver os conflitos de uma vez", tambem: "choque automático corrigir sábado conflitar", quem: "edita", tela: "painel", onde: ["resolver"], dica: "Mostra a solução de cada conflito antes de mudar qualquer aula.", falta: "Não há conflitos neste momento.",
    passos: ["No Painel, em conflitos para resolver, clique em Resolver automaticamente.", "Confira as mudanças. O sistema troca primeiro o dia e depois o professor.", "Clique em Resolver. Se não gostar, use Desfazer."] },
  { grupo: "Aulas", nome: "Fazer uma simulação ou um teste", tambem: "simular testar ensaiar experimentar cenário", quem: "edita", tela: "distribuicao", onde: ["mais-opcoes"], item: "Simular", dica: "Abre uma cópia só sua. Nada do que você fizer muda os dados reais.", falta: "Você já está em uma simulação. Use Encerrar, na faixa amarela.",
    passos: ["No Painel, clique em Simular. Em Distribuição, ele está em Mais opções. Uma faixa amarela indica que é uma simulação.", "Mude o que quiser: gere, remova, troque professores e dias. Só você vê.", "Clique em Encerrar para comparar com os dados reais e aplicar, guardar ou descartar."] },
  { grupo: "Aulas", nome: "Remover toda a distribuição", tambem: "apagar limpar zerar recomeçar excluir tudo", quem: "edita", tela: "distribuicao", antes: turmas, onde: ["mais-opcoes"], item: "Remover distribuição", dica: "Tira o professor e o dia das aulas. Você escolhe de onde e confirma antes.", falta: "Não há distribuição para remover neste momento.",
    passos: ["Em Distribuição, abra Mais opções e clique em Remover distribuição.", "Escolha se vale para todos os cursos ou só para o curso aberto.", "O sistema guarda a atual em Versões. Para voltar atrás, clique em Usar."] },
  { grupo: "Aulas", nome: "Testar outra distribuição sem perder a atual", tambem: "versão comparar cenário", quem: "edita", tela: "distribuicao", onde: ["mais-opcoes"], item: "Versões", dica: "Elas ficam no fim da página.", falta: "As versões aparecem depois que houver aulas atribuídas.",
    passos: ["Em Distribuição, abra Mais opções, clique em Versões e depois em Guardar versão atual.", "Mude o que quiser. A tabela compara as duas.", "Clique em Usar para voltar à que preferir."] },
  { grupo: "Professores", nome: "Ver a semana de cada professor", tambem: "manhã noite carga horas ocupado livre distribuído", tela: "distribuicao", antes: () => filtrar({ ver: "professores" }), onde: ["ver-por"], dica: "Em Professores, a semana inteira aparece junta, com o total de horas.",
    passos: ["Em Distribuição, escolha Professores.", "Busque pelo nome ou ordene por horas.", "Clique em uma aula para mudá-la ou no nome para abrir a ficha."] },
  { grupo: "Aulas", nome: "Encaixar um professor que não tem dia livre", tambem: "abrir espaço trocar remanejar", quem: "edita", tela: "distribuicao", antes: turmas, onde: ["aula"], dica: "Na ficha da aula, procure o professor e use Abrir espaço na semana.", falta: "Este curso e turno ainda não têm turmas. Escolha outro na faixa do alto.",
    passos: ["Clique na aula e encontre o professor na lista.", "Se nenhum dia servir, clique em Abrir espaço na semana.", "Confira quais aulas mudam de dia e confirme."] },
  { grupo: "Professores", nome: "Pedir os dias em que cada professor pode", tambem: "formulário disponibilidade link whatsapp", quem: "edita", tela: "professores", onde: ["formulario"], dica: "Cria um link individual para cada professor.", falta: "Cadastre os professores primeiro.",
    passos: ["Em Professores, clique em Enviar formulário e crie os links.", "Use Abrir no WhatsApp ou Copiar mensagem em cada nome.", "Quando ele responde, os dias e as disciplinas entram sozinhos no cadastro.", "Se preferir, marque você mesmo: toque nos dias ao lado do nome, na lista. Todos marca a semana inteira."] },
  { grupo: "Professores", nome: "Enviar o horário de cada professor", tambem: "whatsapp imagem quadro mandar", tela: "professores", onde: ["horarios"], dica: "Monta a imagem e a mensagem de cada professor.", falta: "Aparece depois que houver aulas atribuídas.",
    passos: ["Em Professores, clique em Enviar horários e escolha o professor.", "No computador, copie a imagem, abra o WhatsApp e use Ctrl+V. No celular, use Compartilhar imagem.", "Se o horário mudar depois, a lista avisa quem precisa receber de novo."] },
  { grupo: "Professores", nome: "Cadastrar um professor ou mudar os dados dele", tambem: "novo incluir limite horas disciplina editar", quem: "edita", tela: "professores", onde: ["novo-professor"], dica: "Para mudar quem já existe, clique no nome, na lista abaixo.",
    passos: ["Em Professores, clique em Novo professor ou no nome de quem já existe.", "Marque os dias em que pode e as disciplinas que leciona.", "Clique em Salvar. O limite só é preciso para quem deve ter menos de 30 horas."] },
  { grupo: "Imprimir", nome: "Imprimir o mapa de turmas", tambem: "pdf excel folha mural horário curso", tela: "relatorios", onde: ["mapa"], dica: "Uma folha por curso e turno, pronta para imprimir.",
    passos: ["Em Relatórios, clique em Mapa de turmas.", "Escolha um curso ou deixe todos.", "Use Imprimir ou PDF, ou Baixar Excel."] },
  { grupo: "Imprimir", nome: "Imprimir os horários dos professores", tambem: "pdf excel quadro semana", tela: "relatorios", onde: ["horarios-professores"], dica: "Todos de uma vez ou um só.",
    passos: ["Em Relatórios, clique em Horários dos professores.", "Escolha um professor ou deixe todos.", "Marque Imprimir um professor por página, se for entregar a cada um."] },
  { grupo: "Sistema", nome: "Desfazer uma alteração", tambem: "voltar errei erro ctrl z histórico", quem: "edita", tela: "painel", onde: ["atividade"], dica: "Aqui aparecem as últimas alterações de todos.", falta: "Use Ctrl+Z logo depois da alteração.",
    passos: ["Clique em Desfazer no aviso que aparece após cada alteração, ou use Ctrl+Z.", "Você só desfaz o que foi seu, e enquanto ninguém tiver mudado depois.", "Em Atividade recente, no Painel, está o histórico de todos."] },
  { grupo: "Sistema", nome: "Encontrar um professor, turma ou disciplina", tambem: "buscar pesquisar procurar", tela: "painel", onde: ["buscar"], dica: "Digite parte do nome. O atalho é Ctrl+K.",
    passos: ["Clique em Buscar ou use Ctrl+K, em qualquer tela.", "Digite parte do nome e escolha o resultado."] },
  { grupo: "Sistema", nome: "Cadastrar as salas", tambem: "laboratório local sala", quem: "edita", tela: "distribuicao", onde: ["ver-por"], dica: "Escolha Salas para cadastrar e ver o uso de cada uma.",
    passos: ["Em Distribuição, escolha Salas e clique em Cadastrar salas. Escreva uma por linha.", "Em Salas das turmas, diga qual é a de cada turma.", "O sistema avisa se duas turmas caírem na mesma sala."] },
  { grupo: "Sistema", nome: "Importar planilhas ou baixar um backup", tambem: "excel csv cópia segurança arquivo", tela: "painel", onde: ["arquivos", "menu"], dica: "Traga professores e disciplinas do Excel ou baixe uma cópia de tudo.",
    passos: ["Clique em Arquivos, no menu.", "Baixe a planilha, preencha e importe de volta.", "Em Backup, use Baixar backup uma vez por semana e guarde o arquivo no computador.", "O navegador também guarda uma cópia por dia. Se algo der errado, use Restaurar: a troca vale para todos os coordenadores."] },
  { grupo: "Sistema", nome: "Dar acesso a outro usuário", tambem: "pessoa coordenador login permissão", quem: "administra", tela: "painel", onde: ["pessoas", "menu"], dica: "Inclua quem pode entrar com a conta da Fametro.",
    passos: ["Clique em Usuários, no menu.", "Escreva o nome e o e-mail da Fametro e escolha o tipo de acesso.", "O usuário entra com a conta Google da instituição. Não há senha para combinar."] },
];

/** Abre a tela da tarefa e ilumina o lugar certo. */
export function mostrarNaTela(t: Tarefa) {
  t.antes?.();
  location.hash = t.tela;
  const visivel = (n: string) => [...document.querySelectorAll<HTMLElement>(`[data-guia="${n}"]`)].some((e) => e.getClientRects().length > 0);
  let vezes = 0;
  const olhar = () => {
    const achou = t.onde.find(visivel);
    if (achou) return pedirAjuda({ onde: achou, titulo: t.nome, texto: achou === "mais-opcoes" && t.item ? `Abra Mais opções e escolha ${t.item}. ${t.dica}` : achou === "menu" ? `Toque em Menu e escolha a opção. ${t.dica}` : t.dica });
    if (vezes++ < 15) setTimeout(olhar, 100); else avisar(t.falta ?? "Não encontrei este botão na tela agora.");
  };
  setTimeout(olhar, 150);
}
