# Firebase

- `src/firebase.ts`: identificação do projeto. É pública; a proteção está nas regras. Nunca inclua chave de conta de serviço.
- `firestore.rules`: quem lê e grava o quê. Ao mudar, publique no console, em Firestore Database, Regras.
- `src/formulario.ts`, `src/telas/Formulario.tsx`: formulário do professor, aberto por link individual e sem login. Os links ficam em `convites` e as respostas em `respostas`; só a coordenação as lê e as leva ao cadastro.
- `src/banco.ts`: conflitos, fila e formato dos dados, sem depender do Firebase. `src/googleFirebase.ts` é a única parte que o conhece.

Os usuários autorizados ficam na coleção `pessoas`: o ID é o e-mail, com `nome` e `papel` (`ADMIN`, `COORD` ou `LEITURA`). O primeiro administrador é criado no console; os outros, dentro do sistema. O plano gratuito não faz backup: baixe um em Arquivos de vez em quando.

Para ver as telas com um banco simulado: `VITE_BANCO=memoria npm run dev`.
