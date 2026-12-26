import { expect, test } from "vitest";
import { haQuanto } from "./quando";
test("há quanto tempo", () => {
  const agora = new Date(2026, 11, 26, 1, 30), ha = (min: number) => haQuanto(new Date(agora.getTime() - min * 60000).toISOString(), agora);
  expect([ha(0), ha(1), ha(59), ha(60), ha(85), ha(120), ha(60 * 26), ha(60 * 24 * 3), ha(60 * 24 * 10), ha(-3)]).toEqual(["agora", "há 1 minuto", "há 59 minutos", "há 1 hora", "há 1 hora", "ontem", "há 2 dias", "há 3 dias", "em 16/12", "agora"]);
});
