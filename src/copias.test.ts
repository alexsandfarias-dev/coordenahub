import { expect, test } from "vitest";
import { faltaHoje, sobrando, type Copia } from "./copias";
const c = (id: string, motivo: Copia["motivo"] = "dia"): Copia => ({ id, motivo, com: 0, aulas: 1, professores: 1 });
test("guarda as 10 mais recentes por dia e as 5 antes de substituir", () => {
  const dias = Array.from({ length: 13 }, (_, i) => c(`2026-12-${String(i + 10)}T12:00:00.000Z`)), antes = Array.from({ length: 6 }, (_, i) => c(`2026-01-0${i + 1}T12:00:00.000Z`, "antes"));
  expect(sobrando([...antes, ...dias]).sort()).toEqual([antes[0].id, ...dias.slice(0, 3).map((x) => x.id)].sort());
});
test("uma cópia por dia, sem contar as de substituição", () => {
  const agora = new Date(2026, 11, 26, 20), hoje = new Date(2026, 11, 26, 8).toISOString(), ontem = new Date(2026, 11, 25, 23).toISOString();
  expect([faltaHoje([], agora), faltaHoje([c(ontem)], agora), faltaHoje([c(hoje, "antes")], agora), faltaHoje([c(hoje)], agora)]).toEqual([true, true, true, false]);
});
