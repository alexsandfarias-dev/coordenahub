import { describe, expect, it } from "vitest";
import { criarSalas, criarTurma, excluirProfessor, excluirSala, mudarSala, salasDasTurmas, excluirTurma, juntar, moverAula, separar, mudarAula, salvarDisciplina } from "./acoes";
import { csvDisciplinas, csvProfessores, csvQuadro, importarDisciplinas, importarProfessores, lerBackup, lerCsv } from "./arquivos";
import { acrescentar, ehExemplo, exemplo, foraDosDados, inicial, vazio } from "./exemplo";
import { LIMITE_TURNO, analisar, candidatos, limiteDe, chave, aprovar, codigoTurma, horasSemana, nomeSala, planejar } from "./regras";
import { SEM_FILTRO, agrupar, filtrarAulas, horasNaCarga, resumir } from "./relatorio";
import { aplicar, diferenca, intacta, vazia } from "./diferenca";
import type { Dados } from "./tipos";

function base(): Dados {
  let d: Dados = {
    ...vazio(),
    cursos: [{ id: "c", sigla: "ADS", nome: "Análise", periodos: 5 }],
    disciplinas: ["Inglês", "Algoritmos"].map((nome, i) => ({ id: `d${i}`, cursoId: "c", periodo: 1, nome, ch: 66, modalidade: "PRE" as const, matriz: "" })),
    professores: [
      { id: "p", nome: "Ana", limite: 6, disponibilidade: ["N1", "N2"], maxDias: null, umTurno: false, disciplinas: ["Inglês"] },
      { id: "q", nome: "Bia", limite: null, disponibilidade: [], maxDias: null, umTurno: false, disciplinas: ["Algoritmo"] },
    ],
  };
  d = criarTurma(d, { cursoId: "c", periodo: 1, turno: "N", matriz: "" }).dados;
  return criarTurma(d, { cursoId: "c", periodo: 1, turno: "N", matriz: "" }).dados;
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
    const r = planejar(d, () => true);
    expect(r).toMatchObject({ feitas: 3, semNinguem: 0, propostas: [] });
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
    d = salvarDisciplina(d, { id: "d9", cursoId: "c", periodo: 1, nome: "Nova", ch: 66, modalidade: "PRE", matriz: "" });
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

describe("turmas juntas e carga", () => {
  function juntas() {
    let d = base();
    d = mudarAula(d, id(d, 0, "d0"), { professorId: "p", dia: 1 });
    return juntar(d, id(d, 1, "d0"), id(d, 0, "d0"));
  }
  it("contam uma vez, sem conflito, e seguem a principal", () => {
    let d = juntas();
    expect(textos(d)).toEqual([]);
    expect(analisar(d).cargas.get("p")!.horas).toBe(3);
    d = moverAula(d, id(d, 1, "d0"), 2); // mover a que segue move as duas
    expect(analisar(d).aulas.filter((a) => a.disc.id === "d0").map((a) => a.aula.dia)).toEqual([2, 2]);
  });
  it("o dia ocupado em qualquer das turmas não é oferecido", () => {
    let d = juntas();
    d = mudarAula(d, id(d, 1, "d1"), { dia: 2 });
    const an = analisar(d);
    expect(candidatos(d, an, an.porId.get(id(d, 0, "d0"))!)[0].dias[1].estado).toBe("turma");
  });
  it("excluir a turma principal passa professor e dia para a outra", () => {
    let d = juntas();
    d = excluirTurma(d, d.turmas[0].id);
    expect(d.aulas.find((a) => a.disciplinaId === "d0")).toMatchObject({ professorId: "p", dia: 1, juntoDe: null });
  });
  it("separar devolve uma aula em branco", () => {
    let d = juntas();
    d = separar(d, id(d, 1, "d0"));
    expect(d.aulas.find((a) => a.id === id(d, 1, "d0"))).toMatchObject({ professorId: null, dia: null, juntoDe: null });
  });
  it("modalidade desmarcada não soma horas", () => expect(analisar({ ...juntas(), contam: ["EXT"] }).cargas.get("p")!.horas).toBe(0));
  it("abre os dados guardados pela versão 0.1", () => {
    const { contam: _, ...atual } = exemplo();
    const velho = { ...atual, versao: 1 };
    const d = lerBackup(JSON.stringify({ ...velho, aulas: velho.aulas.map(({ juntoDe: __, ...a }) => a) }));
    expect(d.contam).toEqual(["PRE", "EXT", "EST", "TCC"]);
    expect(d.aulas.every((a) => a.juntoDe === null)).toBe(true);
  });
});

it("abre com professores e turmas reais, sem nada distribuído", () => {
  const d = inicial(), an = analisar(d);
  expect([d.professores.length, d.turmas.length, an.aulas.filter((a) => a.prof).length, an.conflitos.length]).toEqual([51, 60, 0, 0]);
  expect(new Set(d.turmas.map((t) => codigoTurma(d, t))).size).toBe(60);
  expect(d.professores.every((p) => p.limite === null && !p.disponibilidade.length)).toBe(true); // o repositório é público
  expect([ehExemplo(d), ehExemplo(exemplo())]).toEqual([false, true]);
});

it("converte dados da 0.2: TCC vira modalidade, EAD sai da carga e as escolhas ficam", () => {
  const novo = inicial();
  const velho = { ...novo, versao: 1, contam: ["PRE", "EAD", "EST"], disciplinas: novo.disciplinas.map((x) => (x.modalidade === "TCC" ? { ...x, modalidade: "PRE" } : x)) };
  const d = lerBackup(JSON.stringify(velho));
  expect(d.contam).toEqual(["PRE", "EST", "TCC"]);
  expect(d.disciplinas).toEqual(novo.disciplinas);
  expect(d.disciplinas.filter((x) => x.modalidade === "TCC")).toHaveLength(6);
  // TCC desmarcado depois da conversão continua desmarcado ao recarregar.
  expect(lerBackup(JSON.stringify({ ...d, contam: ["PRE"] })).contam).toEqual(["PRE"]);
});

describe("relatórios", () => {
  const d = exemplo(), an = analisar(d);
  it("combina filtros de professor, disciplina e curso", () => {
    const alvo = an.aulas.find((a) => a.prof && a.aula.dia)!;
    const l = filtrarAulas(an.aulas, { ...SEM_FILTRO, professor: alvo.prof!.id, disciplina: chave(alvo.disc.nome), curso: alvo.turma.cursoId, turno: alvo.turma.turno });
    expect(l).toContain(alvo);
    expect(l.every((a) => a.prof === alvo.prof && chave(a.disc.nome) === chave(alvo.disc.nome) && a.turma.cursoId === alvo.turma.cursoId)).toBe(true);
    const n = (situacao: "com" | "sem") => filtrarAulas(an.aulas, { ...SEM_FILTRO, situacao }).length;
    expect(n("com") + n("sem")).toBe(an.aulas.length);
  });
  it("agrupar não perde nem repete aulas, e as horas batem com a carga", () => {
    for (const por of ["professor", "disciplina", "turma"] as const) expect(agrupar(an.aulas, por).flatMap((g) => g.aulas)).toHaveLength(an.aulas.length);
    const g = agrupar(an.aulas, "professor");
    expect(g.at(-1)!.pendente).toBe(true);
    for (const x of g.slice(0, -1)) expect(horasNaCarga(d, x.aulas)).toBe(an.cargas.get(x.id)!.horas);
  });
  it("o resumo soma todas as aulas", () => expect(resumir(d, an.aulas).reduce((s, l) => s + l.aulas, 0)).toBe(an.aulas.length));
});

describe("proteção dos dados", () => {
  it("planilha só com o nome não apaga o cadastro", () => {
    const d = base(), depois = importarProfessores(d, "nome;limite\nAna;\nBia;8\nNovo;").dados;
    expect(depois.professores[0]).toEqual(d.professores[0]);
    expect(depois.professores[1]).toEqual({ ...d.professores[1], limite: 8 });
    expect(depois.professores).toHaveLength(3);
  });
  it("disciplina sem a coluna modalidade mantém a que tinha", () => {
    const d = inicial(), ead = d.disciplinas.find((x) => x.modalidade === "EAD")!;
    const csv = `curso;periodo;disciplina;ch\nADS;${ead.periodo};${ead.nome};90`;
    expect(importarDisciplinas(d, csv).dados.disciplinas.find((x) => x.id === ead.id)).toEqual({ ...ead, ch: 90 });
  });
  it("devolve um professor que falta sem mexer nas aulas", () => {
    let d = inicial();
    const eu = d.professores[3];
    d = { ...mudarAula(d, d.aulas[0].id, { professorId: "r0", dia: 1 }), professores: d.professores.filter((p) => p !== eu) };
    expect(foraDosDados(d)).toEqual([{ nome: eu.nome, disciplinas: eu.disciplinas, dispensado: false }]);
    const r = acrescentar(d, foraDosDados(d));
    expect(r.professores.at(-1)).toMatchObject({ nome: eu.nome, disciplinas: eu.disciplinas });
    expect(r.aulas).toEqual(d.aulas);
    expect(foraDosDados(excluirProfessor(r, r.professores.at(-1)!.id))[0].dispensado).toBe(true);
  });
});

describe("carga máxima", () => {
  const d = inicial(), presenciais = (t: "M" | "N", n: number) => analisar(d).aulas.filter((a) => a.disc.modalidade === "PRE" && a.turma.turno === t).slice(0, n).map((a) => a.aula.id), prof = d.professores[0].id;
  const com = (ids: string[], limite: number | null = null) => ({ ...d, professores: d.professores.map((p) => (p.id === prof ? { ...p, limite } : p)), aulas: d.aulas.map((a) => (ids.includes(a.id) ? { ...a, professorId: prof } : a)) });
  const textos = (x: Dados) => analisar(x).conflitos.map((c) => c.texto.replace(/^.* está/, "está"));
  it("presencial, estágio e TCC valem 3 h; extensão, 4 h, qualquer que seja a carga da disciplina", () => {
    for (const [m, h] of [["PRE", 3], ["EST", 3], ["TCC", 3], ["EXT", 4]] as const) expect([...new Set(analisar(d).aulas.filter((a) => a.disc.modalidade === m).map((a) => a.horas))]).toEqual([h]);
  });
  it("cinco aulas de manhã e cinco à noite cabem; a sexta de um turno não", () => {
    const cheio = com([...presenciais("M", 5), ...presenciais("N", 5)]);
    expect([textos(cheio), analisar(cheio).cargas.get(prof)!.porTurno]).toEqual([[], { M: 15, N: 15 }]);
    expect(textos(com(presenciais("N", 6)))).toEqual(["está com 18 h à noite e o máximo por turno é 15 h."]);
    const c = com(presenciais("N", 5)), an = analisar(c), cand = (id: string) => candidatos(c, an, an.porId.get(id)!).find((x) => x.prof.id === prof)!.excesso;
    expect([cand(presenciais("N", 6)[5]), cand(presenciais("M", 1)[0])]).toEqual(["18 h à noite, acima do máximo de 15 h por turno", ""]);
  });
  it("a ficha só reduz o limite geral", () => {
    expect(textos(com(presenciais("M", 5), 12))).toEqual(["está com 15 h e o limite é 12 h."]);
    expect([limiteDe({ limite: null }), limiteDe({ limite: 45 }), limiteDe({ limite: 12 })]).toEqual([30, 30, 12]);
  });
});

describe("preenchimento com os dados reais", () => {
  const d = inicial(), r = planejar(d, () => true), an = analisar(r.dados);
  it("respeita 15 h por turno e 30 h por semana e não cria conflito, nem com todas as propostas", () => {
    const tudo = analisar(aprovar(r.dados, r.propostas));
    expect([an.conflitos.length, tudo.conflitos.length]).toEqual([0, 0]);
    for (const c of tudo.cargas.values()) { expect(Math.max(c.porTurno.M, c.porTurno.N)).toBeLessThanOrEqual(LIMITE_TURNO); expect(c.porTurno.M + c.porTurno.N).toBe(c.horas); }
    expect(r.feitas + r.propostas.length + r.semNinguem).toBe(319);
    expect(r.propostas.length).toBeGreaterThan(0);
  });
  it("aprovar só uma parte das propostas também não cria conflito", () => expect(analisar(aprovar(r.dados, r.propostas.filter((_, i) => i % 3 === 0))).conflitos).toEqual([]));
  it("direto, só usa quem leciona a disciplina", () => {
    for (const a of an.aulas) if (a.prof) expect(a.prof.disciplinas.map(chave)).toContain(chave(a.disc.nome));
  });
});

describe("diferença entre estados", () => {
  const a = inicial();
  const b = moverAula(mudarAula({ ...excluirTurma(a, a.turmas[0].id), contam: ["PRE"] }, a.aulas[40].id, { professorId: "r1" }), a.aulas[41].id, 3);
  const ordenado = (d: Dados) => JSON.stringify({ ...d, turmas: [...d.turmas].sort((x, y) => x.id.localeCompare(y.id)), aulas: [...d.aulas].sort((x, y) => x.id.localeCompare(y.id)) });
  it("ida e volta chegam ao mesmo estado", () => {
    expect(aplicar(a, diferenca(a, b))).toEqual(b);
    expect(ordenado(aplicar(b, diferenca(b, a)))).toBe(ordenado(a));
    expect(vazia(diferenca(a, structuredClone(a)))).toBe(true);
  });
  it("percebe quando outra pessoa mexeu no mesmo item, e só nele", () => {
    const m = diferenca(a, b);
    expect(intacta(b, m)).toBe(true);
    expect(intacta(mudarAula(b, a.aulas[100].id, { dia: 5 }), m)).toBe(true);
    expect(intacta(mudarAula(b, a.aulas[40].id, { professorId: "r2" }), m)).toBe(false);
  });
});

describe("regras do professor", () => {
  const com = (m: object, dias: (number | null)[]) => { const d = inicial(), p = { ...d.professores[0], ...m };
    const escolhidas = [d.turmas.find((t) => t.turno === "M")!, ...d.turmas.filter((t) => t.turno === "N").slice(0, 2)].map((t) => d.aulas.find((a) => a.turmaId === t.id)!.id);
    return { p, ids: escolhidas, d: { ...d, professores: [p, ...d.professores.slice(1)], aulas: d.aulas.map((a) => { const i = escolhidas.indexOf(a.id); return i >= 0 && dias[i] ? { ...a, professorId: p.id, dia: dias[i]! } : a; }) } }; };
  it("manhã e noite no mesmo dia", () => {
    expect(analisar(com({}, [2, 2]).d).conflitos).toHaveLength(0);
    const x = com({ umTurno: true }, [2]), an = analisar(x.d);
    expect(analisar(com({ umTurno: true }, [2, 2]).d).conflitos).toHaveLength(1);
    expect(candidatos(x.d, an, an.porId.get(x.ids[1])!).find((c) => c.prof.id === x.p.id)!.dias.map((k) => k.estado === "livre")).toEqual([true, false, true, true, true, true]);
  });
  it("máximo de dias", () => {
    const x = com({ maxDias: 2 }, [1, 3]), an = analisar(x.d);
    expect(an.conflitos).toHaveLength(0);
    expect(candidatos(x.d, an, an.porId.get(x.ids[2])!).find((c) => c.prof.id === x.p.id)!.dias.filter((k) => k.estado === "livre").map((k) => k.n)).toEqual([1]);
    expect(analisar(com({ maxDias: 2 }, [1, 3, 4]).d).conflitos).toHaveLength(1);
  });
  it("o preenchimento respeita as duas e a planilha leva e traz", () => {
    const d = inicial(), r = { ...d, professores: d.professores.map((p) => ({ ...p, maxDias: 2, umTurno: true })) }, p = planejar(r, () => true);
    expect(p.feitas).toBeGreaterThan(50);
    expect(analisar(p.dados).conflitos).toHaveLength(0);
    expect(importarProfessores(d, csvProfessores(r)).dados.professores).toEqual(r.professores);
  });
});

describe("salas", () => {
  const d = salasDasTurmas(criarSalas(base(), "Sala 204\n\n Lab  1\n204"), {});
  const [t1, t2] = d.turmas, s = d.salas.find((x) => x.nome === "204")!, lab = d.salas.find((x) => x.nome === "Lab 1")!;
  const aula = (t: string) => d.aulas.find((a) => a.turmaId === t)!.id;
  const x = salasDasTurmas({ ...d, aulas: d.aulas.map((a) => (a.id === aula(t1.id) ? { ...a, dia: 3 } : a)) }, { [t1.id]: s.id, [t2.id]: s.id });
  it("cadastra uma por linha, sem repetir", () => expect(d.salas.map(nomeSala).sort()).toEqual(["Lab 1", "Sala 204"]));
  it("duas turmas na mesma sala e dia é conflito, e o dia ocupado não é oferecido", () => {
    const an = analisar(x), alvo = an.porId.get(aula(t2.id))!;
    expect(an.conflitos).toHaveLength(0);
    expect(candidatos(x, an, alvo).find((c) => c.prof.nome === "Bia")!.dias.filter((k) => k.estado !== "livre").map((k) => k.n)).toEqual([3]);
    const y = moverAula(x, alvo.aula.id, 3);
    expect(analisar(y).conflitos.map((c) => c.texto)).toEqual(["Sala 204 tem 2 turmas na quarta à noite."]);
    expect(analisar(mudarSala(y, alvo.aula.id, lab.id)).conflitos).toHaveLength(0);
  });
  it("EAD não ocupa a sala da turma", () => {
    const y = { ...x, disciplinas: x.disciplinas.map((k) => ({ ...k, modalidade: "EAD" as const })) };
    expect(analisar(x).aulas.every((a) => a.sala)).toBe(true);
    expect(analisar(y).aulas.some((a) => a.sala)).toBe(false);
  });
  it("excluir a sala solta quem a usa e o backup traz tudo de volta", () => {
    expect(excluirSala(x, s.id).turmas.every((t) => t.salaId === null)).toBe(true);
    expect(lerBackup(JSON.stringify(x))).toEqual(x);
  });
});
