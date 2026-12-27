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

## Cores

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `pagina` | `#E9ECF1` | `#161B2C` | Fundo da página |
| `cartao`, `fundo` | `#FFFFFF` | `#1E2438` | Cartões |
| `plano` | `#F4F6F9` | `#242B42` | Zonas internas |
| `linha` | `#DCE0E8` | `#2B3350` | Bordas e divisórias |
| `linha-forte` | `#CBD2DE` | `#3A4362` | Etapa futura |
| `borda-botao` | `#DCE0E8` | `#3A4362` | Botão secundário |
| `tinta` | `#1F2A44` | `#E4E7F0` | Texto |
| `suave` | `#5B6478` | `#A3ABC2` | Texto secundário |
| `icone` | `#6B7385` | `#8A93AD` | Ícones |
| `menu` | `#3E465A` | `#C3C9DA` | Itens do menu |
| `principal` | `#3B4FA0` | `#8EA2F0` | Ação |
| `principal-hover` | `#33458C` | `#A3B4F4` | Ação sob o ponteiro |
| `na-principal` | `#FFFFFF` | `#10152A` | Texto sobre a principal |
| `principal-claro` | `#EEF1FA` | `#2A3358` | Item ativo, ícone de cartão, alerta informativo |
| `na-principal-claro` | `#3B4FA0` | `#C9D3FF` | Texto sobre o anterior |
| `aviso` / `na-aviso` | `#FFF4D6` / `#7A5600` | `#3A3220` / `#F2D58A` | Só aviso e contadores |
| `certo` | `#1E7A4C` | `#6ED3A4` | Sucesso |
| `atencao` | `#B45309` | `#F0B072` | Atenção |
| `erro` / `erro-claro` | `#B42318` / `#FDECEA` | `#FF9C93` / `#3B2633` | Conflito e exclusão |

Os dois temas seguem o contraste AA (texto normal a partir de 4,5:1). Amarelo nunca é cor de ação. O turno da manhã usa `principal-claro` e o da noite, `principal`.

O ícone da marca e a imagem do horário enviada ao professor têm cores próprias e não seguem os tokens.

## Componentes

| Componente | Regra |
|---|---|
| `.folha` | Cartão: borda de 1 px, raio 12, sombra `shadow-cartao` |
| `.botao` | Secundário. 44 px no celular, 40 px a partir de 768 px |
| `.botao-forte` | Principal, um por área |
| `.elo` | Link de ação: 500 na principal, sublinhado só no ponteiro e no foco |
| `.campo` | Campo de formulário. 16 px no celular, para o iPhone não ampliar a página |
| `Opcoes` | Controle segmentado |
| `Barra` | Progresso. `fina` tem 4 px |
| `SemDia` | Pílulas das aulas sem dia, com alça quando dá para arrastar |
| Menu lateral | 44 px, ícone 20 px com traço 1,5. Ativo em `principal-claro`, sem bloco preenchido |
