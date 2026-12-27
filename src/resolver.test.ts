import { expect, test } from "vitest";
import { mudarAula } from "./acoes";
import { inicial } from "./exemplo";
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
