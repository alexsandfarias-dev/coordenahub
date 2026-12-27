# Design system

Os valores ficam em `src/estilo.css`. Nas telas, use só as classes geradas pelos tokens: nada de cor, tamanho de letra ou sombra avulsos.

## Pesos

| Peso | Onde |
|---|---|
| 400 | Texto e itens do menu |
| 500 (`font-medium`) | Botões, abas, links de ação, rótulos e item ativo |
| 600 (`font-semibold`) | Só títulos e números |

Não há 700 nem 800. `font-bold` e `font-extrabold` valem 600, por segurança.

## Escala de texto

| Classe | Tamanho | Uso |
|---|---|---|
| `text-3xl` | 28 | Título da página |
| `text-4xl` | 32 | Número de indicador |
| `text-xl`, `text-2xl` | 18 | Título de seção |
| `text-lg` | 16 | Título de cartão e de etapa |
| `text-base` | 15 | Texto |
| `text-sm` | 14 | Apoio |
| `text-xs` | 13 | Detalhe |

## Camadas

Os dois temas empilham as mesmas quatro camadas: **página**, **menu lateral**, **cartão** e **elevado** (hover, etapa atual, item ativo).

| Camada | Token | Claro | Escuro |
|---|---|---|---|
| Página | `pagina` | `#E9ECF1` | `#0F131C` |
| Menu lateral | `lateral` | `#F9FAFC` | `#131824` |
| Cartão | `cartao`, `fundo` | `#FFFFFF` | `#1A2030` |
| Elevado | `plano` | `#F4F6F9` | `#232A3B` |

## Cores

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `linha` | `#DCE0E8` | `#2C3446` | Borda de cartão e divisórias |
| `borda-botao` | `#DCE0E8` | `#363F54` | Campos e botões secundários |
| `linha-forte` | `#CBD2DE` | `#363F54` | Etapa futura |
| `trilho` | `#DCE0E8` | `#2C3446` | Trilho das barras |
| `tinta` | `#1F2A44` | `#E7E9EF` | Texto |
| `suave` | `#5B6478` | `#A9B0C0` | Só texto de apoio |
| `desativado` | `#9AA2B1` | `#6E7689` | Só o que está desativado de fato |
| `icone` | `#6B7385` | `#8D95A7` | Ícones |
| `menu` | `#3E465A` | `#C4C9D4` | Itens do menu |
| `principal` | `#3B4FA0` | `#5468D4` | Botão principal e preenchimento de barra |
| `principal-hover` | `#33458C` | `#6276E0` | Botão principal sob o ponteiro |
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

## Componentes

| Componente | Regra |
|---|---|
| `.folha` | Cartão: borda de 1 px em `linha`, raio 12, padding 20 (24 a partir de 768 px), sombra `shadow-cartao`. Só o topo do Painel usa 28 |
| `.botao` | Secundário. 44 px no celular, 40 px a partir de 768 px |
| `.botao-forte` | Principal, um por área |
| `.elo` | Link de ação: 500 na principal, sublinhado só no ponteiro e no foco |
| `.campo` | Campo de formulário. 16 px no celular, para o iPhone não ampliar a página |
| `Opcoes` | Controle segmentado |
| `Barra` | Progresso: 8 px, raio 4, trilho em `trilho`, preenchimento em `principal`. `fina` tem 4 px. Com `rotulo`, é anunciada como `progressbar` |
| `SemDia` | Pílulas das aulas sem dia, com alça quando dá para arrastar |
| Menu lateral | 44 px, ícone 20 px com traço 1,5. Ativo em `ativo`, peso 500, sem barra lateral. No rodapé, a situação da gravação em 13 px |

## Barra por curso

No topo do Painel, em duas colunas: sigla (13, peso 500) e percentual à direita, `Barra` e "0 de 64 aulas" (13, peso 400). O percentual arredonda para baixo: 100% só com tudo atribuído.

## Cartão de indicador

Os quatro têm o mesmo formato, de cima para baixo: número (32, peso 600), rótulo (14, `tinta`), selo (`Pendente` em aviso ou `Tudo certo` em sucesso) e link de ação (14, peso 500). Sem pendência, o número é 0 e o link leva à tela sem filtro.

## Ritmo

24 px entre os blocos da página. Dentro de uma grade de cartões, 12 a 16 px. Nenhum cartão fica sozinho numa linha.
