/** Filtros e agrupamentos dos relatórios. Funções puras, usadas pela tela e pela exportação. */
import { chave, semAcento, type AulaCheia } from "./regras";
import type { Dados, Modalidade, Turno } from "./tipos";

export interface FiltroRelatorio {
  curso: string; professor: string; disciplina: string; turno: "" | Turno; periodo: string; sala: string; modalidade: "" | Modalidade;
  situacao: "" | "com" | "sem" | "semdia" | "conflito";
}
export const SEM_FILTRO: FiltroRelatorio = { curso: "", professor: "", disciplina: "", turno: "", periodo: "", sala: "", modalidade: "", situacao: "" };
export const SEM_SALA = "sem";
export const SITUACOES = { com: "Com professor", sem: "Sem professor", semdia: "Presencial sem dia", conflito: "Com conflito" };

export const filtrarAulas = (aulas: AulaCheia[], f: FiltroRelatorio) => aulas.filter((a) =>
  (!f.curso || a.turma.cursoId === f.curso) && (!f.professor || a.prof?.id === f.professor) && (!f.disciplina || chave(a.disc.nome) === f.disciplina) &&
  (!f.turno || a.turma.turno === f.turno) && (!f.periodo || a.turma.periodo === Number(f.periodo)) && (!f.modalidade || a.disc.modalidade === f.modalidade) &&
  (!f.sala || (f.sala === SEM_SALA ? !a.sala : a.sala?.id === f.sala)) &&
  (!f.situacao || (f.situacao === "com" ? !!a.prof : f.situacao === "sem" ? !a.prof : f.situacao === "semdia" ? a.disc.modalidade === "PRE" && !a.aula.dia : a.alertas.length > 0)));

/** Horas que entram na carga: turma que assiste junto não repete, e só contam as modalidades marcadas. */
export const horasNaCarga = (d: Dados, aulas: AulaCheia[]) => aulas.reduce((s, a) => s + (a.junto || !d.contam.includes(a.disc.modalidade) ? 0 : a.horas), 0);

export type Visao = "professor" | "disciplina" | "turma" | "mapa" | "horarios" | "semana" | "resumo";
export interface Grupo { id: string; nome: string; aulas: AulaCheia[]; pendente?: boolean }

export function agrupar(aulas: AulaCheia[], por: "professor" | "disciplina" | "turma"): Grupo[] {
  const m = new Map<string, Grupo>();
  for (const a of aulas) {
    const [id, nome] = por === "professor" ? [a.prof?.id ?? "", a.prof?.nome ?? "Sem professor"] : por === "turma" ? [a.turma.id, a.codigo] : [chave(a.disc.nome), a.disc.nome];
    const g = m.get(id) ?? { id, nome, aulas: [], pendente: !id };
    g.aulas.push(a);
    m.set(id, g);
  }
  const ordem = (a: AulaCheia) => `${a.turma.turno}${a.aula.dia ?? 9}${a.codigo}${a.disc.nome}`;
  for (const g of m.values()) g.aulas.sort((a, b) => ordem(a).localeCompare(ordem(b)));
  return [...m.values()].sort((a, b) => Number(!!a.pendente) - Number(!!b.pendente) || a.nome.localeCompare(b.nome));
}

export interface LinhaResumo { id: string; nome: string; turmas: number; aulas: number; com: number; horas: number; conflitos: number }
export function resumir(d: Dados, aulas: AulaCheia[]): LinhaResumo[] {
  return d.cursos.flatMap((c) => {
    const l = aulas.filter((a) => a.turma.cursoId === c.id);
    return l.length ? [{ id: c.id, nome: c.nome, turmas: new Set(l.map((a) => a.turma.id)).size, aulas: l.length, com: l.filter((a) => a.prof).length, horas: horasNaCarga(d, l), conflitos: l.filter((a) => a.alertas.length).length }] : [];
  });
}

/** Disciplinas das turmas abertas, uma vez cada, para o filtro. */
export function disciplinasDasAulas(aulas: AulaCheia[]) {
  return [...new Map(aulas.map((a) => [chave(a.disc.nome), a.disc.nome])).entries()].map(([id, nome]) => ({ id, nome })).sort((a, b) => semAcento(a.nome).localeCompare(semAcento(b.nome)));
}
