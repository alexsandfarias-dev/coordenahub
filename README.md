# CoordenaHub

Distribuição da carga horária dos cursos de computação. React, TypeScript, Vite e Tailwind CSS.

Há duas formas de usar, com as mesmas telas:

- **Na nuvem**, pelo GitHub Pages com Firebase: login com a conta Google da Fametro e os mesmos dados para todos. Veja [Firebase](#firebase). Com `CONFIG = null` em `src/firebase.ts`, volta a guardar só no navegador, sem login.
- **Com servidor próprio**: Django e PostgreSQL. Não está em uso. Veja [Servidor](#servidor).
 Abre com os professores e as turmas de 2027.1; as grades são as publicadas no site da faculdade, e a de Ciência da Computação é a matriz de 2025. Turmas que entraram até 2024.2 usam as matrizes antigas da coordenação.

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

## Firebase

- `src/firebase.ts`: identificação do projeto. É pública; a proteção está nas regras. Nunca inclua chave de conta de serviço.
- `firestore.rules`: quem lê e grava o quê. Ao mudar, publique no console, em Firestore Database, Regras.
- `src/formulario.ts`, `src/telas/Formulario.tsx`: formulário do professor, aberto por link individual e sem login. Os links ficam em `convites` e as respostas em `respostas`; só a coordenação as lê e as leva ao cadastro.
- `src/banco.ts`: conflitos, fila e formato dos dados, sem depender do Firebase. `src/googleFirebase.ts` é a única parte que o conhece.

Pessoas autorizadas ficam na coleção `pessoas`: o ID é o e-mail, com `nome` e `papel` (`ADMIN`, `COORD` ou `LEITURA`). O primeiro administrador é criado no console; os outros, dentro do sistema. O plano gratuito não faz backup: baixe um em Arquivos de vez em quando.

Para ver as telas com um banco simulado: `VITE_BANCO=memoria npm run dev`.

## Servidor

Django 5.2 e PostgreSQL. Precisa do Docker (no Windows, Docker Desktop).

1. Copie `.env.example` para `.env` e preencha `SECRET_KEY` e `POSTGRES_PASSWORD`.
2. Suba e crie os acessos. Cada senha provisória aparece uma única vez e é trocada no primeiro acesso.

```
docker compose up -d --build
docker compose exec web python manage.py criar_acesso alexsand Alexsand --papel ADMIN
docker compose exec web python manage.py criar_acesso aline Aline
docker compose exec web python manage.py criar_acesso matheus Matheus
docker compose exec web python manage.py criar_acesso messias Messias
```

3. Abra http://localhost:8000. O administrador escolhe entre carregar os professores e turmas iniciais ou importar, em Arquivos, o backup feito no GitHub Pages.

Repetir `criar_acesso` gera uma senha nova. O papel `LEITURA` só consulta.

Backup do banco (no PowerShell, rode dentro de `cmd /c "..."`):

```
docker compose exec -T banco pg_dump -U coordenahub -Fc coordenahub > backup.dump
```

Para desenvolver sem Docker: PostgreSQL local, `DEBUG=1` no `.env`, `pip install -r servidor/requirements.txt`, `npm run build:servidor` e, em `servidor/`, `python manage.py migrate` e `python manage.py runserver`. Testes: `python manage.py test testes`.

Fora do seu computador, use sempre HTTPS.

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

- No GitHub Pages, os dados não são compartilhados: cada pessoa vê os do próprio navegador. A troca é pelo backup, e importar substitui tudo.
- No GitHub Pages, não há login nem histórico de quem alterou.
- Há um semestre só, 2027.1.
