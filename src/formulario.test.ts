import { describe, expect, it } from "vitest";
import { montar, receberResposta, type Documentos } from "./banco";
import { inicial } from "./testes/base";
import { codigoDaUrl, comResposta, dadosDoProfessor, paraApagar, linkDe, mensagem, novoCodigo, novoConvite, situacoes, type Resposta } from "./formulario";
import { bancoDeMemoria, type Mundo } from "./testes/bancoDeMemoria";
import type { Casa } from "./tipos";

const d = inicial(), p = d.professores[0], DIA = 864e5, daqui = Date.now() + 7 * DIA;
const r = (x: Partial<Resposta> = {}): Resposta => ({ disponibilidade: ["N1", "N3"], disciplinas: [], horas: 12, obs: "", ...x });
const ana = { email: "ana@fametro.edu.br", nome: "Ana" };
function mundo() {
  const itens = Object.fromEntries(d.professores.map((x, i) => [x.id, { ...x, ordem: i }]));
  let m: Mundo = { dados: { professores: { itens } } as unknown as Documentos, pessoas: { [ana.email]: { ...ana, papel: "COORD" }, "leo@fametro.edu.br": { email: "leo@fametro.edu.br", nome: "Leo", papel: "LEITURA" } }, historico: [] };
  const como = (email: string) => bancoDeMemoria(() => m, (x) => { m = x; }, () => () => {}, () => email);
  return { ver: () => m, ana: como(ana.email), leo: como("leo@fametro.edu.br"), fora: como("") };
}

describe("formulário do professor", () => {
  it("código longo, sem repetição, que vai e volta pelo endereço", () => {
    const l = Array.from({ length: 500 }, novoCodigo);
    expect(new Set(l).size).toBe(500);
    expect(codigoDaUrl(new URL(linkDe(l[0], "https://x.github.io/coordenahub/?v=1#painel")).hash)).toBe(l[0]);
    expect(linkDe(l[0], "https://x.github.io/coordenahub/?v=1#painel")).toMatch(/^https:\/\/x\.github\.io\/coordenahub\/#responder=/);
    expect([codigoDaUrl("#responder=curto"), codigoDaUrl("#painel")]).toEqual([null, null]);
  });
  it("o link não leva dados de colegas nem o limite de horas", () => {
    const c = novoConvite(d, { ...p, limite: 17 }, daqui), texto = JSON.stringify(c);
    expect(d.professores.slice(1).some((x) => texto.includes(`"${x.nome}"`) || texto.includes(`"${x.id}"`))).toBe(false);
    expect(Object.keys(c).sort()).toEqual(["disciplinas", "disponibilidade", "enviado", "id", "nome", "opcoes", "prazo", "professorId", "semestre"]);
    expect(c.disciplinas.every((x) => c.opcoes.includes(x))).toBe(true);
  });
  it("ninguém fora da coordenação lê respostas ou cria links; o prazo e o cancelamento fecham o link", async () => {
    const w = mundo(), c = novoConvite(d, p, daqui), velho = novoConvite(d, p, Date.now() - 1);
    await w.ana.salvarConvites([c, velho]);
    for (const b of [w.fora, w.leo]) { await expect(b.salvarConvites([c])).rejects.toMatchObject({ code: "permission-denied" }); await new Promise<void>((ok, nao) => b.observarCorreio(() => nao(new Error("leu")), () => ok())); }
    expect([(await w.fora.convite(c.id))?.nome, await w.fora.convite(velho.id)]).toEqual([p.nome, null]);
    await expect(w.fora.responder(velho.id, r())).rejects.toMatchObject({ code: "permission-denied" });
    await w.ana.excluirConvites([c.id]);
    await expect(w.fora.responder(c.id, r())).rejects.toMatchObject({ code: "permission-denied" });
  });
  it("a resposta entra uma vez só, sem mexer no limite, e uma correção entra de novo", async () => {
    const w = mundo(), c = novoConvite(d, p, daqui), prof = () => montar(w.ver().dados).professores.find((x) => x.id === p.id)!;
    await w.ana.salvarConvites([c]); await w.fora.responder(c.id, r({ disciplinas: [c.opcoes[0]] }));
    expect(prof().disponibilidade).toEqual(p.disponibilidade); // de fora, nada muda no cadastro
    const feitas = [await w.ana.receber(c.id, receberResposta, ana), await w.ana.receber(c.id, receberResposta, ana)];
    expect(feitas).toEqual([p.nome, null]);
    expect(prof()).toMatchObject({ disponibilidade: ["N1", "N3"], disciplinas: [c.opcoes[0]], limite: p.limite, nome: p.nome });
    expect(w.ver().historico).toHaveLength(1);
    await w.fora.responder(c.id, r({ disponibilidade: ["M2"] })); await w.ana.receber(c.id, receberResposta, ana);
    expect(prof().disponibilidade).toEqual(["M2"]);
  });
  it("resposta adulterada não passa", () => {
    const ruim = r({ disponibilidade: ["Z9" as Casa], disciplinas: ["=CMD()", "Inglês", "Inglês"] });
    expect(comResposta({ disponibilidade: ["M1"], disciplinas: [] }, { opcoes: ["Inglês"] }, ruim)).toEqual({ disponibilidade: ["M1"], disciplinas: ["Inglês"] });
    expect(receberResposta(undefined, novoConvite(d, p, daqui), { ...r(), id: "x", quando: 0, aplicada: false })).toBeNull(); // professor excluído
  });
  it("situação de cada professor, só do semestre atual", () => {
    const [a, b, c, e, f] = d.professores, um = (x: typeof a, m = {}) => ({ ...novoConvite(d, x, daqui), ...m });
    const ca = um(a, { enviado: 1 }), l = situacoes(d, [ca, um(b), um(c, { enviado: 1 }), um(e, { prazo: 5 }), um(f, { semestre: "2020.1" })], [{ ...r(), id: ca.id, quando: 1, aplicada: true }]);
    expect(l.slice(0, 5).map((x) => x.situacao)).toEqual(["respondeu", "enviar", "aguarda", "vencido", "sem"]);
    expect(mensagem(ca, "https://x/")).toContain(ca.id);
  });
});

describe("proteção de dados", () => {
  const d = inicial(), p = d.professores[0], agora = new Date("2027-08-01T12:00:00").getTime(), c = (id: string, prazo: string) => ({ ...novoConvite(d, p, new Date(prazo).getTime()), id });
  const r = { id: "velho2", quando: 0, aplicada: false, disponibilidade: ["M1" as const], disciplinas: [], horas: 12, obs: "oi" };
  it("apaga só links vencidos há mais de seis meses e já recebidos", () => {
    const l = [c("velho", "2027-01-31T23:59:59"), c("velho2", "2027-01-10T23:59:59"), c("novo", "2027-02-02T23:59:59")];
    expect(paraApagar(l, [r], agora)).toEqual(["velho"]);
    expect(paraApagar(l, [{ ...r, aplicada: true }], agora)).toEqual(["velho", "velho2"]);
  });
  it("a cópia dos dados traz só o professor pedido", () => {
    const outro = { ...c("x", "2027-02-02"), professorId: d.professores[1].id }, x = dadosDoProfessor(d, p.id, [c("velho2", "2027-01-10"), outro], [r]);
    expect(x).toMatchObject({ nome: p.nome, disciplinas: p.disciplinas, formularios: [{ resposta: { observacao: "oi", disponibilidade: ["segunda, manhã"] } }] });
    expect(JSON.stringify(x)).not.toContain(d.professores[1].nome);
  });
});
