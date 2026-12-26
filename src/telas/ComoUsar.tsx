import { useMemo, useState, type ReactNode } from "react";
import { useLoja } from "../loja";
import { incompleta, useMeus } from "../meus";
import { LIMITE, LIMITE_TURNO, analisar } from "../regras";
import { NUVEM, SERVIDOR } from "../servidor";
import { Cabecalho } from "../ui/pecas";
import { MeusCursos } from "./MeusCursos";
import { abrirRelatorio, filtrar, mostrarProfessores, verEnvios, verTabela } from "./filtro";

const n = (q: number, um: string, varios: string) => (q === 1 ? `1 ${um}` : `${q} ${varios}`);
interface Etapa { titulo: string; porque: string; como: ReactNode[]; situacao: string; pronta: boolean; acao: string; ir: () => void; figura: ReactNode }

/** O passo a passo do sistema, com a situação real de cada etapa. */
export function ComoUsar({ abrirArquivos, verGuia }: { abrirArquivos: () => void; verGuia: () => void }) {
  const { dados, pessoa } = useLoja();
  const [escolhendo, setEscolhendo] = useState(false);
  const an = useMemo(() => analisar(dados), [dados]);
  const meus = useMeus(dados.cursos), edita = !pessoa || pessoa.edita;
  const minhas = an.aulas.filter((a) => meus.tem(a.turma.cursoId)), feitas = minhas.filter((a) => a.prof).length, restam = minhas.filter(incompleta).length;
  const conflitos = an.conflitos.filter((c) => c.cursos.some(meus.tem)).length;
  const semDias = dados.professores.filter((p) => !p.disponibilidade.length).length;
  const semSala = dados.turmas.filter((t) => meus.tem(t.cursoId) && !t.salaId).length;
  const painel = (id?: string) => () => { location.hash = "painel"; if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 120); };
  const versoes = () => { location.hash = "distribuicao"; setTimeout(() => document.getElementById("versoes")?.scrollIntoView(), 150); };
  const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-tinta">{children}</strong>;
  const etapas: Etapa[] = [
    { titulo: "Escolha os cursos que você coordena", porque: "As telas passam a abrir só com o que é seu.", acao: meus.filtra ? "Mudar meus cursos" : "Escolher meus cursos", ir: () => setEscolhendo(true), pronta: meus.filtra,
      situacao: meus.filtra ? n(meus.cursos.length, "curso escolhido", "cursos escolhidos") : "Mostrando todos os cursos", figura: <Lista />,
      como: [<>Clique no botão abaixo e marque os seus cursos.</>, <>Clique em <B>Mostrar estes</B>. A escolha vale só para você, neste navegador.</>] },
    { titulo: "Informe os horários dos professores", porque: "É o que mais melhora o resultado: sem isso, o sistema aceita qualquer dia.", ...(NUVEM && edita ? { acao: "Enviar formulário", ir: () => { verEnvios(true); location.hash = "professores"; } } : { acao: "Editar todos os professores", ir: () => { mostrarProfessores(""); verTabela(true); location.hash = "professores"; } }), pronta: !!dados.professores.length && !semDias,
      situacao: semDias ? `${semDias} sem dias informados` : "Todos informados", figura: <Dias />,
      como: NUVEM ? [<>Em <B>Professores</B>, use <B>Enviar formulário</B> e crie os links.</>, <>Envie a cada professor o link dele. Os dias e as disciplinas entram no cadastro quando ele responde.</>, <>O limite é de {LIMITE} h por semana e {LIMITE_TURNO} h por turno. Se alguém deve ter menos, informe na ficha.</>] : [<>Em <B>Professores</B>, use <B>Editar todos</B> para ver a lista inteira.</>, <>Marque os dias em que cada um pode. O limite é de {LIMITE} h; preencha só para quem deve ter menos.</>, <>Se preferir, preencha a planilha e importe em <B>Arquivos</B>.</>] },
    { titulo: "Cadastre as salas", porque: "O sistema avisa quando duas turmas caem na mesma sala.", acao: "Abrir salas", ir: () => { filtrar({ ver: "salas" }); location.hash = "distribuicao"; }, pronta: dados.salas.length > 0 && !semSala,
      situacao: !dados.salas.length ? "Nenhuma sala cadastrada" : semSala ? n(semSala, "turma sem sala", "turmas sem sala") : "Todas as turmas têm sala", figura: <Portas />,
      como: [<>Em <B>Distribuição</B>, escolha <B>Salas</B> e cadastre uma por linha.</>, <>Em <B>Salas das turmas</B>, diga qual é a de cada turma.</>] },
    { titulo: "Gere a distribuição inicial", porque: "O sistema atribui cada aula a quem já leciona a disciplina, sem criar conflito.", acao: "Ir para as etapas", ir: painel(), pronta: feitas > 0,
      situacao: `${feitas} de ${n(minhas.length, "aula atribuída", "aulas atribuídas")}`, figura: <Mosaico />,
      como: [<>No <B>Painel</B>, clique em <B>Visualizar prévia</B>.</>, <>Confira os números. Nada é gravado antes de você confirmar.</>, <>Clique em <B>Atribuir</B>. Se não gostar, use <B>Desfazer</B>.</>] },
    { titulo: "Resolva os conflitos", porque: "Conflito é professor, turma ou sala em dois lugares ao mesmo tempo, ou acima do combinado.", acao: conflitos ? "Ver conflitos" : "Abrir o Painel", ir: painel(conflitos ? "conflitos" : undefined), pronta: feitas > 0 && !conflitos,
      situacao: conflitos ? n(conflitos, "conflito", "conflitos") : feitas ? "Nenhum conflito" : "Aguarda a distribuição inicial", figura: <Choque />,
      como: [<>Os conflitos aparecem no <B>Painel</B>, em vermelho.</>, <>Clique em <B>Resolver</B> e escolha outro dia, professor ou sala.</>] },
    { titulo: "Conclua as atribuições pendentes", porque: "São disciplinas que ninguém leciona no cadastro, ou que não couberam nos horários.", acao: "Abrir o Painel", ir: painel(), pronta: feitas > 0 && !restam,
      situacao: feitas ? (restam ? n(restam, "aula pendente", "aulas pendentes") : "Nada pendente") : "Aguarda a distribuição inicial", figura: <Escolha />,
      como: [<>No <B>Painel</B>, use <B>Escolher por disciplina</B>. Uma escolha vale para todas as turmas.</>, <>Para uma aula só, clique nela em <B>Distribuição</B>.</>] },
    { titulo: "Guarde uma versão e compare", porque: "Você testa outra ideia sem perder a atual.", acao: "Abrir versões", ir: versoes, pronta: dados.versoes.length > 0,
      situacao: dados.versoes.length ? n(dados.versoes.length, "versão guardada", "versões guardadas") : feitas ? "Nenhuma versão guardada" : "Aguarda a distribuição inicial", figura: <Comparar />,
      como: [<>Em <B>Distribuição</B>, na parte <B>Versões</B>, clique em <B>Guardar versão atual</B>.</>, <>Mude o que quiser e compare. Clique em <B>Usar</B> para voltar a uma versão.</>] },
  ];
  const agora = etapas.findIndex((e, i) => i > 0 && !e.pronta), prontas = etapas.filter((e) => e.pronta).length;
  return (
    <div className="pagina">
      <Cabecalho titulo="Como usar o sistema" sub="Siga as etapas na ordem. Cada uma mostra a situação atual e leva direto à tela certa."><button type="button" className="botao" onClick={verGuia}>Ver apresentação na tela</button></Cabecalho>
      <div className="folha mb-4 flex flex-wrap items-center gap-x-6 gap-y-3"><p className="text-lg"><strong className="text-2xl">{prontas}</strong> de {etapas.length} etapas concluídas</p>
        <div className="h-2.5 min-w-40 flex-1 overflow-hidden rounded-full bg-plano" aria-hidden><div className="h-full rounded-full bg-noite dark:bg-manha" style={{ width: `${(prontas / etapas.length) * 100}%` }} /></div></div>
      <ol className="grid gap-4">{etapas.map((e, i) => (
        <li key={e.titulo} aria-current={i === agora ? "step" : undefined} className={`folha grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-5 md:gap-x-7 xl:grid-cols-[auto_minmax(0,1fr)_260px] ${i === agora ? "border-2 border-noite dark:border-manha" : ""}`}>
          <span aria-hidden className={`grid size-9 place-items-center rounded-full text-lg md:size-11 md:text-xl font-bold ${e.pronta ? "bg-noite text-na-noite" : i === agora ? "bg-manha text-na-manha" : "bg-plano text-suave"}`}>{e.pronta ? "✓" : i + 1}</span>
          <div className="min-w-0"><div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h2 className="text-xl leading-snug font-bold">{e.titulo}</h2><span className={`rounded-md px-2.5 py-0.5 text-[15px] font-semibold ${e.pronta ? "bg-certo/12 text-certo" : "bg-plano text-suave"}`}>{e.situacao}</span></div>
            <p className="mt-1 max-w-[68ch] text-suave">{e.porque}</p>
            <ol className="mt-4 grid max-w-[68ch] gap-2">{e.como.map((c, j) => <li key={j} className="grid grid-cols-[22px_minmax(0,1fr)] gap-2 text-suave"><span aria-hidden className="font-semibold text-tinta">{"abc"[j]})</span><span>{c}</span></li>)}</ol>
            {(edita || i === 0) && <button type="button" className={`botao mt-5 ${i === agora ? "botao-forte" : ""}`} onClick={e.ir}>{e.acao}</button>}</div>
          <div aria-hidden className="hidden items-center justify-center rounded-xl bg-plano p-5 xl:flex">{e.figura}</div></li>))}
        <li className="folha"><div><h2 className="text-xl font-bold">Por fim, confira e entregue</h2><p className="mt-1 max-w-[68ch] text-suave">Em Relatórios, filtre por professor, turma ou sala e use Imprimir ou PDF. Em Arquivos, baixe o backup de vez em quando{SERVIDOR ? ", mesmo com os dados " + (NUVEM ? "na nuvem" : "no servidor") : ", porque os dados ficam só neste navegador"}.</p>
            <div className="mt-5 flex flex-wrap gap-3"><button type="button" className="botao" onClick={() => abrirRelatorio("professor")}>Abrir relatórios</button><button type="button" className="botao" onClick={abrirArquivos}>Abrir arquivos</button></div></div></li></ol>
      {escolhendo && <MeusCursos fechar={() => setEscolhendo(false)} />}
    </div>
  );
}

// Desenhos: pedaços das próprias telas, sem texto.
const linha = "h-2.5 rounded-full bg-linha";
const Lista = () => <div className="grid w-full gap-3">{[1, 1, 0, 0].map((m, i) => <div key={i} className="flex items-center gap-3"><span className={`grid size-5 place-items-center rounded text-[12px] font-bold ${m ? "bg-noite text-na-noite" : "border-2 border-linha"}`}>{m ? "✓" : ""}</span><span className={linha} style={{ width: `${[70, 55, 62, 48][i]}%` }} /></div>)}</div>;
const Dias = () => <div className="grid w-full grid-cols-6 gap-1.5">{[..."110100011010"].map((m, i) => <span key={i} className={`h-9 rounded-md ${m === "1" ? (i < 6 ? "bg-manha" : "bg-noite") : "border-2 border-linha"}`} />)}</div>;
const Portas = () => <div className="flex items-end gap-3">{["bg-noite", "bg-manha", "bg-linha"].map((c, i) => <span key={i} className={`relative h-24 w-14 rounded-t-lg ${c}`}><span className="absolute top-3 left-1/2 h-3 w-7 -translate-x-1/2 rounded-sm bg-fundo" /><span className="absolute top-1/2 right-2 size-2 rounded-full bg-fundo" /></span>)}</div>;
const Mosaico = () => <div className="grid w-full grid-cols-10 gap-1.5">{Array.from({ length: 50 }, (_, i) => <span key={i} className={`aspect-square rounded-[4px] ${i < 34 ? "bg-manha" : "bg-linha"}`} />)}</div>;
const Choque = () => <div className="relative h-28 w-44"><span className="absolute top-0 left-0 grid h-16 w-32 content-center gap-2 rounded-lg border-2 border-erro bg-erro-claro px-3"><span className="h-2.5 w-3/4 rounded-full bg-erro/50" /><span className="h-2 w-1/2 rounded-full bg-erro/30" /></span><span className="absolute right-0 bottom-0 grid h-16 w-32 content-center gap-2 rounded-lg border-2 border-erro bg-erro-claro px-3"><span className="h-2.5 w-3/4 rounded-full bg-erro/50" /><span className="h-2 w-1/2 rounded-full bg-erro/30" /></span></div>;
const Escolha = () => <div className="grid w-full gap-2.5"><span className={`${linha} w-2/3`} /><span className="flex h-10 items-center justify-between rounded-lg border-2 border-noite bg-fundo px-3 dark:border-manha"><span className="h-2.5 w-1/2 rounded-full bg-tinta/70" /><span className="size-2.5 rotate-45 border-r-2 border-b-2 border-tinta" /></span><span className={`${linha} w-1/2`} /><span className="h-10 rounded-lg border-2 border-linha bg-fundo" /></div>;
const Comparar = () => <div className="flex h-28 items-end gap-4">{[[60, "bg-linha"], [88, "bg-manha"], [74, "bg-noite"]].map(([h, c]) => <span key={h} className={`w-12 rounded-t-md ${c}`} style={{ height: `${h}%` }} />)}</div>;
