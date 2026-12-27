import { useMemo, useState, type ReactNode } from "react";
import { useLoja } from "../loja";
import { incompleta, useMeus } from "../meus";
import { LIMITE, LIMITE_TURNO, analisar, semAcento } from "../regras";
import { NUVEM, SERVIDOR } from "../servidor";
import { Cabecalho } from "../ui/pecas";
import { MeusCursos } from "./MeusCursos";
import { DUVIDAS, Duvidas, Seta } from "./Rodape";
import { TAREFAS, mostrarNaTela } from "./ajuda";
import { filtrar, mostrarProfessores, verEnvios } from "./filtro";

const n = (q: number, um: string, varios: string) => (q === 1 ? `1 ${um}` : `${q} ${varios}`);
interface Etapa { titulo: string; porque: string; como: ReactNode[]; situacao: string; pronta: boolean; acao: string; ir: () => void; figura: ReactNode }

/** O passo a passo do sistema, com a situação real de cada etapa. */
export function ComoUsar({ abrirArquivos, verGuia }: { abrirArquivos: () => void; verGuia: () => void }) {
  const { dados, pessoa } = useLoja();
  const [escolhendo, setEscolhendo] = useState(false);
  const [busca, setBusca] = useState("");
  const [tudo, setTudo] = useState(false); // todas abertas, para o papel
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
    { titulo: "Informe os horários dos professores", porque: "É o que mais melhora o resultado: sem isso, o sistema aceita qualquer dia.", ...(NUVEM && edita ? { acao: "Enviar formulário", ir: () => { verEnvios(true); location.hash = "professores"; } } : { acao: "Marcar os dias", ir: () => { mostrarProfessores(""); location.hash = "professores"; } }), pronta: !!dados.professores.length && !semDias,
      situacao: semDias ? `${semDias} sem dias informados` : "Todos informados", figura: <Dias />,
      como: NUVEM ? [<>Em <B>Professores</B>, use <B>Enviar formulário</B> e crie os links.</>, <>Envie a cada professor o link dele. Os dias e as disciplinas entram no cadastro quando ele responde.</>, <>O limite é de {LIMITE} h por semana e {LIMITE_TURNO} h por turno. Se alguém deve ter menos, informe na ficha.</>] : [<>Em <B>Professores</B>, toque nos dias em que cada um pode, ou em <B>Todos</B>. O sistema salva sozinho.</>, <>Marque os dias em que cada um pode. O limite é de {LIMITE} h; preencha só para quem deve ter menos.</>, <>Se preferir, preencha a planilha e importe em <B>Arquivos</B>.</>] },
    { titulo: "Cadastre as salas", porque: "O sistema avisa quando duas turmas caem na mesma sala.", acao: "Abrir salas", ir: () => { filtrar({ ver: "salas" }); location.hash = "distribuicao"; }, pronta: dados.salas.length > 0 && !semSala,
      situacao: !dados.salas.length ? "Nenhuma sala cadastrada" : semSala ? n(semSala, "turma sem sala", "turmas sem sala") : "Todas as turmas têm sala", figura: <Portas />,
      como: [<>Em <B>Distribuição</B>, escolha <B>Salas</B> e cadastre uma por linha.</>, <>Em <B>Salas das turmas</B>, diga qual é a de cada turma.</>] },
    { titulo: "Compare os cenários e gere a distribuição", porque: "Cada cenário dá professor e dia a todas as aulas, com um objetivo diferente.", acao: "Ir para as etapas", ir: painel(), pronta: feitas > 0,
      situacao: `${feitas} de ${n(minhas.length, "aula atribuída", "aulas atribuídas")}`, figura: <Mosaico />,
      como: [<>No <B>Painel</B>, clique em <B>Comparar cenários</B>.</>, <>Escolha entre carga cheia, carga equilibrada e completar e corrigir.</>, <>Clique em <B>Usar</B>. Se não gostar, use <B>Desfazer</B>.</>] },
    { titulo: "Resolva os conflitos", porque: "Conflito é professor, turma ou sala em dois lugares ao mesmo tempo, ou acima do combinado.", acao: conflitos ? "Ver conflitos" : "Abrir o Painel", ir: painel(conflitos ? "conflitos" : undefined), pronta: feitas > 0 && !conflitos,
      situacao: conflitos ? n(conflitos, "conflito", "conflitos") : feitas ? "Nenhum conflito" : "Aguarda a distribuição inicial", figura: <Choque />,
      como: [<>Os conflitos aparecem no <B>Painel</B>, em vermelho.</>, <>Use <B>Resolver automaticamente</B> e confira as mudanças, ou <B>Resolver</B> para decidir um por um.</>] },
    { titulo: "Confirme e complete", porque: "O sistema indica alguém da área para disciplina que ninguém tem no cadastro. A palavra final é sua.", acao: "Abrir o Painel", ir: painel(), pronta: feitas > 0 && !restam,
      situacao: feitas ? (restam ? n(restam, "aula pendente", "aulas pendentes") : "Nada pendente") : "Aguarda a distribuição inicial", figura: <Escolha />,
      como: [<>No <B>Painel</B>, clique em <B>Confirmar ou trocar</B>. Confirmar põe a disciplina no cadastro do professor.</>, <>Para uma aula só, clique nela em <B>Distribuição</B>.</>] },
    { titulo: "Guarde uma versão e compare", porque: "Você testa outra ideia sem perder a atual.", acao: "Abrir versões", ir: versoes, pronta: dados.versoes.length > 0,
      situacao: dados.versoes.length ? n(dados.versoes.length, "versão guardada", "versões guardadas") : feitas ? "Nenhuma versão guardada" : "Aguarda a distribuição inicial", figura: <Comparar />,
      como: [<>Em <B>Distribuição</B>, abra <B>Mais opções</B>, <B>Versões</B>, e clique em <B>Guardar versão atual</B>.</>, <>Mude o que quiser e compare. Clique em <B>Usar</B> para voltar a uma versão.</>] },
  ];
  const agora = etapas.findIndex((e, i) => i > 0 && !e.pronta), prontas = etapas.filter((e) => e.pronta).length;
  const palavras = semAcento(busca).split(/\s+/).filter(Boolean), tem = (...t: string[]) => { const x = semAcento(t.join(" ")); return palavras.every((p) => x.includes(p)); };
  const tarefas = TAREFAS.filter((t) => (!t.quem || (t.quem === "edita" ? edita : NUVEM && !!pessoa?.administra)) && (t.onde[0] !== "formulario" || NUVEM) && tem(t.nome, t.tambem ?? "", t.passos.join(" "))).sort((a, b) => (palavras.length ? Number(tem(b.nome)) - Number(tem(a.nome)) : 0)), duvidas = DUVIDAS.filter((d) => tem(...d));
  const grupos = [...new Set(tarefas.map((t) => t.grupo))];
  const imprimir = () => { setBusca(""); setTudo(true); setTimeout(() => { print(); setTudo(false); }, 150); };
  return (
    <div className="pagina">
      <Cabecalho titulo="Como usar o sistema" sub="Procure o que você quer fazer e veja, na própria tela, onde clicar."><button type="button" className="botao" onClick={verGuia}>Ver tutorial</button><button type="button" className="botao" onClick={imprimir}>Imprimir guia</button></Cabecalho>
      <div className="folha mb-6 print:hidden"><label htmlFor="cu-b" className="text-xl font-medium">O que você quer fazer?</label>
        <input id="cu-b" data-guia="procurar" type="search" className="campo mt-3 min-h-13 text-lg" placeholder="Por exemplo: imprimir, trocar professor, sala" autoComplete="off" value={busca} onChange={(e) => setBusca(e.target.value)} /></div>
      {!palavras.length && <section className="folha mb-6"><div className="flex flex-wrap items-center gap-x-6 gap-y-3"><h2 className="text-2xl font-semibold">Planejar o semestre</h2><p className="text-suave"><strong className="text-tinta">{prontas}</strong> de {etapas.length} etapas concluídas</p>
        <div className="h-2.5 min-w-40 flex-1 overflow-hidden rounded-full bg-plano" aria-hidden><div className="h-full rounded-full bg-principal" style={{ width: `${(prontas / etapas.length) * 100}%` }} /></div></div>
        <ol className="mt-4 divide-y divide-linha border-y border-linha">{etapas.map((e, i) => (
          <li key={e.titulo} aria-current={i === agora ? "step" : undefined}><details name={tudo ? undefined : "etapas"} open={tudo || i === agora} className="group">
            <summary className="flex min-h-16 list-none items-center gap-4 py-3 hover:bg-plano md:px-2 [&::-webkit-details-marker]:hidden"><span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-full text-lg font-semibold ${e.pronta ? "bg-principal text-na-principal" : i === agora ? "bg-principal-claro text-na-principal-claro" : "bg-plano text-suave"}`}>{e.pronta ? "✓" : i + 1}</span>
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-0.5"><h3 className={`text-lg leading-snug ${i === agora ? "font-semibold" : "font-semibold"}`}>{e.titulo}</h3><span className={`text-base ${e.pronta ? "text-certo" : "text-suave"}`}>{e.situacao}</span></span><Seta /></summary>
            <div className="grid gap-x-10 gap-y-5 pb-6 md:pl-15 xl:grid-cols-[minmax(0,1fr)_260px]"><div><p className="max-w-[68ch] text-suave">{e.porque}</p>
                <ol className="mt-4 grid max-w-[68ch] gap-2">{e.como.map((c, j) => <li key={j} className="grid grid-cols-[22px_minmax(0,1fr)] gap-2 text-suave"><span aria-hidden className="font-semibold text-tinta">{"abc"[j]})</span><span>{c}</span></li>)}</ol>
                {(edita || i === 0) && <button type="button" className={`botao mt-5 print:hidden ${i === agora ? "botao-forte" : ""}`} onClick={e.ir}>{e.acao}</button>}</div>
              <div aria-hidden className="hidden items-center justify-center rounded-xl bg-plano p-5 xl:flex print:hidden">{e.figura}</div></div></details></li>))}</ol>
        <p className="mt-4 max-w-[75ch] text-suave">Para testar sem mudar nada, use Simular. No fim, confira e entregue: em <a className="elo" href="#relatorios">Relatórios</a> estão o mapa de turmas e os horários dos professores. Baixe também um backup em <button type="button" className="elo" onClick={abrirArquivos}>Arquivos</button>{SERVIDOR ? "" : ", porque os dados ficam só neste navegador"}.</p></section>}
      {tarefas.length > 0 && <section className="folha mb-6"><h2 className="text-2xl font-semibold">{palavras.length ? "Tarefas" : "Tarefas do dia a dia"}</h2>
        <div className="mt-3 grid gap-x-12 gap-y-6 lg:grid-cols-2">{grupos.map((g) => <div key={g}><h3 className="mb-1 font-semibold text-suave">{g}</h3><ul className="divide-y divide-linha border-y border-linha">{tarefas.filter((t) => t.grupo === g).map((t) => (
          <li key={t.nome}><details open={tudo || (palavras.length > 0 && tarefas.length <= 3)} className="group"><summary className="flex min-h-13 list-none items-center justify-between gap-4 py-3 font-medium hover:underline [&::-webkit-details-marker]:hidden">{t.nome}<Seta /></summary>
            <ol className="grid gap-2 pb-4">{t.passos.map((p, j) => <li key={j} className="grid grid-cols-[22px_minmax(0,1fr)] gap-2 text-suave"><span aria-hidden className="font-semibold text-tinta">{j + 1}.</span><span>{p}</span></li>)}</ol>
            <button type="button" className="botao mb-5 print:hidden" onClick={() => mostrarNaTela(t)}>Mostrar na tela</button></details></li>))}</ul></div>)}</div></section>}
      {duvidas.length > 0 && <Duvidas lista={duvidas} abertas={tudo || (palavras.length > 0 && duvidas.length <= 2)} />}
      {!tarefas.length && !duvidas.length && <div className="folha"><h2 className="text-xl font-semibold">Nada encontrado para “{busca.trim()}”</h2><p className="mt-1 text-suave">Tente uma palavra só, como professor, sala ou imprimir. Se não achar, fale com o administrador do sistema.</p><button type="button" className="botao mt-4" onClick={() => setBusca("")}>Limpar busca</button></div>}
      {escolhendo && <MeusCursos fechar={() => setEscolhendo(false)} />}
    </div>
  );
}

// Desenhos: pedaços das próprias telas, sem texto.
const linha = "h-2.5 rounded-full bg-linha";
const Lista = () => <div className="grid w-full gap-3">{[1, 1, 0, 0].map((m, i) => <div key={i} className="flex items-center gap-3"><span className={`grid size-5 place-items-center rounded text-xs font-semibold ${m ? "bg-principal text-na-principal" : "border-2 border-linha"}`}>{m ? "✓" : ""}</span><span className={linha} style={{ width: `${[70, 55, 62, 48][i]}%` }} /></div>)}</div>;
const Dias = () => <div className="grid w-full grid-cols-6 gap-1.5">{[..."110100011010"].map((m, i) => <span key={i} className={`h-9 rounded-md ${m === "1" ? (i < 6 ? "bg-principal-claro" : "bg-principal") : "border-2 border-linha"}`} />)}</div>;
const Portas = () => <div className="flex items-end gap-3">{["bg-principal", "bg-principal-claro", "bg-linha"].map((c, i) => <span key={i} className={`relative h-24 w-14 rounded-t-lg ${c}`}><span className="absolute top-3 left-1/2 h-3 w-7 -translate-x-1/2 rounded-sm bg-fundo" /><span className="absolute top-1/2 right-2 size-2 rounded-full bg-fundo" /></span>)}</div>;
const Mosaico = () => <div className="grid w-full grid-cols-10 gap-1.5">{Array.from({ length: 50 }, (_, i) => <span key={i} className={`aspect-square rounded-[4px] ${i < 34 ? "bg-principal-claro" : "bg-linha"}`} />)}</div>;
const Choque = () => <div className="relative h-28 w-44"><span className="absolute top-0 left-0 grid h-16 w-32 content-center gap-2 rounded-lg border-2 border-erro bg-erro-claro px-3"><span className="h-2.5 w-3/4 rounded-full bg-erro/50" /><span className="h-2 w-1/2 rounded-full bg-erro/30" /></span><span className="absolute right-0 bottom-0 grid h-16 w-32 content-center gap-2 rounded-lg border-2 border-erro bg-erro-claro px-3"><span className="h-2.5 w-3/4 rounded-full bg-erro/50" /><span className="h-2 w-1/2 rounded-full bg-erro/30" /></span></div>;
const Escolha = () => <div className="grid w-full gap-2.5"><span className={`${linha} w-2/3`} /><span className="flex h-10 items-center justify-between rounded-lg border-2 border-principal bg-fundo px-3 dark:border-principal"><span className="h-2.5 w-1/2 rounded-full bg-tinta/70" /><span className="size-2.5 rotate-45 border-r-2 border-b-2 border-principal" /></span><span className={`${linha} w-1/2`} /><span className="h-10 rounded-lg border-2 border-linha bg-fundo" /></div>;
const Comparar = () => <div className="flex h-28 items-end gap-4">{[[60, "bg-linha"], [88, "bg-principal-claro"], [74, "bg-principal"]].map(([h, c]) => <span key={h} className={`w-12 rounded-t-md ${c}`} style={{ height: `${h}%` }} />)}</div>;
