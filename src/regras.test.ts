import { describe, expect, it } from "vitest";
import { criarTurma, excluirProfessor, moverAula, mudarAula, salvarDisciplina } from "./acoes";
import { csvDisciplinas, csvProfessores, csvQuadro, importarDisciplinas, importarProfessores, lerBackup, lerCsv } from "./arquivos";
import { exemplo, vazio } from "./exemplo";
import { analisar, candidatos, chave, codigoTurma, horasSemana, preencher } from "./regras";
import type { Dados } from "./tipos";

function base(): Dados {
  let d: Dados = {
    ...vazio(),
    cursos: [{ id: "c", sigla: "ADS", nome: "Análise", periodos: 5 }],
    disciplinas: ["Inglês", "Algoritmos"].map((nome, i) => ({ id: `d${i}`, cursoId: "c", periodo: 1, nome, ch: 66, modalidade: "PRE" as const })),
    professores: [
      { id: "p", nome: "Ana", limite: 6, disponibilidade: ["N1", "N2"], disciplinas: ["Inglês"] },
      { id: "q", nome: "Bia", limite: null, disponibilidade: [], disciplinas: ["Algoritmo"] },
    ],
  };
  d = criarTurma(d, { cursoId: "c", periodo: 1, turno: "N" }).dados;
  return criarTurma(d, { cursoId: "c", periodo: 1, turno: "N" }).dados;
}
const id = (d: Dados, turma: number, disc: string) => d.aulas.find((a) => a.turmaId === d.turmas[turma].id && a.disciplinaId === disc)!.id;
const textos = (d: Dados) => analisar(d).conflitos.map((c) => c.texto);

describe("regras", () => {
  it("converte carga total em horas por semana", () => expect([66, 88, 40, 100].map(horasSemana)).toEqual([3, 4, 2, 4.5]));
  it("compara nomes de disciplina", () => {
    expect(chave("Modelagem e Projetos de Bancos de Dados")).toBe(chave("Modelagem e Projeto de Banco de Dados"));
    expect(chave("Banco de Dados I")).not.toBe(chave("Banco de Dados II"));
  });
  it("monta o código da turma pela entrada", () => {
    const d = base();
    expect(codigoTurma(d, d.turmas[1])).toBe("ADS271N02");
    expect(codigoTurma(d, { ...d.turmas[0], periodo: 2 })).toBe("ADS262N01");
    expect(codigoTurma(d, { ...d.turmas[0], periodo: 3 })).toBe("ADS261N01");
  });
  it("acusa professor em duas turmas no mesmo horário", () => {
    let d = base();
    d = mudarAula(d, id(d, 0, "d0"), { professorId: "p", dia: 1 });
    expect(textos(d)).toEqual([]);
    d = mudarAula(d, id(d, 1, "d0"), { professorId: "p", dia: 1 });
    expect(textos(d)).toEqual(["Ana está em 2 turmas na segunda à noite."]);
  });
  it("acusa turma com duas disciplinas, indisponibilidade e limite", () => {
    let d = base();
    d = mudarAula(mudarAula(d, id(d, 0, "d0"), { dia: 3 }), id(d, 0, "d1"), { dia: 3 });
    expect(textos(d)).toEqual(["ADS271N01 tem 2 disciplinas na quarta."]);
    d = mudarAula(base(), id(base(), 0, "d0"), {});
    d = mudarAula(d, id(d, 0, "d0"), { professorId: "p", dia: 5 });
    expect(textos(d)).toEqual(["Ana não pode na sexta à noite."]);
    for (const [t, x] of [[0, "d0"], [0, "d1"], [1, "d0"]] as const) d = mudarAula(d, id(d, t, x), { professorId: "p", dia: null });
    expect(textos(d)).toEqual(["Ana está com 9 h e o limite é 6 h."]);
  });
  it("põe primeiro quem leciona a disciplina", () => {
    const d = base(), an = analisar(d), c = candidatos(d, an, an.porId.get(id(d, 0, "d1"))!);
    expect(c[0].prof.id).toBe("q");
    expect(c[1].dias[4].estado).toBe("indisponivel");
  });
  it("completa sem criar conflito e sem mexer no que foi decidido", () => {
    let d = base();
    d = mudarAula(d, id(d, 0, "d0"), { professorId: "p", dia: 2 });
    const r = preencher(d, () => true);
    expect(r).toMatchObject({ feitas: 3, restantes: 0 });
    expect(textos(r.dados)).toEqual([]);
    expect(r.dados.aulas.find((a) => a.id === id(d, 0, "d0"))!.dia).toBe(2);
  });
});

describe("alterações", () => {
  it("mover para dia ocupado troca as duas", () => {
    let d = base();
    d = moverAula(moverAula(d, id(d, 0, "d0"), 1), id(d, 0, "d1"), 2);
    d = moverAula(d, id(d, 0, "d0"), 2);
    expect(d.aulas.filter((a) => a.turmaId === d.turmas[0].id).map((a) => a.dia)).toEqual([2, 1]);
  });
  it("disciplina nova entra nas turmas do período; excluir professor libera as aulas", () => {
    let d = base();
    d = salvarDisciplina(d, { id: "d9", cursoId: "c", periodo: 1, nome: "Nova", ch: 66, modalidade: "PRE" });
    expect(d.aulas).toHaveLength(6);
    d = salvarDisciplina(d, { ...d.disciplinas[2], periodo: 2 });
    expect(d.aulas).toHaveLength(4);
    d = excluirProfessor(mudarAula(d, d.aulas[0].id, { professorId: "p" }), "p");
    expect(d.aulas[0].professorId).toBeNull();
  });
});

describe("arquivos", () => {
  it("backup volta idêntico e arquivo estranho é recusado", () => {
    const d = exemplo();
    expect(lerBackup(JSON.stringify(d))).toEqual(d);
    for (const ruim of ["oi", "{}", JSON.stringify({ ...d, aulas: [{ id: "x" }] })]) expect(() => lerBackup(ruim)).toThrow();
  });
  it("exporta e reimporta professores e disciplinas sem duplicar", () => {
    const d = exemplo();
    expect(importarProfessores(d, csvProfessores(d)).dados).toEqual(d);
    expect(importarDisciplinas(d, csvDisciplinas(d)).dados).toEqual(d);
  });
  it("aponta a linha com erro e não importa pela metade", () => {
    expect(() => importarProfessores(base(), "nome;disponibilidade\nZé;domingo")).toThrow(/Linha 2/);
    expect(() => importarDisciplinas(base(), "curso;periodo;disciplina;ch\nXYZ;1;A;66")).toThrow(/XYZ/);
    expect(() => importarDisciplinas(base(), "a;b\n1;2")).toThrow(/coluna/);
  });
  it("lê aspas e neutraliza fórmulas", () => {
    expect(lerCsv('a;b\n"x;""y""";2')).toEqual([["a", "b"], ['x;"y"', "2"]]);
    let d = base();
    d = { ...d, professores: [{ ...d.professores[0], nome: "=1+1" }] };
    d = mudarAula(d, d.aulas[0].id, { professorId: "p" });
    expect(csvQuadro(d)).toContain(";'=1+1;");
  });
  it("o exemplo abre com trabalho em andamento", () => {
    const an = analisar(exemplo());
    const com = an.aulas.filter((a) => a.prof).length;
    expect(an.conflitos.length).toBeGreaterThan(0);
    expect(com).toBeLessThan(an.aulas.length);
  });
});
