import { expect, test } from "vitest";
import { mudarAula } from "./acoes";
import { inicial } from "./testes/base";
import { analisar, aprovar, planejar } from "./regras";
import { resolver } from "./resolver";
import { SEMANA_TODA, type Casa } from "./tipos";

const d = inicial(), p = planejar(d, () => true), cheio = aprovar(p.dados, p.propostas);
const comDias = (x: typeof d, dias: (i: number) => Casa[]) => ({ ...x, professores: x.professores.map((y, i) => ({ ...y, disponibilidade: dias(i) })) });
const profs = (x: typeof d) => x.aulas.filter((a) => a.professorId).length;

test("o sistema não usa sábado para quem não o marcou", () => {
  expect(cheio.aulas.some((a) => a.dia === 6)).toBe(false);
});
test("aulas que ficaram no sábado voltam para a semana, sem perder professor", () => {
  let x = comDias(cheio, () => SEMANA_TODA);
  for (const a of analisar(cheio).aulas.filter((y) => y.prof && y.aula.dia && !y.junto).filter((_, i) => i % 18 === 0)) x = mudarAula(x, a.aula.id, { dia: 6 });
  const antes = analisar(x).conflitos.length, r = resolver(x, () => true);
  expect(antes).toBeGreaterThan(8);
  expect([r.antes, r.restam]).toEqual([antes, 0]);
  expect(analisar(r.dados).conflitos).toHaveLength(0);
  expect(profs(r.dados)).toBe(profs(x));
  expect(r.dados.aulas.some((a) => a.professorId && a.dia === 6)).toBe(false);
});
test("EAD com dia marcado não conta como conflito", () => {
  let x = comDias(cheio, () => SEMANA_TODA);
  const ead = analisar(x).aulas.filter((y) => y.disc.modalidade === "EAD" && y.prof && !y.junto);
  for (const a of ead) x = mudarAula(x, a.aula.id, { dia: 6 });
  expect(ead.length).toBeGreaterThan(5);
  expect(analisar(x).conflitos).toHaveLength(0);
});
test("encaixa por troca em cadeia quando professor e turma têm dias livres diferentes", () => {
  const curso = { id: "c", sigla: "C", nome: "C", periodos: 1 }, prof = (id: string) => ({ id, nome: id, limite: null, disponibilidade: SEMANA_TODA, maxDias: null, umTurno: false, disciplinas: [] });
  const quadro: [string, string, number][] = [["A", "p", 6], ["A", "q", 1], ["B", "p", 2], ["B", "r", 1], ["C", "p", 3], ["D", "p", 4], ["E", "p", 5], ["C", "r", 5], ["C", "s", 1], ["D", "q", 5], ["D", "t", 1], ["E", "u", 1], ["B", "u", 3]];
  const x = { ...d, contam: [], salas: [], versoes: [], cursos: [curso], professores: ["p", "q", "r", "s", "t", "u"].map(prof), turmas: [..."ABCDE"].map((id, i) => ({ id, cursoId: "c", periodo: 1, turno: "N" as const, numero: i + 1, matriz: "", salaId: null })),
    disciplinas: quadro.map((_, i) => ({ id: `d${i}`, cursoId: "c", periodo: 1, nome: `Só ${i}`, ch: 66, modalidade: "PRE" as const, matriz: "" })), aulas: quadro.map(([turmaId, professorId, dia], i) => ({ id: `a${i}`, turmaId, disciplinaId: `d${i}`, professorId, dia, juntoDe: null, salaId: null })) } as unknown as typeof d;
  const r = resolver(x, () => true);
  expect([r.antes, r.restam]).toEqual([1, 0]);
  expect(r.dados.aulas.map((a) => a.professorId)).toEqual(x.aulas.map((a) => a.professorId));
});
test("com dias apertados, diminui os conflitos e nunca piora", () => {
  const x = comDias(cheio, (i) => SEMANA_TODA.filter((_, k) => (k + i) % 3 > 0)), r = resolver(x, () => true);
  expect(r.restam).toBe(analisar(r.dados).conflitos.length);
  expect(r.restam).toBeLessThan(r.antes / 4);
  expect(profs(r.dados)).toBe(profs(x));
}, 30000);
test("fora do escopo, nada muda", () => {
  const x = comDias(cheio, (i) => SEMANA_TODA.filter((_, k) => (k + i) % 3 > 0)), r = resolver(x, (a) => a.turma.cursoId === "ads"), an = analisar(x);
  expect(r.ajustes.length).toBeGreaterThan(0);
  expect(r.ajustes.every((a) => an.porId.get(a.aulaId)!.turma.cursoId === "ads")).toBe(true);
}, 30000);
