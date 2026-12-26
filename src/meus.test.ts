import { expect, test } from "vitest";
import { inicial } from "./exemplo";
import { incompleta, passoAtual, separar } from "./meus";
import { analisar, planejar } from "./regras";

const d = inicial();
test("sem escolha, com todos ou só com curso que não existe, mostra todos", () => {
  for (const ids of [[], d.cursos.map((c) => c.id), ["nao-existe"]]) expect(separar(d.cursos, ids)).toMatchObject({ filtra: false, cursos: d.cursos });
});
test("filtra os cursos escolhidos", () => {
  const m = separar(d.cursos, ["ads", "nao-existe"]);
  expect(m.cursos.map((c) => c.id)).toEqual(["ads"]);
  expect([m.filtra, m.tem("ads"), m.tem("engs")]).toEqual([true, true, false]);
});
test("cadastro incompleto só segura o começo", () => {
  const p = { cadastro: 20, preencher: 10, conflitos: 1, escolher: 5 };
  expect(passoAtual(p, false)).toBe("cadastro");
  expect(passoAtual(p, true)).toBe("preencher");
  expect(passoAtual({ ...p, preencher: 0 }, true)).toBe("conflitos");
  expect(passoAtual({ ...p, preencher: 0, conflitos: 0 }, true)).toBe("escolher");
  expect(passoAtual({ cadastro: 20, preencher: 0, conflitos: 0, escolher: 0 }, true)).toBeNull();
});
test("preencher só os meus cursos não mexe nos outros e não sobra passo de preencher", () => {
  const meu = (a: { turma: { cursoId: string } }) => a.turma.cursoId === "ads", p = planejar(d, meu);
  expect(p.feitas).toBeGreaterThan(0);
  expect(analisar(p.dados).aulas.filter((a) => !meu(a) && a.prof)).toHaveLength(0);
  expect(planejar(p.dados, meu).feitas).toBe(0);
  expect(analisar(p.dados).aulas.filter((a) => meu(a) && incompleta(a))).toHaveLength(p.propostas.length + p.semNinguem);
});
test("professor em dois cursos no mesmo horário: o conflito aparece para os dois", () => {
  const an = analisar(d), a = an.aulas.find((x) => x.turma.cursoId === "ads" && x.turma.turno === "N")!, b = an.aulas.find((x) => x.turma.cursoId === "engs" && x.turma.turno === "N")!;
  const professorId = d.professores[0].id, n = analisar({ ...d, aulas: d.aulas.map((x) => ([a.aula.id, b.aula.id].includes(x.id) ? { ...x, professorId, dia: 1 } : x)) });
  expect(n.conflitos).toHaveLength(1);
  expect(n.conflitos[0].cursos.sort()).toEqual(["ads", "engs"]);
});
test("um clique basta: preencher de novo, com todos os cursos, não acha mais nada", () => {
  const p = planejar(d, () => true);
  expect(planejar(p.dados, () => true).feitas).toBe(0);
  expect(analisar(p.dados).conflitos).toHaveLength(0);
});
