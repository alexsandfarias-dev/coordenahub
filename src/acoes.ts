/** Alterações dos dados. Cada função recebe um estado e devolve outro, sem mudar o original. */
import { analisar, candidatos, chave, diaPara, semAcento } from "./regras";
import { novoId, type Aula, type Dados, type Disciplina, type Professor, type Sala, type Turma } from "./tipos";

const troca = <T extends { id: string }>(l: T[], item: T) => (l.some((x) => x.id === item.id) ? l.map((x) => (x.id === item.id ? item : x)) : [...l, item]);
const novaAula = (turmaId: string, disciplinaId: string): Aula => ({ id: novoId(), turmaId, disciplinaId, professorId: null, dia: null, juntoDe: null, salaId: null });

const principal = (d: Dados, id: string) => d.aulas.find((a) => a.id === id)?.juntoDe ?? id;
/** Retira aulas. Se uma principal sai, a primeira turma junta assume o professor e o dia. */
function semAulas(aulas: Aula[], sai: (a: Aula) => boolean): Aula[] {
  const fora = new Map(aulas.filter(sai).map((a) => [a.id, a])), nova = new Map<string, string>();
  return aulas.filter((a) => !fora.has(a.id)).map((a) => {
    const antiga = a.juntoDe ? fora.get(a.juntoDe) : undefined;
    if (!antiga) return a;
    const assume = nova.get(antiga.id);
    if (assume) return { ...a, juntoDe: assume };
    nova.set(antiga.id, a.id);
    return { ...a, juntoDe: null, professorId: antiga.professorId, dia: antiga.dia };
  });
}

export function juntar(d: Dados, id: string, com: string): Dados {
  const alvo = principal(d, com);
  if (alvo === principal(d, id)) return d;
  // Quem já assistia junto desta passa a seguir a nova principal.
  return { ...d, aulas: d.aulas.map((a) => (a.id === id || a.juntoDe === id ? { ...a, juntoDe: alvo, professorId: null, dia: null } : a)) };
}
export const separar = (d: Dados, id: string): Dados => ({ ...d, aulas: d.aulas.map((a) => (a.id === id ? { ...a, juntoDe: null } : a)) });

export const mudarAula = (d: Dados, id: string, m: Partial<Pick<Aula, "professorId" | "dia">>): Dados => {
  const alvo = principal(d, id);
  return { ...d, aulas: d.aulas.map((a) => (a.id === alvo ? { ...a, ...m } : a)) };
};

/** Tira professor e dia das aulas pedidas. Junções e salas ficam. */
export const removerDistribuicao = (d: Dados, ids: Set<string>): Dados => ({ ...d, aulas: d.aulas.map((a) => (ids.has(a.id) ? { ...a, professorId: null, dia: null } : a)) });

/** Leva a aula para o dia. Se a turma já tem outra ali, as duas trocam de lugar. */
export function moverAula(d: Dados, id: string, dia: number | null): Dados {
  const a = d.aulas.find((x) => x.id === principal(d, id));
  if (!a || a.dia === dia) return d;
  return { ...d, aulas: d.aulas.map((x) => (x.id === a.id ? { ...x, dia } : dia && x.turmaId === a.turmaId && x.dia === dia && !x.juntoDe ? { ...x, dia: a.dia } : x)) };
}

/** Disciplinas que uma turma cursa: as do período dela, na matriz dela. */
export const disciplinasDe = (d: Dados, t: Pick<Turma, "cursoId" | "periodo" | "matriz">) => d.disciplinas.filter((x) => x.cursoId === t.cursoId && x.periodo === t.periodo && x.matriz === t.matriz);
export const matrizesDe = (d: Dados, cursoId: string) => [...new Set(["", ...d.disciplinas.filter((x) => x.cursoId === cursoId).map((x) => x.matriz)])].sort();

export function criarTurma(d: Dados, t: Omit<Turma, "id" | "numero" | "salaId">): { dados: Dados; turma: Turma } {
  const irmas = d.turmas.filter((x) => x.cursoId === t.cursoId && x.periodo === t.periodo && x.turno === t.turno).map((x) => x.numero);
  let numero = 1;
  while (irmas.includes(numero)) numero++;
  const turma = { ...t, id: novoId(), numero, salaId: null };
  const aulas = disciplinasDe(d, t).map((x) => novaAula(turma.id, x.id));
  return { turma, dados: { ...d, turmas: [...d.turmas, turma], aulas: [...d.aulas, ...aulas] } };
}
export const excluirTurma = (d: Dados, id: string): Dados => ({ ...d, turmas: d.turmas.filter((t) => t.id !== id), aulas: semAulas(d.aulas, (a) => a.turmaId === id) });

/** A turma passa para outra matriz. Disciplina de mesmo nome nas duas mantém professor e dia. */
export function trocarMatriz(d: Dados, turmaId: string, matriz: string): Dados {
  const t = d.turmas.find((x) => x.id === turmaId);
  if (!t || t.matriz === matriz) return d;
  const discs = new Map(d.disciplinas.map((x) => [x.id, x])), novas = new Map(disciplinasDe(d, { ...t, matriz }).map((x) => [chave(x.nome), x.id]));
  const para = new Map<string, string>();
  for (const a of d.aulas) if (a.turmaId === turmaId) { const k = chave(discs.get(a.disciplinaId)!.nome), id = novas.get(k); if (id) { para.set(a.id, id); novas.delete(k); } }
  const ficam = semAulas(d.aulas, (a) => a.turmaId === turmaId && !para.has(a.id)).map((a) => (para.has(a.id) ? { ...a, disciplinaId: para.get(a.id)! } : a));
  return { ...d, turmas: d.turmas.map((x) => (x.id === turmaId ? { ...x, matriz } : x)), aulas: [...ficam, ...[...novas.values()].map((id) => novaAula(turmaId, id))] };
}

/** Disciplina nova, ou que mudou de período, entra e sai das turmas daquele período. */
export function salvarDisciplina(d: Dados, x: Disciplina): Dados {
  const turmas = d.turmas.filter((t) => t.cursoId === x.cursoId && t.periodo === x.periodo && t.matriz === x.matriz).map((t) => t.id);
  const ficam = semAulas(d.aulas, (a) => a.disciplinaId === x.id && !turmas.includes(a.turmaId));
  const faltam = turmas.filter((t) => !ficam.some((a) => a.disciplinaId === x.id && a.turmaId === t));
  return { ...d, disciplinas: troca(d.disciplinas, x), aulas: [...ficam, ...faltam.map((t) => novaAula(t, x.id))] };
}
export const excluirDisciplina = (d: Dados, id: string): Dados => ({ ...d, disciplinas: d.disciplinas.filter((x) => x.id !== id), aulas: semAulas(d.aulas, (a) => a.disciplinaId === id) });

export const salvarProfessor = (d: Dados, p: Professor): Dados => ({ ...d, professores: troca(d.professores, p) });
export const excluirProfessor = (d: Dados, id: string): Dados => ({ ...d, dispensados: [], professores: d.professores.filter((p) => p.id !== id), aulas: d.aulas.map((a) => (a.professorId === id ? { ...a, professorId: null } : a)) });

export const salvarCurso = (d: Dados, c: Dados["cursos"][number]): Dados => ({ ...d, cursos: troca(d.cursos, c) });
export function excluirCurso(d: Dados, id: string): Dados {
  const turmas = new Set(d.turmas.filter((t) => t.cursoId === id).map((t) => t.id));
  return { ...d, cursos: d.cursos.filter((c) => c.id !== id), disciplinas: d.disciplinas.filter((x) => x.cursoId !== id), turmas: d.turmas.filter((t) => !turmas.has(t.id)), aulas: semAulas(d.aulas, (a) => turmas.has(a.turmaId)) };
}

/** Uma sala por linha. Linha vazia ou nome que já existe não entra. */
export function criarSalas(d: Dados, texto: string): Dados {
  const tem = new Set(d.salas.map((s) => semAcento(s.nome))), novas: Sala[] = [];
  for (const l of texto.split("\n")) { const nome = l.trim().replace(/\s+/g, " ").replace(/^sala (?=\d)/i, "").slice(0, 60), k = semAcento(nome); if (nome && !tem.has(k)) { tem.add(k); novas.push({ id: novoId(), nome }); } }
  return novas.length ? { ...d, salas: [...d.salas, ...novas].sort((a, b) => a.nome.localeCompare(b.nome, "pt", { numeric: true })) } : d;
}
export const excluirSala = (d: Dados, id: string): Dados => ({ ...d, salas: d.salas.filter((s) => s.id !== id), turmas: d.turmas.map((t) => (t.salaId === id ? { ...t, salaId: null } : t)), aulas: d.aulas.map((a) => (a.salaId === id ? { ...a, salaId: null } : a)) });
export const salasDasTurmas = (d: Dados, m: Record<string, string | null>): Dados => ({ ...d, turmas: d.turmas.map((t) => (t.id in m ? { ...t, salaId: m[t.id] } : t)) });
export const mudarSala = (d: Dados, aulaId: string, salaId: string | null): Dados => ({ ...d, aulas: d.aulas.map((a) => (a.id === aulaId ? { ...a, salaId } : a)) });

/** Passa as aulas a outro professor, no mesmo dia ou em outro livre, e põe as disciplinas no cadastro dele. A que não cabe fica com quem está. */
export function passarPara(d: Dados, ids: string[], professorId: string): { dados: Dados; passaram: number } {
  let passaram = 0;
  for (const id of ids) {
    const an = analisar(d), a = an.porId.get(id), c = a && candidatos(d, an, a).find((x) => x.prof.id === professorId);
    if (!a || !c || c.excesso) continue;
    const dia = diaPara(a, c) ?? (a.aula.dia ? diaPara({ ...a, aula: { ...a.aula, dia: null }, disc: { ...a.disc, modalidade: "PRE" } }, c) : undefined);
    if (dia === undefined && a.aula.dia) continue;
    if (dia === undefined && a.disc.modalidade === "PRE") continue;
    d = mudarAula(d, id, { professorId, dia: dia ?? null }); passaram++;
    if (!c.leciona) d = { ...d, professores: d.professores.map((p) => (p.id === professorId ? { ...p, disciplinas: [...p.disciplinas, a.disc.nome].sort((x, y) => x.localeCompare(y)) } : p)) };
  }
  return { dados: d, passaram };
}
