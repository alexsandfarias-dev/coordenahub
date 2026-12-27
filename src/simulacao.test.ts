import { expect, test } from "vitest";
import { excluirProfessor, mudarAula, removerDistribuicao } from "./acoes";
import { inicial } from "./testes/base";
import { planejar } from "./regras";
import { juntar } from "./simulacao";

const base = planejar(inicial(), () => true).dados, comProf = base.aulas.filter((a) => a.professorId && !a.juntoDe);
test("a simulação leva só o que mudou e preserva o que os colegas fizeram", () => {
  const [a, b] = comProf, sim = mudarAula(base, a.id, { professorId: null, dia: null }), real = mudarAula(base, b.id, { professorId: null, dia: null }), r = juntar(base, sim, real);
  expect(r.repetidos).toBe(0);
  for (const x of [a, b]) expect(r.novo.aulas.find((y) => y.id === x.id)!.professorId).toBeNull();
  expect(r.novo.aulas.filter((x) => x.professorId)).toHaveLength(base.aulas.filter((x) => x.professorId).length - 2);
  expect(juntar(base, base, real).novo.aulas).toEqual(real.aulas);
});
test("conta os itens que os dois mudaram, e vale a simulação", () => {
  const [a] = comProf, outro = base.professores.find((p) => p.id !== a.professorId)!.id;
  const r = juntar(base, mudarAula(base, a.id, { professorId: null }), mudarAula(base, a.id, { professorId: outro }));
  expect([r.repetidos, r.novo.aulas.find((x) => x.id === a.id)!.professorId]).toEqual([1, null]);
});
test("não ressuscita professor que um colega excluiu", () => {
  const vazio = removerDistribuicao(base, new Set(base.aulas.map((a) => a.id))), id = comProf[0].professorId!, r = juntar(vazio, base, excluirProfessor(vazio, id));
  expect(r.novo.professores.some((p) => p.id === id)).toBe(false);
  expect(r.novo.aulas.some((a) => a.professorId === id)).toBe(false);
  expect(r.novo.aulas.some((a) => a.professorId)).toBe(true);
});
