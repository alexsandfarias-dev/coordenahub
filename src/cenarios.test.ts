import { describe, expect, it } from "vitest";
import { juntar, mudarAula, passarPara } from "./acoes";
import { MODOS, aConfirmar, capacidade, confirmar, gerarCenario, medirCenario } from "./cenarios";
import { inicial } from "./testes/base";
import { indicadores } from "./indicadores";
import { LIMITE_TURNO, analisar } from "./regras";
import { abrirEspaco } from "./resolver";
import { SEMANA_TODA, type Dados } from "./tipos";

const d = inicial(), tudo = { escopo: () => true, manter: false };
const mudou = (a: Dados, b: Dados) => b.aulas.filter((x, i) => x.professorId !== a.aulas[i].professorId || x.dia !== a.aulas[i].dia);
const [cheia, igual] = (["cheia", "equilibrada"] as const).map((m) => gerarCenario(d, m, tudo));

describe("cenários", () => {
  it.each(MODOS.map((m) => m.id))("%s: toda aula tem professor e dia, sem conflito nem carga acima do limite", (m) => {
    const r = gerarCenario(d, m, tudo), an = analisar(r);
    expect(medirCenario(r)).toMatchObject({ com: 319, total: 319, semDia: 0, conflitos: 0 });
    for (const c of an.cargas.values()) expect(Math.max(c.porTurno.M, c.porTurno.N)).toBeLessThanOrEqual(LIMITE_TURNO);
    expect(r.aulas.some((a) => a.dia === 6)).toBe(false);
  }, 20000);
  it("os mesmos dados dão o mesmo resultado", () => expect(gerarCenario(d, "equilibrada", tudo).aulas).toEqual(igual.aulas), 20000);
  it("a cheia concentra e a equilibrada divide", () => {
    const a = medirCenario(cheia), b = medirCenario(igual), c = capacidade(d);
    expect(a.cheios).toBeGreaterThan(20);
    expect(a.cheios).toBeLessThanOrEqual(c.demanda / 27);
    expect(b.semAula).toBe(0);
    expect(b.maior - b.menor).toBeLessThanOrEqual(9);
    expect(b.maior - b.menor).toBeLessThan(a.maior - a.menor);
  });
  it("com pouca disponibilidade, respeita os dias, o máximo de dias e o turno único", () => {
    const x = { ...d, professores: d.professores.map((p, i) => ({ ...p, disponibilidade: SEMANA_TODA.filter((_, k) => (k * 7 + i * 3) % 5 > 1), maxDias: i % 6 ? null : 3, umTurno: i % 7 === 0 })) };
    const r = medirCenario(gerarCenario(x, "equilibrada", tudo));
    expect(r.conflitos).toBe(0);
    expect(r.com).toBeGreaterThanOrEqual(317);
  }, 20000);
  it("quando não há como, deixa sem professor em vez de criar conflito", () => {
    const x = { ...d, professores: d.professores.slice(0, 12) }, r = medirCenario(gerarCenario(x, "cheia", tudo));
    expect(r.conflitos).toBe(0);
    expect(r.com).toBeLessThan(319);
    expect(gerarCenario({ ...d, professores: [] }, "cheia", tudo).aulas).toEqual(d.aulas);
  }, 30000);
  it("manter não toca no que já tem professor, e o escopo limita o resto", () => {
    const furos = { ...igual, aulas: igual.aulas.map((a, i) => (i % 20 ? a : { ...a, professorId: null, dia: null })) }, r = gerarCenario(furos, "equilibrada", { ...tudo, manter: true });
    expect(mudou(furos, r).every((a) => !furos.aulas.find((x) => x.id === a.id)!.professorId)).toBe(true);
    expect(medirCenario(r)).toMatchObject({ com: 319, conflitos: 0 });
    const ads = analisar(gerarCenario(d, "cheia", { manter: false, escopo: (a) => a.turma.cursoId === "ads" })).aulas;
    expect(ads.every((a) => !!a.prof === (a.turma.cursoId === "ads"))).toBe(true);
  }, 30000);
  it("completar e corrigir resolve conflitos mudando pouco, e nada muda se está tudo certo", () => {
    const x = { ...igual, professores: igual.professores.map((p, i) => (i % 5 ? p : { ...p, disponibilidade: SEMANA_TODA.filter((_, k) => k % 5 !== 1) })) }, antes = medirCenario(x).conflitos, r = gerarCenario(x, "completa", tudo);
    expect(antes).toBeGreaterThan(8);
    expect(medirCenario(r)).toMatchObject({ com: 319, conflitos: 0 });
    expect(mudou(x, r).length).toBeLessThan(antes * 3);
    expect(mudou(igual, gerarCenario(igual, "completa", tudo))).toHaveLength(0);
  }, 30000);
  it("turmas juntas e salas também ficam sem conflito", () => {
    const an = analisar(d), a = an.aulas.find((x) => x.codigo === "ENGS261N01" && x.disc.modalidade === "PRE")!, b = an.aulas.find((x) => x.codigo === "ENGS261N02" && x.disc.id === a.disc.id)!;
    let x = juntar(d, a.aula.id, b.aula.id);
    x = { ...x, salas: [1, 2, 3].map((i) => ({ id: `s${i}`, nome: String(i) })), turmas: x.turmas.map((t, i) => (i < 6 ? { ...t, salaId: `s${(i % 3) + 1}` } : t)) };
    expect(medirCenario(gerarCenario(x, "equilibrada", tudo))).toMatchObject({ com: 319, conflitos: 0 });
  }, 20000);
});

describe("confirmar e remanejar", () => {
  const an = analisar(igual), l = aConfirmar(an.aulas);
  it("lista só quem recebeu disciplina fora do cadastro, e confirmar esvazia a lista", () => {
    expect(l.reduce((n, x) => n + x.aulas.length, 0)).toBe(69);
    expect(aConfirmar(analisar(confirmar(igual, l)).aulas)).toHaveLength(0);
    expect(aConfirmar(analisar(confirmar(igual, [l[0]])).aulas)).toHaveLength(l.length - 1);
  });
  it("passar para outro professor não cria conflito e põe a disciplina no cadastro dele", () => {
    let passou = 0;
    for (const x of l.slice(0, 10)) for (const p of igual.professores.slice(0, 8)) {
      if (p.id === x.professor.id) continue;
      const r = passarPara(igual, x.aulas.map((a) => a.aula.id), p.id); passou += r.passaram;
      expect(analisar(r.dados).conflitos).toHaveLength(0);
      if (r.passaram) expect(aConfirmar(analisar(r.dados).aulas).some((y) => y.nome === x.nome && y.professor.id === p.id)).toBe(false);
    }
    expect(passou).toBeGreaterThan(5);
  });
  it("abrir espaço encaixa a aula sem criar conflito", () => {
    const a = an.aulas.find((x) => x.disc.modalidade === "PRE" && x.prof)!, vazia = mudarAula(igual, a.aula.id, { professorId: null, dia: null });
    const outros = igual.professores.filter((p) => { const c = an.cargas.get(p.id)!; return p.id !== a.prof!.id && c.porTurno[a.turma.turno] >= 9 && c.porTurno[a.turma.turno] <= 12; });
    const r = outros.slice(0, 6).flatMap((p) => abrirEspaco(vazia, a.aula.id, p.id) ?? []);
    expect(r.length).toBeGreaterThan(0);
    for (const x of r) { expect(analisar(x.dados).conflitos).toHaveLength(0); expect(x.dados.aulas.every((y) => y.professorId)).toBe(true); }
  }, 60000);
  it("os indicadores fecham com os totais", () => {
    const i = indicadores(igual, an.aulas);
    expect(i.dadas).toBe(840);
    expect(i.faixas.reduce((a, b) => a + b)).toBe(51);
    expect(i.dias.flatMap((t) => t.n).reduce((a, b) => a + b)).toBe(an.aulas.filter((a) => a.disc.modalidade !== "EAD").length);
    expect(i.risco.filter((r) => !r.professor)).toHaveLength(29);
  });
});
