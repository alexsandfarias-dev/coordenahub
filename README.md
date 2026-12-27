<p align="center">
  <a href="https://alexsandfarias-dev.github.io/coordenahub/"><img src="public/capa.png" alt="CoordenaHub: distribuição da carga horária docente" width="820"></a>
</p>

<p align="center">
  <a href="https://github.com/alexsandfarias-dev/coordenahub/actions/workflows/publicar.yml"><img src="https://github.com/alexsandfarias-dev/coordenahub/actions/workflows/publicar.yml/badge.svg" alt="Situação da publicação"></a>
  <img src="https://img.shields.io/github/package-json/v/alexsandfarias-dev/coordenahub?label=vers%C3%A3o&color=24306b" alt="Versão">
  <img src="https://img.shields.io/badge/React_19-TypeScript-24306b" alt="React 19 e TypeScript">
  <img src="https://img.shields.io/badge/Firebase-Firestore-ffcf40" alt="Firebase e Firestore">
</p>

<p align="center">
  <a href="https://alexsandfarias-dev.github.io/coordenahub/"><strong>Abrir o sistema</strong></a> &nbsp;|&nbsp;
  <a href="CHANGELOG.md">Novidades</a> &nbsp;|&nbsp;
  <a href="docs/DESENVOLVIMENTO.md">Documentação técnica</a> &nbsp;|&nbsp;
  <a href="docs/DESIGN.md">Design system</a>
</p>

O **CoordenaHub** ajuda a coordenação dos cursos de computação da Fametro a decidir quem leciona cada disciplina, em que dia e em que turno. Ele substitui planilhas separadas por um único lugar, atualizado em tempo real para todos os coordenadores.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/imagens/painel-escuro.png">
  <img src="docs/imagens/painel.png" alt="Painel com o andamento dos cursos, as etapas do planejamento e os indicadores">
</picture>

## O que o sistema faz

- **Distribui as aulas** entre professores que já lecionam a disciplina e mostra uma prévia antes de gravar.
- **Avisa conflitos** de professor, turma e sala no mesmo horário.
- **Respeita a carga máxima** de 15 h por turno e 30 h por semana.
- **Coleta a disponibilidade** por um link individual, que o professor responde pelo celular, sem login.
- **Compara versões** da distribuição antes da decisão final.
- **Monta o mapa de turmas** por curso e turno, em PDF e Excel.
- **Envia o quadro de horários** de cada professor em imagem, pronta para o WhatsApp.
- **Gera relatórios** por professor, disciplina, turma, sala e semana, em PDF e planilha.
- **Registra o histórico** de quem alterou o quê, com opção de desfazer.

Atende Análise e Desenvolvimento de Sistemas, Ciência da Computação, Engenharia de Computação, Engenharia de Software e Sistemas de Informação.

## Telas

**Distribuição:** a semana de cada turma, com os conflitos em vermelho. No computador, basta arrastar a aula para mudar o dia.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/imagens/distribuicao-escuro.png">
  <img src="docs/imagens/distribuicao.png" alt="Quadro semanal das turmas, com as aulas em cores e os conflitos em vermelho">
</picture>

**Formulário do professor:** dias, turnos e disciplinas. A resposta entra sozinha no cadastro.

<p align="center"><img src="docs/imagens/formulario.png" alt="Formulário de disponibilidade no celular" width="300"></p>

<sub>Os professores que aparecem nas imagens são fictícios.</sub>

## Tecnologias

| Parte | Tecnologia |
|---|---|
| Interface | React 19, TypeScript, Tailwind CSS 4 e Vite |
| Dados e acesso | Firebase Authentication (conta Google institucional) e Cloud Firestore |
| Validação e testes | Zod e Vitest |
| Publicação | GitHub Actions e GitHub Pages |

## Rodar no computador

É preciso ter o [Node.js](https://nodejs.org) 22 ou mais recente.

```
git clone https://github.com/alexsandfarias-dev/coordenahub.git
cd coordenahub
npm install
VITE_BANCO=memoria npm run dev
```

A última linha usa um banco simulado, que não toca nos dados reais. No PowerShell, escreva `$env:VITE_BANCO="memoria"; npm run dev`.

Mais detalhes em [Desenvolvimento](docs/DESENVOLVIMENTO.md), [Firebase](docs/FIREBASE.md) e [Servidor próprio](docs/SERVIDOR.md).

## Privacidade e segurança

- Só entram usuários autorizados, com a conta institucional da Fametro. O sistema não vê nem guarda senhas.
- Horários, limites e respostas dos professores ficam no banco de dados, protegidos por [regras de acesso](firestore.rules), e nunca neste repositório.
- O código não traz nome nem dado de professor. Eles entram por planilha, em Arquivos, e ficam no banco de dados.
- Backups e planilhas ficam em `dados-locais/`, que o Git ignora.

---

<p align="center">© 2026 CoordenaHub · Prof. Alexsander Farias</p>
