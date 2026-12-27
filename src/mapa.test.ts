import { describe, expect, it } from "vitest";
import { mudarAula } from "./acoes";
import { inicial } from "./testes/base";
import { montarMapa, planilhaDoMapa, planilhaDosHorarios } from "./mapa";
import { assinatura, quadroDe, textoDoQuadro } from "./quadro";
import { analisar, planejar } from "./regras";
import { colunaDe, gerarXlsx } from "./xlsxSaida";

const d = planejar(inicial(), () => true).dados, an = analisar(d), folhas = montarMapa(d, an.aulas);
describe("mapa de turmas", () => {
  it("cada aula aparece uma vez, na turma, no turno e no dia dela", () => {
    expect(folhas.flatMap((f) => f.linhas.flatMap((l) => [...l.dias.flat(), ...l.semDia])).map((a) => a.aula.id).sort()).toEqual(d.aulas.map((a) => a.id).sort());
    expect(new Set(folhas.flatMap((f) => f.linhas.map((l) => l.turma.id))).size).toBe(d.turmas.length);
    for (const f of folhas) for (const l of f.linhas) { expect(`${l.turma.cursoId}-${l.turma.turno}`).toBe(f.id); l.dias.forEach((c, i) => c.forEach((a) => expect(a.aula.dia).toBe(i + 1))); }
  });
  it("planilha com uma aba por folha e nomes únicos", () => {
    const abas = planilhaDoMapa(d, folhas);
    expect(abas).toHaveLength(folhas.length);
    for (const a of abas) for (const l of a.linhas.slice(1)) expect(l).toHaveLength(a.larguras.length);
    const b = gerarXlsx([...abas, { ...abas[0], linhas: [[{ t: 'a<b & "c"\u0001', e: "titulo" }]] }]), t = new TextDecoder().decode(b);
    expect([b[0], b[1], t.includes("a&lt;b &amp; &quot;c&quot;<"), t.includes(`name="${abas[0].nome} 2"`)]).toEqual([80, 75, true, true]);
    const [h] = planilhaDosHorarios(d, d.professores.flatMap((p) => quadroDe(d, an, p.id) ?? []));
    for (const l of h.linhas.slice(1)) expect(l).toHaveLength(h.larguras.length);
    expect([0, 25, 26, 51, 52].map(colunaDe)).toEqual(["A", "Z", "AA", "AZ", "BA"]);
  });
});
describe("quadro do professor", () => {
  const id = d.aulas.find((a) => a.professorId && a.dia)!.professorId!, q = quadroDe(d, an, id)!;
  it("traz todas as aulas dele e só elas", () => {
    expect(q.turnos.flatMap((t) => t.dias.flat()).length + q.semDia.length).toBe(an.cargas.get(id)!.aulas.length);
    const t = textoDoQuadro(q, true);
    for (const a of an.cargas.get(id)!.aulas) expect(t).toContain(`${a.disc.nome} (${a.codigo}`);
    expect([t.includes("ainda pode mudar"), textoDoQuadro(q, false).includes("ainda pode mudar")]).toEqual([true, false]);
    expect(quadroDe({ ...d, professores: [...d.professores, { ...d.professores[0], id: "novo" }] }, an, "novo")).toBeNull();
  });
  it("percebe quando o horário muda", () => {
    const outro = mudarAula(d, an.cargas.get(id)!.aulas.find((a) => a.aula.dia)!.aula.id, { dia: 6 });
    expect(assinatura(quadroDe(structuredClone(d), an, id)!)).toBe(assinatura(q));
    expect(assinatura(quadroDe(outro, analisar(outro), id)!)).not.toBe(assinatura(q));
  });
});
