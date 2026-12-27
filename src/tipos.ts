export type Turno = "M" | "N";
export type Modalidade = "PRE" | "EAD" | "EXT" | "EST" | "TCC";
/** "M1" = segunda de manhã; "N6" = sábado à noite. */
export type Casa = `${Turno}${number}`;

export interface Curso { id: string; sigla: string; nome: string; periodos: number }
export interface Disciplina { id: string; cursoId: string; periodo: number; nome: string; ch: number; modalidade: Modalidade;
  /** Matriz curricular a que pertence. Vazio: a atual. */ matriz: string }
export interface Professor {
  id: string; nome: string;
  /** Horas por semana, quando menos que o limite geral. null: vale o geral (`LIMITE`, em regras.ts). */
  limite: number | null;
  /** Vazia: disponibilidade ainda não informada, qualquer horário serve. */
  disponibilidade: Casa[];
  /** Dias diferentes por semana em que aceita dar aula. null: sem máximo. */
  maxDias: number | null;
  /** Não dá aula de manhã e à noite no mesmo dia. */
  umTurno: boolean;
  disciplinas: string[];
}
export interface Turma { id: string; cursoId: string; periodo: number; turno: Turno; numero: number; /** Matriz que a turma segue. Vazio: a atual. */ matriz: string;
  /** Sala de todas as aulas da turma, salvo as que têm sala própria. */ salaId: string | null }
export interface Sala { id: string; nome: string }
/** Uma disciplina de uma turma: é o que recebe professor e dia. */
export interface Aula { id: string; turmaId: string; disciplinaId: string; professorId: string | null; dia: number | null;
  /** Turmas que assistem juntas: esta segue o professor e o dia da aula indicada, e as horas contam uma vez. */
  juntoDe: string | null;
  /** Sala só desta aula. null: a da turma. */
  salaId: string | null }

/** Uma cópia da distribuição: [aula, professor, dia, junto de, sala]. */
export interface Versao { id: string; nome: string; quando: string; itens: [string, string | null, number | null, string | null, string | null][] }

export interface Dados {
  versao: 2; semestre: string;
  /** Modalidades que somam na carga do professor. */
  contam: Modalidade[];
  /** Sem uso desde a 0.34.0. Guardava nomes de professores excluídos; é esvaziado na próxima exclusão. */
  dispensados: string[];
  cursos: Curso[]; disciplinas: Disciplina[]; professores: Professor[]; salas: Sala[]; turmas: Turma[]; aulas: Aula[]; versoes: Versao[];
}

export const DIAS = [
  { n: 1, curto: "Seg", nome: "segunda" }, { n: 2, curto: "Ter", nome: "terça" }, { n: 3, curto: "Qua", nome: "quarta" },
  { n: 4, curto: "Qui", nome: "quinta" }, { n: 5, curto: "Sex", nome: "sexta" }, { n: 6, curto: "Sáb", nome: "sábado" },
] as const;
/** Cada aula ocupa o turno inteiro: três horas. */
export const TURNOS: { id: Turno; nome: string; horario: string }[] = [{ id: "M", nome: "Manhã", horario: "08:30 às 11:30" }, { id: "N", nome: "Noite", horario: "18:30 às 21:30" }];
/** De segunda a sexta, de manhã e à noite. Sábado é exceção e se marca à parte. */
export const SEMANA_TODA = TURNOS.flatMap((t) => [1, 2, 3, 4, 5].map((n) => `${t.id}${n}` as Casa));
export const horarioDe = (t: Turno) => TURNOS.find((x) => x.id === t)!.horario;
export const MODALIDADES: Record<Modalidade, string> = { PRE: "Presencial", EAD: "EAD", EXT: "Extensão", EST: "Estágio", TCC: "TCC" };
/** O que pode somar na carga do professor. EAD nunca soma. */
export const CONTAVEIS: Modalidade[] = ["PRE", "EXT", "EST", "TCC"];
export const nomeMatriz = (m: string) => (m ? `Matriz ${m}` : "Matriz atual");
export const nomeDia = (n: number) => DIAS[n - 1].nome;
/** "na segunda", "no sábado". */
export const noDia = (n: number) => `${n === 6 ? "no" : "na"} ${nomeDia(n)}`;
export const novoId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
