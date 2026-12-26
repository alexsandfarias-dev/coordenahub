import { expect, test } from "vitest";
import { excluirDisciplina } from "./acoes";
import { inicial, temGradePronta, usarGrade } from "./exemplo";
import { analisar } from "./regras";

const d = inicial(), cco = d.cursos.find((c) => c.id === "cco")!, ads = d.cursos.find((c) => c.id === "ads")!;
const vazio = d.disciplinas.filter((x) => x.cursoId === "cco").reduce((x, y) => excluirDisciplina(x, y.id), d);
test("matriz de Ciência da Computação confere com a planilha", () => {
  const l = d.disciplinas.filter((x) => x.cursoId === "cco"), soma = (m: string) => l.filter((x) => x.modalidade === m).reduce((s, x) => s + x.ch, 0);
  expect([l.length, soma("PRE"), soma("EAD"), soma("EXT")]).toEqual([44, 2112, 660, 320]);
});
test("usar a grade enche as turmas que já existem e não mexe nos outros cursos", () => {
  expect([temGradePronta(vazio, cco), temGradePronta(d, cco), temGradePronta(d, ads)]).toEqual([true, false, false]);
  const r = usarGrade(vazio, cco), aulas = (x: typeof d) => analisar(x).aulas.filter((a) => a.turma.cursoId === "cco").map((a) => `${a.codigo} ${a.disc.nome}`).sort();
  expect(aulas(vazio)).toEqual([]);
  expect(aulas(r)).toEqual(aulas(d));
  expect(r.aulas.length - vazio.aulas.length).toBe(aulas(d).length);
  expect(vazio.aulas.every((a) => r.aulas.includes(a))).toBe(true);
});
