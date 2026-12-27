# Desenvolvimento

## Rodar

```
npm install
npm run dev
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Abre em modo de desenvolvimento, ligado ao Firebase |
| `npm test` | Roda os testes |
| `npm run build` | Confere os tipos e gera a pasta `dist` |
| `VITE_BANCO=memoria npm run dev` | Usa login e banco simulados, sem tocar nos dados reais |

Com `CONFIG = null` em `src/firebase.ts`, o sistema guarda tudo só no navegador, sem login.

## Publicar

1. No repositório, em Settings, Pages, a origem deve ser **GitHub Actions**.
2. Cada envio para a branch `main` dispara `.github/workflows/publicar.yml`, que testa, monta e publica.

Ao mudar `firestore.rules`, publique também no console do Firebase. Veja [Firebase](FIREBASE.md).

## Versões

Cada versão tem número em `package.json`, registro em [CHANGELOG.md](../CHANGELOG.md) e uma tag no Git.

## Organização do código

| Arquivo | O que faz |
|---|---|
| `src/regras.ts` | Conflitos, carga, sugestões e distribuição automática (funções puras) |
| `src/cenarios.ts` | Os três cenários de distribuição e as indicações a confirmar |
| `src/indicadores.ts` | Números da tela Indicadores |
| `src/acoes.ts` | Alterações dos dados |
| `src/formulario.ts` | Links individuais e respostas dos professores |
| `src/banco.ts` | Gravação compartilhada, fila e conflitos entre pessoas |
| `src/loja.ts` | Estado das telas e desfazer |
| `src/arquivos.ts`, `src/excel.ts` | Importação, exportação e validação |
| `src/relatorio.ts`, `src/versoes.ts` | Relatórios e comparação de versões |
| `src/exemplo.ts`, `src/fametro.ts`, `src/grades.ts` | Dados iniciais |
| `src/telas/`, `src/ui/` | Telas e peças de interface |
| `src/testes/` | Banco simulado, com as mesmas permissões das regras |

Cores, pesos e componentes estão em [Design system](DESIGN.md).

## Imagens da apresentação

As de `docs/imagens/` usam só professores inventados. Ao trocá-las, nunca use os dados reais.
