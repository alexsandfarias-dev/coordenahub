# CoordenaHub

Distribuição da carga horária dos cursos de computação. React, TypeScript, Vite e Tailwind CSS.

Esta versão roda inteira no navegador, sem servidor. Abre com os professores e as turmas de 2027.1; as grades são as publicadas no site da faculdade.

**O repositório é público.** Os nomes e as disciplinas dos professores em `src/fametro.ts` foram incluídos com autorização. Não acrescente horários, limites, contatos ou outros dados pessoais. Guarde backups e planilhas em `dados-locais/`, que o Git ignora, e importe pela tela Arquivos: os dados ficam só no navegador de quem importou.

## Rodar

```
npm install
npm run dev
```

`npm test` roda os testes e `npm run build` gera a pasta `dist`.

## Publicar no GitHub Pages

1. No repositório, abra Settings → Pages e, em Source, escolha **GitHub Actions**.
2. Envie para a branch `main`. O fluxo `.github/workflows/publicar.yml` testa, monta e publica.

O endereço será `https://<conta>.github.io/<repositório>/`. O projeto usa caminhos relativos e funciona em qualquer conta.

## Versões

Cada versão tem número em `package.json`, registro em `CHANGELOG.md` e uma tag no Git (`v0.2.0`). O número aparece no fim da tela Arquivos.

## Como está organizado

| Arquivo | O que faz |
|---|---|
| `src/regras.ts` | Conflitos, carga, sugestões e preenchimento automático (funções puras) |
| `src/acoes.ts` | Alterações dos dados |
| `src/arquivos.ts` | Importação, exportação e validação |
| `src/relatorio.ts` | Filtros e agrupamentos dos relatórios |
| `src/loja.ts` | Estado, LocalStorage e desfazer |
| `src/exemplo.ts`, `src/fametro.ts`, `src/grades.ts` | Dados iniciais |
| `src/telas/` | Painel, Distribuição, Relatórios, Professores, Cursos e Arquivos |

## Limites desta versão

- Os dados não são compartilhados: cada pessoa vê os do próprio navegador. A troca é pelo backup, e importar substitui tudo.
- Não há login nem histórico de quem alterou.
- Há um semestre só, 2027.1.
