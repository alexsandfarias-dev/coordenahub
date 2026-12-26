import { expect, test } from "vitest";
import { criarTurma, disciplinasDe, mudarAula, trocarMatriz } from "./acoes";
import { csvDisciplinas, importarDisciplinas, lerBackup } from "./arquivos";
import { atualizarGrades, inicial, matrizPara, temGradePronta, turmasParaCorrigir, usarGrade } from "./exemplo";
import { ANTIGAS } from "./grades";
import { analisar } from "./regras";
import type { Dados } from "./tipos";

const d = inicial(), curso = (id: string, x = d) => x.cursos.find((c) => c.id === id)!;
/** Como a 0.7 guardava: só a matriz atual, para todas as turmas. `sem`: curso ainda sem grade. */
function antigo(sem?: string): Dados {
  let x: Dados = { ...d, disciplinas: d.disciplinas.filter((y) => !y.matriz && y.cursoId !== sem).map((y) => (y.id === "ads-14" ? { ...y, nome: "Análise e Projetos de Sistemas Operacionais" } : y)), professores: d.professores.map((p) => ({ ...p, disciplinas: p.disciplinas.slice(0, 1) })), turmas: [], aulas: [] };
  for (const t of d.turmas) x = criarTurma(x, { cursoId: t.cursoId, periodo: t.periodo, turno: t.turno, matriz: "" }).dados;
  const cru = JSON.parse(JSON.stringify(x));
  for (const y of [...cru.disciplinas, ...cru.turmas]) delete y.matriz;
  return lerBackup(JSON.stringify(cru));
}
const quadro = (x: Dados, id?: string) => analisar(x).aulas.filter((a) => !id || a.turma.cursoId === id).map((a) => `${a.codigo} ${a.disc.nome}`).sort();

test("matriz de 2025 de Ciência da Computação confere com a planilha", () => {
  const l = d.disciplinas.filter((x) => x.cursoId === "cco" && !x.matriz), soma = (m: string) => l.filter((x) => x.modalidade === m).reduce((s, x) => s + x.ch, 0);
  expect([l.length, soma("PRE"), soma("EAD"), soma("EXT")]).toEqual([44, 2112, 660, 320]);
});
test("matriz ENGS-2023/1 soma, por período, o que está na planilha da coordenação", () => {
  const soma = (p: number) => ANTIGAS.ENGS.grade.filter((x) => x[0] === p).reduce((s, x) => s + x[2], 0);
  expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(soma)).toEqual([352, 352, 352, 352, 330, 352, 352, 352, 264, 252]);
});
test("quem entrou até 2024.2 segue a matriz antiga; ADS e quem entrou depois, a atual", () => {
  expect(d.turmas.filter((t) => t.matriz)).toHaveLength(21);
  expect([matrizPara(d, "engs", 6), matrizPara(d, "engs", 5), matrizPara(d, "cco", 7), matrizPara(d, "ads", 5)]).toEqual(["2023", "", "2023", ""]);
  expect(quadro(d).filter((x) => x.startsWith("SIS242M01"))).toHaveLength(5);
  expect(quadro(d)).toContain("SIS242M01 Gestão e Segurança de Rede de Computadores");
});
test("corrigir dados guardados dá o mesmo quadro de quem começa agora, e só é oferecido uma vez", () => {
  const v = antigo(), r = atualizarGrades(v);
  expect([turmasParaCorrigir(v).length, turmasParaCorrigir(r).length, turmasParaCorrigir(d).length]).toEqual([21, 0, 0]);
  expect(quadro(r)).toEqual(quadro(d));
  expect(new Set(r.aulas.map((a) => `${a.turmaId}/${a.disciplinaId}`)).size).toBe(r.aulas.length);
  expect(r.professores.map((p) => [...p.disciplinas].sort())).toEqual(d.professores.map((p) => [...p.disciplinas].sort()));
});
test("corrigir mantém professor e dia do que existe nas duas matrizes", () => {
  let v = antigo(); const p = v.professores[0].id;
  const achar = (x: Dados, n: string) => analisar(x).aulas.find((a) => `${a.codigo} ${a.disc.nome}` === n);
  for (const [n, dia] of [["ENGS241N01 Métodos Ágeis", 2], ["ENGS241N01 Introdução à Big Data e Internet das Coisas", 3], ["ADS252N01 Banco de Dados I", 4]] as const) v = mudarAula(v, achar(v, n)!.aula.id, { professorId: p, dia });
  const r = atualizarGrades(v);
  expect(achar(r, "ENGS241N01 Métodos Ágeis")!.aula).toMatchObject({ professorId: p, dia: 2 });
  expect(achar(r, "ADS252N01 Banco de Dados I")!.aula).toMatchObject({ professorId: p, dia: 4 });
  expect(analisar(r).aulas.filter((a) => a.prof)).toHaveLength(2);
});
test("usar a grade pronta preenche as turmas do curso vazio, cada uma na sua matriz", () => {
  const v = antigo("cco");
  expect([temGradePronta(v, curso("cco", v)), temGradePronta(d, curso("cco")), temGradePronta(v, curso("ads", v))]).toEqual([true, false, false]);
  const r = usarGrade(v, curso("cco", v));
  expect(quadro(v, "cco")).toEqual([]);
  expect(quadro(r, "cco")).toEqual(quadro(d, "cco"));
  expect(turmasParaCorrigir(r)).toHaveLength(20);
});
test("trocar e destrocar a matriz de uma turma volta às mesmas disciplinas", () => {
  const t = d.turmas.find((x) => x.cursoId === "sis" && x.periodo === 7)!, nova = trocarMatriz(d, t.id, "");
  const de = (x: Dados) => x.aulas.filter((a) => a.turmaId === t.id).map((a) => a.disciplinaId).sort();
  expect(de(nova)).toEqual(disciplinasDe(d, { ...t, matriz: "" }).map((x) => x.id).sort());
  expect(de(trocarMatriz(nova, t.id, "2020"))).toEqual(de(d));
});
test("planilha de disciplinas leva e traz a matriz sem duplicar", () => {
  const r = importarDisciplinas(d, csvDisciplinas(d));
  expect(r.dados.disciplinas).toHaveLength(d.disciplinas.length);
  expect(quadro(r.dados)).toEqual(quadro(d));
});
