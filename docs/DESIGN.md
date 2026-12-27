# Design system

Os valores ficam em `src/estilo.css`. Nas telas, use só as classes geradas pelos tokens: nada de cor, tamanho de letra ou sombra avulsos.

## Texto

Use a classe do papel; ela já traz tamanho e peso.

| Papel | Classe | Tamanho / peso |
|---|---|---|
| Título da página | `titulo-pagina` | 26 / 600 |
| Título de seção | `titulo-secao` | 17 / 500 |
| Título de cartão, etapa e linha | `titulo-cartao` | 15 / 500 |
| Número de indicador | `numero` | 32 / 500, `tabular-nums` |
| Texto | `text-base` | 15 / 400 |
| Apoio | `text-sm` | 14 / 400 |
| Rótulo | `rotulo` (`text-xs`) | 13 / 400 |
| Botão e aba | dentro de `.botao` e `.aba` | 14 / 500 |
| Selo | `selo` | 12 / 500 |
| Porcentagem | `text-xs font-medium` | 13 / 500 |

Só o título da página usa 600. Não há 700 nem 800: `font-bold` e `font-extrabold` valem 500, por segurança.

## Camadas

Os dois temas empilham as mesmas quatro camadas: **página**, **menu lateral**, **cartão** e **elevado** (hover, etapa atual, item ativo).

| Camada | Token | Claro | Escuro |
|---|---|---|---|
| Página | `pagina` | `#EDF0F4` | `#0F131C` |
| Menu lateral | `lateral` | `#F9FAFC` | `#131824` |
| Cartão | `cartao`, `fundo` | `#FFFFFF` | `#1A2030` |
| Zona interna (claro) ou elevado (escuro) | `plano` | `#F6F7FA` | `#232A3B` |

## Cores

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `borda` | `rgba(15,23,42,.08)` | `rgba(255,255,255,.06)` | Borda do cartão |
| `linha` | `rgba(15,23,42,.06)` | `rgba(255,255,255,.05)` | Divisórias internas |
| `borda-botao` | `rgba(15,23,42,.14)` | `rgba(255,255,255,.12)` | Campos, botões secundários e etapa futura |
| `trilho` | `#DCE0E8` | `#2C3446` | Trilho das barras |
| `veu` | `rgba(10,12,25,.5)` | igual | Fundo atrás de janelas e gavetas |
| `tinta` | `#1F2A44` | `#E7E9EF` | Texto |
| `suave` | `#5B6478` | `#A9B0C0` | Só texto de apoio |
| `desativado` | `#9AA2B1` | `#6E7689` | Só o que está desativado de fato |
| `icone` | `#6B7385` | `#8D95A7` | Ícones |
| `menu` | `#3E465A` | `#C4C9D4` | Itens do menu |
| `principal` | `#3B4FA0` | `#5468D4` | Botão principal e preenchimento de barra |
| `principal-hover` | `#33458C` | `#4A5DC4` | Botão principal sob o ponteiro |
| `na-principal` | `#FFFFFF` | `#FFFFFF` | Texto sobre a principal |
| `link` | `#3B4FA0` | `#A9B7F5` | Links e ícones de destaque |
| `principal-claro` / `na-principal-claro` | `#EEF1FA` / `#3B4FA0` | `#222B47` / `#A9B7F5` | Opção escolhida, ícone de cartão, aviso informativo |
| `ativo` / `na-ativo` | `#EEF1FA` / `#3B4FA0` | `#232A3B` / `#E7E9EF` | Item atual do menu |
| `aviso` / `na-aviso` | `#FFF4D6` / `#7A5600` | `#3A3120` / `#F0C46B` | Só aviso e contadores |
| `certo` / `certo-claro` | `#1E7A4C` / `#E7F5EE` | `#4CC38A` / `#1C3229` | Sucesso e estado "tudo certo" |
| `atencao` | `#B45309` | `#F0C46B` | Atenção |
| `erro` / `erro-claro` | `#B42318` / `#FDECEA` | `#F08A80` / `#3A2224` | Conflito e exclusão |

Os dois temas seguem o contraste AA (texto normal a partir de 4,5:1). Amarelo nunca é cor de ação. O turno da manhã usa `principal-claro` e o da noite, `principal`.

O ícone da marca e a imagem do horário enviada ao professor têm cores próprias e não seguem os tokens.

## Bordas, raio e sombra

- Raio: cartões 12 (`rounded-xl`), botões e campos 8 (`rounded-lg`), selos e pílulas 999 (`rounded-full`), barras 4 (`rounded-sm`).
- Claro: no máximo `0 1px 2px rgba(15,23,42,.04)` (`shadow-cartao`). Escuro: sem sombra; a separação vem da superfície.
- Nunca borda dupla: o que fica dentro de um cartão usa a zona interna (`bg-plano`), sem borda. Borda colorida só para conflito e para o que está escolhido.
- Foco visível: anel de 2 px na cor `principal`, afastado 2 px.

## Moldes

| Molde | Regra |
|---|---|
| Cabeçalho da página (`Cabecalho`) | Título e descrição (14) à esquerda, ações à direita, alinhados pelo topo. 24 px até o primeiro bloco |
| Cartão (`.folha`) | Padding 20; `.folha-topo` usa 24 a partir de 768 px. Título 15/500 e 12 px até o conteúdo |
| `.botao` | Secundário: 36 px de altura, 14 px de recuo, ícone 18. `.botao-forte` é o principal, um por área. `.botao-fantasma` não tem borda nem fundo |
| `.campo` | 36 px. Texto de 15 px (16 no iPhone, para a página não ampliar) |
| `.lista`, `.tabela` | Linha de 44 px, divisória fina, texto 14. Valores à direita com `tabular-nums` |
| `.abas` e `.aba` (e `Opcoes`) | 32 px; a escolhida em `principal-claro` com contorno |
| `.elo` | Link de ação: 500 em `link`, sublinhado só no ponteiro e no foco |
| `Barra` | 8 px, raio 4, trilho em `trilho`, preenchimento em `principal`. `fina` tem 4 px. Com `rotulo`, é anunciada como `progressbar` |
| `SemDia` | Pílulas das aulas sem dia, com alça quando dá para arrastar |
| Menu lateral | 44 px, ícone 20 px com traço 1,5. Ativo em `ativo`, peso 500, sem barra lateral. No rodapé, a situação da gravação em 13 px |

Espaçamento: só 4, 8, 12, 16, 20, 24 e 32 px. A exceção é o espaço reservado para o menu.

## Barra por curso

No topo do Painel, em três colunas a partir de 1200 px, duas abaixo disso e uma no celular: sigla (13, peso 500) e porcentagem à direita, `Barra` e "0 de 64 aulas" (13, peso 400). A porcentagem arredonda para baixo: 100% só com tudo atribuído.

## Cartão de indicador

Os quatro têm o mesmo formato, de cima para baixo: número (32, peso 500), rótulo (14, `tinta`), selo (`Pendente` em aviso ou `Tudo certo` em sucesso) e link de ação (14, peso 500). Sem pendência, o número é 0 e o link leva à tela sem filtro.

## Ritmo

24 px entre os blocos da página. Dentro de uma grade de cartões, 12 a 16 px. Nenhum cartão fica sozinho numa linha.
