# CoordenaHub

Distribuição da carga horária dos cursos de computação. React, TypeScript, Vite e Tailwind CSS.

Esta versão roda inteira no navegador, sem servidor. Os professores do exemplo são fictícios; as grades são as publicadas no site da faculdade.

**Não coloque dados reais de professores neste repositório.** Importe-os pela tela Arquivos: eles ficam só no navegador de quem importou.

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

## Como está organizado

| Arquivo | O que faz |
|---|---|
| `src/regras.ts` | Conflitos, carga, sugestões e preenchimento automático (funções puras) |
| `src/acoes.ts` | Alterações dos dados |
| `src/arquivos.ts` | Importação, exportação e validação |
| `src/loja.ts` | Estado, LocalStorage e desfazer |
| `src/exemplo.ts`, `src/grades.ts` | Dados iniciais |
| `src/telas/` | Painel, Distribuição, Professores, Cursos e Arquivos |

## Limites desta versão

- Os dados não são compartilhados: cada pessoa vê os do próprio navegador. A troca é pelo backup, e importar substitui tudo.
- Não há login nem histórico de quem alterou.
- Turmas que assistem juntas contam como aulas separadas.
- Há um semestre só, 2027.1.
