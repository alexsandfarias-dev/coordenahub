import { describe, expect, it } from "vitest";
import { mudarAula, salvarProfessor } from "./acoes";
import { montar, sessao, type Acesso } from "./banco";
import { aplicar, diferenca } from "./diferenca";
import { vazio } from "./exemplo";
import { inicial } from "./testes/base";
import { bancoDeMemoria, type Mundo } from "./testes/bancoDeMemoria";
import type { Dados } from "./tipos";
import { guardarVersao } from "./versoes";

const PESSOAS: Record<string, Acesso> = Object.fromEntries((["ana:ADMIN", "bia:COORD", "leo:LEITURA"]).map((x) => { const [n, papel] = x.split(":"); const email = `${n}@fametro.edu.br`; return [email, { email, nome: n, papel: papel as Acesso["papel"] }]; }));
function mundo() {
  let m: Mundo = { dados: {}, pessoas: PESSOAS, historico: [] };
  const ouvintes = new Set<() => void>();
  return { ver: () => m, async entra(n: string) {
    const email = `${n}@fametro.edu.br`, controle = { offline: false }, erros: string[] = [];
    const t = { dados: vazio(), espera: 0, erros, controle, saiu: false };
    const s = sessao(bancoDeMemoria(() => m, (x) => { m = x; ouvintes.forEach((f) => f()); }, (f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => email, controle), PESSOAS[email] ?? { email, nome: n }, (e) => { if (e.dados) t.dados = e.dados; if (e.espera !== undefined) t.espera = e.espera; if (e.erro) erros.push(e.erro); }, () => { t.saiu = true; });
    t.dados = await s.iniciar();
    return Object.assign(t, { enviar: s.enviar, faz: (texto: string, novo: Dados) => { const f = diferenca(t.dados, novo); t.dados = novo; return s.enfileirar(texto, f); } });
  } };
}
const prof = (d: Dados, i: number) => d.aulas[i].professorId;

describe("dados na nuvem", () => {
  it("o que sobe é o que volta, com ordem e versões", async () => {
    const w = mundo(), ana = await w.entra("ana"), d = guardarVersao(inicial(), "A");
    await ana.faz("Carregou", d);
    expect(montar(w.ver().dados)).toEqual(d);
    expect((await w.entra("bia")).dados).toEqual(d);
    // O Firestore não aceita lista dentro de lista.
    const dentro = (x: unknown): boolean => (Array.isArray(x) ? x.some(Array.isArray) || x.some(dentro) : !!x && typeof x === "object" && Object.values(x).some(dentro));
    expect(dentro(w.ver().dados)).toBe(false);
    for (const doc of Object.values(w.ver().dados)) expect(JSON.stringify(doc).length).toBeLessThan(300_000); // limite do Firestore: 1 MiB
  });
  it("aulas diferentes ao mesmo tempo: as duas valem", async () => {
    const w = mundo(), ana = await w.entra("ana"); await ana.faz("Carregou", inicial());
    const bia = await w.entra("bia"), [p, q] = ana.dados.professores, d = ana.dados;
    await Promise.all([ana.faz("a", mudarAula(d, d.aulas[0].id, { professorId: p.id })), bia.faz("b", mudarAula(bia.dados, d.aulas[1].id, { professorId: q.id }))]);
    for (const x of [ana, bia]) expect([prof(x.dados, 0), prof(x.dados, 1), x.erros.length]).toEqual([p.id, q.id, 0]);
    expect(w.ver().historico.map((h) => h.quem).sort()).toEqual(["ana", "ana", "bia"]);
  });
  it("a mesma aula: a segunda é recusada e vê a primeira", async () => {
    const w = mundo(), ana = await w.entra("ana"); await ana.faz("Carregou", inicial());
    const bia = await w.entra("bia"), d = ana.dados, [p, q] = d.professores;
    await Promise.all([ana.faz("a", mudarAula(d, d.aulas[0].id, { professorId: p.id })), bia.faz("b", mudarAula(bia.dados, d.aulas[0].id, { professorId: q.id }))]);
    expect([prof(ana.dados, 0), prof(bia.dados, 0), ana.erros.length, bia.erros.length]).toEqual([p.id, p.id, 0, 1]);
  });
  it("sem conexão espera e depois envia em ordem", async () => {
    const w = mundo(), ana = await w.entra("ana"); await ana.faz("Carregou", inicial());
    const id = ana.dados.aulas[0].id, [p, q] = ana.dados.professores;
    ana.controle.offline = true;
    await ana.faz("1", mudarAula(ana.dados, id, { professorId: p.id })); await ana.faz("2", mudarAula(ana.dados, id, { professorId: q.id }));
    expect([ana.espera, prof(montar(w.ver().dados), 0)]).toEqual([2, null]);
    ana.controle.offline = false; await ana.enviar();
    expect([ana.espera, prof(montar(w.ver().dados), 0)]).toEqual([0, q.id]);
  });
  it("professor excluído por outra pessoa: mudar não o ressuscita", async () => {
    const w = mundo(), ana = await w.entra("ana"); await ana.faz("Carregou", inicial());
    const bia = await w.entra("bia"), p = ana.dados.professores[0], d = bia.dados;
    await Promise.all([ana.faz("x", { ...ana.dados, professores: ana.dados.professores.slice(1) }), bia.faz("y", salvarProfessor(d, { ...p, limite: 10 }))]);
    expect([bia.dados.professores.some((x) => x.id === p.id), bia.erros.length]).toEqual([false, 1]);
  });
  it("leitura não grava, quem está fora não vê, e trocar tudo funciona", async () => {
    const w = mundo(), ana = await w.entra("ana"); await ana.faz("Carregou", inicial());
    const leo = await w.entra("leo"); await leo.faz("z", mudarAula(leo.dados, leo.dados.aulas[0].id, { dia: 2 }));
    expect([leo.erros.length, leo.dados.aulas[0].dia]).toEqual([1, null]);
    await expect(w.entra("zeca")).rejects.toMatchObject({ code: "permission-denied" });
    const novo = inicial(); await ana.faz("Recomeçou", novo);
    expect(montar(w.ver().dados)).toEqual(novo);
    expect(aplicar(novo, {})).toEqual(novo);
  });
});
