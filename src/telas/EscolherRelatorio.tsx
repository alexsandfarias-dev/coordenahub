import { useMemo } from "react";
import { useLoja } from "../loja";
import { useMeus } from "../meus";
import { analisar } from "../regras";
import { SEM_FILTRO, type FiltroRelatorio, type Visao } from "../relatorio";
import { Cabecalho } from "../ui/pecas";
import { abrirRelatorio } from "./filtro";

interface Opcao { nome: string; texto: string; icone: string; visao: Visao; f?: Partial<FiltroRelatorio>; n?: number }
const FOLHA = "M4 5h16v15H4zM4 10h16M9 10v10M15 10v10", PESSOA = "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-6 8-6s8 2 8 6", LIVRO = "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11", TURMA = "M12 5 2 10l10 5 10-5zM6 12.5V17c2 2 10 2 12 0v-4.5", ALERTA = "M12 3 2 20h20zM12 10v4.5M12 17.5v.1", BARRAS = "M5 20V10M12 20V4M19 20v-7", SEMANA = "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4";

/** Colunas conforme a quantidade, para nenhum cartão ficar sozinho numa linha. "Para conferir" tem de 3 a 5. */
const grade = (n: number) => n === 3 ? "lg:grid-cols-3"
  : n === 5 ? "lg:grid-cols-6 lg:[&>li]:col-span-2 lg:[&>li:nth-child(n+4)]:col-span-3 min-[100rem]:grid-cols-5 min-[100rem]:[&>li]:col-span-1 min-[100rem]:[&>li:nth-child(n+4)]:col-span-1"
  : "sm:grid-cols-2 min-[100rem]:grid-cols-4";

/** Entrada de Relatórios: pergunta pelo objetivo, não pelo nome da tabela. */
export function EscolherRelatorio() {
  const { dados } = useLoja();
  const meus = useMeus(dados.cursos), an = useMemo(() => analisar(dados), [dados]);
  const minhas = an.aulas.filter((a) => meus.tem(a.turma.cursoId)), sem = minhas.filter((a) => !a.prof).length, conflitos = minhas.filter((a) => a.alertas.length).length;
  const grupos: { nome: string; opcoes: Opcao[] }[] = [
    { nome: "Para imprimir e divulgar", opcoes: [
      { nome: "Mapa de turmas", texto: "Uma folha por curso e turno, com disciplina, professor e sala.", icone: FOLHA, visao: "mapa" },
      { nome: "Horários dos professores", texto: "A semana de cada professor, para entregar ou arquivar.", icone: SEMANA, visao: "horarios" }] },
    { nome: "Para conferir", opcoes: [
      ...(sem ? [{ nome: "Aulas sem professor", texto: "O que ainda falta atribuir, por disciplina.", icone: ALERTA, visao: "disciplina" as const, f: { situacao: "sem" as const }, n: sem }] : []),
      ...(conflitos ? [{ nome: "Aulas em conflito", texto: "Choques de horário ou carga, por turma.", icone: ALERTA, visao: "turma" as const, f: { situacao: "conflito" as const }, n: conflitos }] : []),
      { nome: "Aulas por professor", texto: "Lista de aulas e horas de cada um.", icone: PESSOA, visao: "professor" },
      { nome: "Aulas por disciplina", texto: "Quem leciona cada disciplina, em todas as turmas.", icone: LIVRO, visao: "disciplina" },
      { nome: "Aulas por turma", texto: "As disciplinas de cada turma.", icone: TURMA, visao: "turma" }] },
    { nome: "Visão geral", opcoes: [
      { nome: "Indicadores", texto: "Ocupação dos professores, dias cheios e disciplinas em risco.", icone: BARRAS, visao: "resumo" },
      { nome: "Semana completa", texto: "Todas as aulas de cada dia, de manhã e à noite.", icone: SEMANA, visao: "semana" }] },
  ];
  return (
    <div className="pagina"><Cabecalho titulo="Relatórios" sub="O que você quer ver ou imprimir? Todos saem em papel, PDF e planilha." />
      <div className="grid gap-8">{grupos.map((g) => <section key={g.nome}><h2 className="mb-3 text-xl font-semibold">{g.nome}</h2>
        <ul className={`grid grid-cols-1 gap-3 ${grade(g.opcoes.length)}`}>{g.opcoes.map((o) => <li key={o.nome}><button type="button" data-guia={o.visao === "horarios" ? "horarios-professores" : o.visao} onClick={() => abrirRelatorio(o.visao, { ...SEM_FILTRO, ...o.f })} className="folha flex h-full min-h-22 w-full items-start gap-3 !p-4 text-left hover:border-principal">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-principal-claro text-principal"><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={o.icone} /></svg></span>
          <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-2"><strong className="text-lg">{o.nome}</strong>{o.n ? <span className="rounded-md bg-aviso px-2 text-sm font-medium text-na-aviso">{o.n}</span> : null}</span><span className="mt-0.5 line-clamp-2 text-sm text-suave">{o.texto}</span></span>
          <svg viewBox="0 0 24 24" className="size-5 shrink-0 self-center text-icone" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m9 6 6 6-6 6" /></svg></button></li>)}</ul></section>)}</div></div>
  );
}
