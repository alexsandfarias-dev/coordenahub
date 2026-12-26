/** Dados com que o sistema abre (`inicial`) e demonstração com professores inventados (`exemplo`). */
import { criarTurma, moverAula, mudarAula, salvarDisciplina, trocarMatriz } from "./acoes";
import * as fametro from "./fametro";
import { ANTIGAS, GRADES, ULTIMA_ENTRADA_ANTIGA } from "./grades";
import { analisar, chave, entrada, planejar, semAcento } from "./regras";
import { CONTAVEIS, novoId, type Turma, type Casa, type Curso, type Dados, type Disciplina, type Professor, type Turno } from "./tipos";

const CURSOS: Curso[] = [
  { id: "ads", sigla: "ADS", nome: "Análise e Desenvolvimento de Sistemas", periodos: 5 },
  { id: "cco", sigla: "CCO", nome: "Ciência da Computação", periodos: 8 },
  { id: "engco", sigla: "ENGCO", nome: "Engenharia de Computação", periodos: 10 },
  { id: "engs", sigla: "ENGS", nome: "Engenharia de Software", periodos: 10 },
  { id: "sis", sigla: "SIS", nome: "Sistemas de Informação", periodos: 8 },
];
const TODO: Casa[] = ["M1", "M2", "M3", "M4", "M5", "N1", "N2", "N3", "N4", "N5"];
const so = (t: Turno, ...dias: number[]) => dias.map((d) => `${t}${d}` as Casa);
// nome, limite, disponibilidade, o que leciona
const PROFESSORES: [string, number | null, Casa[], RegExp][] = [
  ["Amanda Peixoto", 20, TODO, /requisito|engenharia de software i|qualidade|processo/i],
  ["Bruno Tavares", 16, TODO, /banco/i],
  ["Camila Fontenele", 12, so("N", 1, 2, 3, 4, 5), /python|orientada|lógica e/i],
  ["Davi Montenegro", 20, TODO, /sistemas operacionais|arquitetura e organização|redes/i],
  ["Elisa Barroso", 16, TODO, /cálculo|matemática|probabilidade|álgebra/i],
  ["Fábio Queiroz", 12, so("M", 1, 2, 3, 4, 5), /estrutura de dados|algoritmo/i],
  ["Gabriela Sampaio", 16, TODO, /extensão|metodologia|trabalho de conclusão|estágio/i],
  ["Heitor Valente", 12, so("N", 1, 3, 5), /segurança|redes/i],
  ["Isabela Moura", 20, TODO, /interface|front-end|design ux|web|digital/i],
  ["João Vítor Lacerda", 16, TODO, /física|eletr|digitais|embarcados|automação/i],
  ["Karina Assunção", 12, TODO, /gestão|gerenciamento|projetos, emp|governança|negócio/i],
  ["Leandro Pimentel", 16, TODO, /lógica|algoritmo|estrutura de dados/i],
  ["Marina Falcão", 12, so("N", 1, 2, 3, 4), /teste|verificação|configuração|manutenção/i],
  ["Nelson Arruda", 12, TODO, /química|ambiente|mecânica/i],
  ["Olívia Brandão", 12, TODO, /tecnologia|cloud|informação/i],
  ["Pedro Henrique Salles", 20, so("N", 1, 2, 3, 4, 5), /back-end|desenvolvimento de sistemas|engenharia de software|confiabilidade|orientada/i],
];
const TURMAS: [string, number, Turno][] = [
  ["ads", 2, "M"], ["ads", 2, "N"], ["ads", 3, "N"], ["ads", 4, "N"], ["engs", 2, "M"], ["engs", 2, "N"], ["engs", 4, "N"], ["engs", 6, "N"],
  ["engco", 2, "N"], ["engco", 4, "M"], ["sis", 2, "N"], ["sis", 4, "N"], ["sis", 6, "M"],
];

export const vazio = (): Dados => ({ versao: 2, semestre: "2027.1", contam: CONTAVEIS, dispensados: [], cursos: [], disciplinas: [], professores: [], salas: [], turmas: [], aulas: [], versoes: [] });

const daAntiga = (c: Curso): Disciplina[] => (ANTIGAS[c.sigla]?.grade ?? []).map(([periodo, nome, ch, modalidade], i) => ({ id: `${c.id}-a${i}`, cursoId: c.id, periodo, nome, ch, modalidade, matriz: ANTIGAS[c.sigla].nome }));
const daGrade = (): Disciplina[] => CURSOS.flatMap((c) =>
  (GRADES[c.sigla] ?? []).map(([periodo, nome, ch, modalidade], i) => ({ id: `${c.id}-${i}`, cursoId: c.id, periodo, nome, ch, modalidade, matriz: "" })).concat(daAntiga(c)));
/** Matriz que uma turma do período deve seguir, pelo semestre em que entrou. */
export function matrizPara(d: Dados, cursoId: string, periodo: number) {
  const antiga = ANTIGAS[d.cursos.find((c) => c.id === cursoId)?.sigla ?? ""];
  return antiga && entrada(d, periodo) <= ULTIMA_ENTRADA_ANTIGA ? antiga.nome : "";
}

/** O curso está vazio e o sistema já traz a grade dele. */
export const temGradePronta = (d: Dados, c: Curso) => !!GRADES[c.sigla] && !d.disciplinas.some((x) => x.cursoId === c.id && !x.matriz);
/** Põe a grade no curso. As turmas já abertas recebem as aulas do período delas. */
export function usarGrade(d: Dados, c: Curso): Dados {
  const grade = GRADES[c.sigla], periodos = Math.max(c.periodos, ...grade.map(([p]) => p));
  const cheio = grade.reduce((x, [periodo, nome, ch, modalidade], i) => salvarDisciplina(x, { id: `${c.id}-${i}`, cursoId: c.id, periodo, nome, ch, modalidade, matriz: "" }),
    periodos === c.periodos ? d : { ...d, cursos: d.cursos.map((x) => (x.id === c.id ? { ...x, periodos } : x)) });
  return corrigirMatrizes(cheio, [c.id]);
}

const NOME_ERRADO = chave("Análise e Projetos de Sistemas Operacionais");
const comNomeErrado = (d: Dados, x: Disciplina) => chave(x.nome) === NOME_ERRADO && d.cursos.find((c) => c.id === x.cursoId)?.sigla === "ADS";
/** Turmas antigas presas na matriz atual. Só acusa curso que ainda não recebeu a matriz antiga: depois disso, a escolha é da pessoa. */
export function turmasParaCorrigir(d: Dados): Turma[] {
  const pronto = new Set(d.disciplinas.filter((x) => x.matriz).map((x) => x.cursoId)), comGrade = new Set(d.disciplinas.map((x) => x.cursoId));
  return d.turmas.filter((t) => !t.matriz && comGrade.has(t.cursoId) && !pronto.has(t.cursoId) && matrizPara(d, t.cursoId, t.periodo));
}
function corrigirMatrizes(d: Dados, cursos: string[]): Dados {
  const alvo = turmasParaCorrigir(d).filter((t) => cursos.includes(t.cursoId)), ids = new Set(alvo.map((t) => t.cursoId));
  const com = { ...d, disciplinas: [...d.disciplinas, ...d.cursos.filter((c) => ids.has(c.id)).flatMap(daAntiga)] };
  return alvo.reduce((x, t) => trocarMatriz(x, t.id, matrizPara(d, t.cursoId, t.periodo)), com);
}
/** Traz para dados já guardados o que foi conferido depois: matriz das turmas, nome em ADS e disciplinas que faltavam aos professores. */
export function atualizarGrades(d: Dados): Dados {
  const x = corrigirMatrizes(d, d.cursos.map((c) => c.id)), lista = new Map(fametro.PROFESSORES.map(([n, l]) => [semAcento(n), l]));
  return {
    ...x, disciplinas: x.disciplinas.map((y) => (comNomeErrado(x, y) ? { ...y, nome: "Análise e Projetos de Sistemas Computacionais" } : y)),
    professores: x.professores.map((p) => { const tem = new Set(p.disciplinas.map(chave)), faltam = (lista.get(semAcento(p.nome)) ?? []).filter((n) => !tem.has(chave(n))); return faltam.length ? { ...p, disciplinas: [...p.disciplinas, ...faltam].sort((a, b) => a.localeCompare(b)) } : p; }),
  };
}

/** Professores e turmas reais, com tudo por distribuir. */
export function inicial(): Dados {
  let d: Dados = { ...vazio(), cursos: CURSOS, disciplinas: daGrade(), professores: fametro.PROFESSORES.map(([nome, disciplinas], i) => ({ id: `r${i}`, nome, limite: null, disponibilidade: [], maxDias: null, umTurno: false, disciplinas })) };
  for (const [cursoId, turmas] of Object.entries(fametro.TURMAS)) for (const [periodo, turno, numero] of turmas) {
    const r = criarTurma(d, { cursoId, periodo, turno, matriz: matrizPara(d, cursoId, periodo) });
    d = { ...r.dados, turmas: r.dados.turmas.map((t) => (t.id === r.turma.id ? { ...t, numero } : t)) };
  }
  return d;
}

/** Professores da lista de partida que não estão nos dados deste navegador. */
export function foraDosDados(d: Dados) {
  const tem = new Set(d.professores.map((p) => semAcento(p.nome)));
  return fametro.PROFESSORES.filter(([nome]) => !tem.has(semAcento(nome))).map(([nome, disciplinas]) => ({ nome, disciplinas, dispensado: d.dispensados.includes(nome) }));
}
export const acrescentar = (d: Dados, novos: { nome: string; disciplinas: string[] }[]): Dados => ({
  ...d, dispensados: d.dispensados.filter((n) => !novos.some((x) => x.nome === n)),
  professores: [...d.professores, ...novos.map(({ nome, disciplinas }) => ({ id: novoId(), nome, limite: null, disponibilidade: [], maxDias: null, umTurno: false, disciplinas }))],
});

/** Todos os professores são da demonstração. */
export const ehExemplo = (d: Dados) => d.professores.length > 0 && d.professores.every((p) => /^p\d+$/.test(p.id));

export function exemplo(): Dados {
  const disciplinas = daGrade();
  const unicas = [...new Map(disciplinas.map((d) => [chave(d.nome), d.nome])).values()];
  const professores: Professor[] = PROFESSORES.map(([nome, limite, disponibilidade, sabe], i) => ({ id: `p${i}`, nome, limite, disponibilidade, maxDias: null, umTurno: false, disciplinas: unicas.filter((n) => sabe.test(n)).sort() }));
  let d: Dados = { ...vazio(), cursos: CURSOS, disciplinas, professores };
  for (const [cursoId, periodo, turno] of TURMAS) d = criarTurma(d, { cursoId, periodo, turno, matriz: matrizPara(d, cursoId, periodo) }).dados;
  // Abre no meio do trabalho: três cursos adiantados, um por começar e dois conflitos para resolver.
  d = planejar(d, (a) => a.turma.cursoId === "ads" || a.turma.cursoId === "sis" || (a.turma.cursoId === "engs" && a.turma.periodo !== 6)).dados;
  const noite = analisar(d).aulas.filter((a) => a.codigo === "ADS262N01" && a.aula.dia);
  if (noite.length > 2) {
    d = moverAula(d, noite[2].aula.id, null);
    const outra = analisar(d).aulas.find((a) => a.turma.turno === "N" && a.turma.cursoId === "ads" && a.turma.periodo === 3 && a.aula.dia && a.prof);
    if (outra) d = mudarAula(d, noite[0].aula.id, { professorId: outra.prof!.id, dia: outra.aula.dia });
  }
  return d;
}
