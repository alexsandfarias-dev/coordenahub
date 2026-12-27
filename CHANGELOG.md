# Versões

## 0.37.1 (27/12/2026)

- Textos das demonstrações do tutorial em peso 500: o 600 fica só no título da tela.

## 0.37.0 (27/12/2026)

- Pesos um degrau mais leves: só o título da tela usa 600.
- Bordas e divisórias suaves nos dois temas, sem sombra pesada e sem borda dentro de borda.
- Moldes iguais em todas as telas: cabeçalho, cartão, botão, lista, tabela e abas. No celular, botões e campos passam de 44 para 36 px de altura.
- Painel: título e ações fora do cartão, barras dos cursos em três colunas e destaque da etapa atual do tamanho do conteúdo.
- Modo escuro: o botão principal mantém contraste AA ao passar o mouse.
- Novidades da 0.36 e da 0.37 dentro do sistema.
- Publicação: GitHub Actions em versões com Node 24.

## 0.36.0 (27/12/2026)

- Visual mais leve: pesos e tamanhos menores, novas cores e modo escuro mais suave. O amarelo ficou só para aviso.
- Painel: o topo azul virou um cartão claro.
- Menu lateral: o item atual não é mais um bloco preenchido.
- Relatórios: cartões em grade, do mesmo tamanho.
- Cursos: abas com a sigla, resumo do curso e um cartão por período. Os quadrados coloridos saíram.
- Distribuição: barra clara no lugar da faixa azul, dias mais baixos e aulas sem dia em pílulas.
- Professores: lista mais compacta, com os dias em uma grade pequena.
- Painel: no lugar dos quadrados, uma barra de progresso por curso. O semestre e os totais aparecem abaixo do título.
- Painel: as etapas não se movem mais sozinhas. O aviso das disciplinas sem professor no cadastro fica na etapa 4.
- Painel: os quatro indicadores têm o mesmo formato, com Pendente ou Tudo certo e um link. Aviso quando não há sala cadastrada.
- Menu lateral: no rodapé, só a situação da gravação.
- Relatórios: nenhum cartão sozinho numa linha.
- Modo escuro: tons mais neutros, em camadas.
- Correção: o tutorial voltou a destacar o lugar indicado e o quadro Aulas por dia voltou a ter cor.

## 0.35.0 (27/12/2026)

- Tutorial, Como usar e dúvidas atualizados com os recursos novos.
- Painel: com professores que ainda não informaram os dias, mostra Distribuição provisória em vez de Planejamento concluído.
- Distribuição: só Gerar distribuição fica à vista; as outras ações foram para Mais opções. O sábado some quando não há aula nele, e as aulas EAD ocupam uma linha.
- Semana dos professores: manhã e noite juntas, busca, ordem por horas, total de cada um e os dias em que não pode.

## 0.34.0 (27/12/2026)

- Política de Privacidade e Termos de Uso, em páginas que abrem sem login, com links no rodapé, na entrada e no formulário do professor.
- Os nomes dos professores saíram do código, que é público. Eles ficam só no banco e entram por planilha, em Arquivos. Quem já tem professores cadastrados não perde nada.
- Formulário: aviso sobre o uso dos dados antes de enviar.
- Links e respostas do formulário são apagados seis meses depois do prazo.
- Professores: Baixar os dados deste professor atende a pedidos de acesso. Excluir um professor também apaga o link e a resposta dele.
- Conta: Sair e apagar deste computador tira as cópias automáticas do navegador.
- Segurança: o navegador só carrega código do próprio sistema e do login do Google (CSP), e o sistema não abre dentro da página de outro site.

## 0.33.0 (27/12/2026)

- Gerar distribuição passou a comparar três cenários: Carga cheia, Carga equilibrada e Completar e corrigir. Os três dão professor e dia a todas as aulas que cabem nas regras, sem criar conflito. Dá para manter o que já está definido, usar direto ou testar em simulação. A distribuição anterior fica em Versões.
- Quando ninguém tem a disciplina no cadastro, o sistema indica alguém de disciplina parecida ou da mesma área. O Painel lista essas indicações para confirmar ou trocar.
- Extensão, estágio e TCC também recebem dia. EAD continua sem ocupar dia.
- Ficha da aula: Abrir espaço na semana procura trocas de dia para um professor sem horário livre assumir a aula.
- Relatórios: Indicadores, com ocupação dos professores, aulas por dia, andamento por turno e disciplinas em risco. Substitui o Resumo por curso, que continua na mesma tela.
- O Painel abre mais rápido: não calcula mais uma distribuição inteira a cada mudança.

## 0.32.1 (27/12/2026)

- Correção: aula EAD com dia marcado contava como conflito. EAD não ocupa sala nem horário, e agora não choca com nada.
- Resolver automaticamente também tenta trocas em cadeia: quando o dia livre do professor não é o da turma, outras aulas trocam de dia para abrir espaço.
- Na etapa 3 do Painel, o botão abre direto a solução dos conflitos.

## 0.32.0 (27/12/2026)

- Painel: Resolver automaticamente mostra a solução de cada conflito e aplica todas de uma vez. Troca primeiro o dia e só depois o professor, sempre por quem já leciona a disciplina. O que não tem solução fica listado.
- A distribuição e as sugestões não usam mais o sábado para professor que não o marcou.
- Correção: os avisos diziam "na sábado".

## 0.31.0 (27/12/2026)

- Professores: o botão Todos marca de segunda a sexta, de manhã e à noite, com um toque; se já estiver tudo marcado, vira Limpar. Um atalho preenche de uma vez quem está sem dias, sem mexer em quem já informou.
- O mesmo atalho na ficha e no formulário que o professor responde pelo celular.
- Manhã e Noite passaram a ter aparência de botão.

## 0.30.0 (27/12/2026)

- Simulação: botão Simular, no Painel e em Distribuição. Tudo o que a pessoa muda fica só no navegador dela, e uma faixa amarela indica isso em todas as telas. Ao encerrar, o sistema compara com os dados reais e permite aplicar, guardar em Versões ou descartar.
- Durante a simulação, os envios a professores e a restauração de backup ficam desligados, e as planilhas e impressões saem identificadas.

## 0.29.0 (27/12/2026)

- Distribuição: botão Remover distribuição, que tira professor e dia das aulas de todos os cursos ou só do curso e turno abertos. Pede confirmação e antes guarda a distribuição atual em Versões.

## 0.28.0 (27/12/2026)

- Professores: os dias em que cada um pode são marcados na própria lista e salvos sozinhos, com Desfazer. Um ponto mostra onde já há aula, e um aviso aponta as aulas fora dos dias marcados. Substitui o modo Editar todos.
- Relatórios: cada aula sem professor traz uma lista de quem cabe na carga e tem o dia livre. O dia entra junto.
- Os números "sem professor" e "em conflito" dos relatórios filtram a lista, e cada conflito tem o botão Resolver.

## 0.27.0 (26/12/2026)

- Novidades abre dentro do sistema, em uma janela simples, com atalho para cada tela.
- Rodapé em uma linha, com a autoria: © 2026 CoordenaHub · Prof. Alexsander Farias.

## 0.26.0 (26/12/2026)

- Tutorial novo: percorre as telas na ordem do trabalho e ilumina o lugar certo em cada uma, com uma demonstração animada por passo. Não altera nenhum dado.
- Quem tem acesso de consulta vê um tutorial menor, só com o que pode usar.
- O cartão do tutorial não cobre mais o que está iluminado.
- Em Como usar, o botão passou a se chamar Ver tutorial.

## 0.25.1 (26/12/2026)

- O item Pessoas passou a se chamar Usuários. Continua visível só para o administrador.

## 0.25.0 (26/12/2026)

- Backup local automático: o navegador guarda uma cópia por dia, antes da primeira alteração, e outra antes de cada importação ou substituição. Ficam as 10 mais recentes.
- Backup passou para o alto de Arquivos, com a data do último arquivo baixado. Restaurar agora mostra a diferença e pede confirmação.
- O Painel lembra de baixar o arquivo quando passam sete dias.

## 0.24.0 (26/12/2026)

- Como usar refeito: uma busca para o que você quer fazer, tarefas do dia a dia e o passo a passo do semestre em uma lista que abre uma etapa por vez.
- Mostrar na tela: abre o lugar certo e ilumina o botão. Clicar nele já faz a ação.
- O guia completo pode ser impresso, para treinar outra pessoa.

## 0.23.0 (26/12/2026)

- Relatórios abre com a pergunta "O que você quer ver ou imprimir?" e separa o que é para divulgar, conferir ou ter visão geral. O botão Voltar do navegador leva de volta à escolha.
- Pessoas com acesso ganhou item próprio no menu, só para o administrador.
- No celular, um botão Menu reúne ajuda, arquivos, pessoas, cores e conta, cada um com nome e explicação.

## 0.22.0 (26/12/2026)

- Correção: o relatório impresso cortava listas com mais de 12 aulas. Agora o papel traz todas.
- Fichas de professor, curso e disciplina perguntam antes de fechar com alterações não salvas, e o botão Salvar do professor fica sempre à vista.
- Ao abrir uma aula sem professor, o sistema sugere um nome e um dia, com um botão para atribuir. Os dias ganharam legenda, e aulas sem dia fixo pedem só o professor.
- Distribuição: botão Só pendentes, e as ações de excluir turma e trocar matriz ficam em Opções.
- Relatórios: três filtros à vista e os demais em Mais filtros; a lista abre com os primeiros grupos.
- Professores: ações no alto, busca e ordem junto da lista. Cursos: no celular, o curso é escolhido em uma lista.

## 0.21.1 (26/12/2026)

- Horário das aulas (08:30 às 11:30 e 18:30 às 21:30) nos mapas, quadros, mensagens e no formulário do professor.

## 0.21.0 (26/12/2026)

- Mapa de turmas automático, em Relatórios: uma folha por curso e turno, com disciplina, professor e sala em cada dia. Sai em PDF deitado e em Excel, com uma aba por folha.
- Horários dos professores para imprimir, um por um ou todos de uma vez, também em Excel.
- Quadro de horários de cada professor, em imagem e mensagem prontas para o WhatsApp. O sistema mostra quem já recebeu e avisa quando o horário mudou depois do envio.

## 0.20.0 (26/12/2026)

- O menu lateral pode ser recolhido no computador: ficam só os ícones, e o quadro ganha espaço. A escolha fica guardada no navegador.
- O link do sistema mostra capa, nome e descrição ao ser enviado no WhatsApp.
- Repositório com apresentação nova, imagens das telas e documentação técnica separada em `docs/`.

## 0.19.0 (26/12/2026)

- Painel reorganizado: topo menor, etapas lado a lado e, logo abaixo, o que pede decisão (aulas sem professor, conflitos, carga acima do limite e professores sem dias informados).
- Atividade recente: quem alterou o quê, e quando.
- Andamento das respostas ao formulário de disponibilidade.
- Equilíbrio da carga: quem tem mais horas, quem tem menos e quem está sem aula.
- Versões passou para Distribuição, e Dúvidas, para Como usar.

## 0.18.0 (26/12/2026)

- Carga máxima de cada professor: 15 h de manhã e 15 h à noite, 30 h por semana. Vale para todos, sem precisar preencher; a ficha só serve para reduzir.
- Presencial, estágio e TCC valem 3 h por semana, e extensão, 4 h, qualquer que seja a carga da disciplina.
- A distribuição automática respeita o máximo por turno, e passar dele aparece como conflito.
- A ficha do professor mostra as horas de manhã e à noite.

## 0.17.0 (26/12/2026)

- Formulário de disponibilidade: em Professores, "Enviar formulário" cria um link individual para cada professor, com mensagem pronta para o WhatsApp.
- O professor responde pelo celular, sem login: dias e turnos, disciplinas, horas que gostaria e observação. A resposta entra sozinha no cadastro.
- A coordenação vê quem respondeu e quem falta, define o prazo e pode cancelar um link. O limite de horas continua sendo decisão dela.
- Exige publicar o novo `firestore.rules` no console do Firebase.

## 0.16.0 (26/12/2026)

- Etapas do planejamento com um destaque animado que passa por todas. Para com o mouse em cima, tem botão de pausa e respeita quem desativa animações no aparelho.
- Cada etapa traz uma explicação curta, e o botão da etapa atual fica sempre no mesmo lugar.

## 0.15.0 (26/12/2026)

- Como usar o sistema: passo a passo em 7 etapas, com a situação atual de cada uma e um botão que leva à tela certa.
- Visual novo: áreas em folhas sobre fundo claro, título e explicação em cada tela, menu com a tela atual em destaque.
- Mapa das aulas separado por curso.
- Menu mostra quando tudo está salvo.
- Crédito de desenvolvimento no rodapé e na tela de acesso.

## 0.14.0 (26/12/2026)

- Login com a conta institucional do Google. Só entra quem está na lista de pessoas autorizadas.
- Dados compartilhados no Firebase: o que um altera aparece na hora para os outros. Se dois mudarem o mesmo item, o segundo é avisado.
- O administrador dá e retira acessos pelo próprio sistema, ao clicar no seu nome.
- Histórico de quem alterou o quê.
- No primeiro acesso, o administrador pode enviar os dados que estavam no navegador.

## 0.13.0 (26/12/2026)

- Topo do Painel com redação de planejamento acadêmico e as etapas em um quadro próprio.
- Mapa das aulas: cada casa é uma aula, que acende ao receber professor e fica vermelha em conflito.
- "Preencher automaticamente" agora se chama "Gerar distribuição", com prévia antes de gravar.

## 0.12.0 (26/12/2026)

- Versões: guarde a distribuição atual, teste outra e compare aulas com professor, conflitos, dias de trabalho e maior carga. Voltar a uma versão pode ser desfeito.
- Painel com os números do semestre, e cada um leva à sua tela.
- Andamento sempre visível no menu lateral do computador.
- Relatórios com filtro e coluna de sala.
- Professores em ordem de nome ou de horas.
- Cada disciplina aparece com sua cor também em Cursos.

## 0.11.0 (26/12/2026)

- Menu lateral com ícones no computador. No celular, continua embaixo.
- Apresentação em 6 passos na primeira visita. Para rever, use Ver como funciona, no rodapé.
- Busca geral (Ctrl+K): professor, turma ou disciplina.
- Regras por professor: máximo de dias por semana e não dar aula de manhã e à noite no mesmo dia. O preenchimento automático respeita, e o que fugir da regra vira conflito.
- Salas: cadastro, sala de cada turma e visão do quadro por sala. O sistema avisa quando duas turmas caem na mesma.
- Quadro colorido: cada disciplina tem sua cor, e aula sem professor fica em branco.
- Professores e disciplinas podem ser importados direto do Excel (.xlsx).

## 0.10.0 (26/12/2026)

- Escolher por disciplina: as disciplinas que ninguém leciona no cadastro aparecem juntas, e uma escolha vale para todas as turmas.
- A escolha entra no cadastro do professor. O sistema respeita horários e limite, e avisa quando nem todas as aulas cabem.
- "Preencher automaticamente" tem o mesmo nome em todas as telas, e o botão do Painel avisa que primeiro mostra como fica.

## 0.9.0 (26/12/2026)

- Painel reorganizado: o topo diz para que serve o sistema, quanto já foi feito e qual é o próximo passo.
- Cursos em linhas com o andamento de cada um. Abrir o curso mostra as turmas; clicar na turma leva ao quadro.
- Dúvidas comuns no fim do Painel.
- Rodapé em todas as telas: onde ficam os dados, backup, dúvidas e novidades da versão.
- O preenchimento automático resolve tudo o que pode em um clique só.

## 0.8.0 (26/12/2026)

- Cada turma segue a matriz com que entrou. Turmas que entraram até 2024.2 usam as matrizes antigas: ENGCO e SIS de 2020, ENGS e CCO de 2023.
- O Painel oferece corrigir as turmas de quem já tem dados guardados, mantendo o que existe nas duas matrizes.
- Cursos mostra uma matriz de cada vez. Em Distribuição dá para trocar a matriz de uma turma.
- Planilha de disciplinas ganha a coluna "matriz". Vazia, vale para a atual.
- Disciplinas dos 51 professores, tiradas dos planos de aula de 2026.2 e das planilhas de matriz.
- ADS: "Análise e Projetos de Sistemas Computacionais" (estava "Operacionais").

## 0.7.1 (26/12/2026)

- Matriz de 2025 de Ciência da Computação: 44 disciplinas em 8 períodos.
- Curso sem disciplinas cuja grade já vem no sistema ganha o botão "Usar a grade pronta", no Painel e em Cursos. As turmas abertas recebem as aulas.

## 0.7.0 (26/12/2026)

- "Meus cursos": cada pessoa escolhe os cursos que coordena, e o Painel, a Distribuição e os Relatórios abrem neles. A escolha fica no navegador e não muda os dados.
- O Painel mostra o que fazer agora: completar o cadastro, preencher automaticamente, resolver conflitos e escolher os que faltam.
- Preenchimento automático direto do Painel, com quantas aulas ele resolve.
- Mapa das turmas separado em manhã e noite, com o período por extenso e uma barra por turma.
- Curso sem grade aparece como uma linha com o botão para cadastrar.
- Relatório por professor mostra também o total de horas quando o filtro esconde parte das aulas.

## 0.6.0 (25/12/2026)

- Servidor com login (pasta `servidor/`): os coordenadores trabalham nos mesmos dados, em PostgreSQL.
- As alterações dos colegas aparecem sozinhas. Se duas pessoas mudam o mesmo item, a segunda é avisada e nada é sobrescrito.
- Desfazer reverte só o que foi seu. Sem conexão, as alterações esperam e são enviadas depois.
- Histórico de alterações, papéis (administrador, coordenador, somente leitura), senha provisória e bloqueio após 8 erros.
- O site do GitHub Pages continua igual, com os dados no navegador de cada um.

## 0.5.0 (25/12/2026)

- Excluir pede confirmação, diz o que será perdido e fica longe do botão Salvar.
- Importar professores ou disciplinas não apaga mais o que está em branco ou fora da planilha.
- O Painel avisa quando há 10 ou mais alterações sem backup.
- Professores da lista do sistema que faltam no navegador podem ser acrescentados sem mexer na distribuição.
- "Editar todos": limite e disponibilidade de todos os professores em uma tabela.
- Preenchimento automático com prévia: divide melhor as horas, respeita um teto para quem não tem limite e propõe professores de disciplinas parecidas para aprovação.

## 0.4.0 (25/12/2026)

- Tela Relatórios: aulas por professor, disciplina, turma, semana e resumo por curso, com filtros combináveis, planilha e impressão.
- Painel novo: mapa de todas as turmas, lista do que falta no cadastro e atalhos para cada pendência.
- Professores: atalhos para quem está sem disciplina, disponibilidade ou limite.

## 0.3.0 (25/12/2026)

- TCC passa a ser uma modalidade e pode ser marcado em "O que conta na carga do professor".
- EAD saiu dessa lista e não soma mais na carga. As disciplinas EAD continuam no quadro.
- Os dados já guardados são convertidos sozinhos.

## 0.2.0 (25/12/2026)

- O sistema abre com os 51 professores e as 60 turmas de 2027.1. A demonstração com nomes fictícios continua em Arquivos.
- Turmas que assistem juntas: seguem o professor e o dia de uma delas, e as horas contam uma vez.
- Escolha do que conta na carga do professor: presencial, EAD, extensão e estágio.
- A lista de professores mostra também quem leciona disciplina de nome parecido.
- Pasta `dados-locais/`, ignorada pelo Git, para os arquivos com nomes reais.
- Número da versão no fim da tela Arquivos.

Os dados guardados pela 0.1.0 continuam abrindo.

## 0.1.0 (25/12/2026)

- Primeira versão: painel, quadro da semana, cadastros, conflitos, preenchimento automático, importação e exportação, modo claro e escuro.
