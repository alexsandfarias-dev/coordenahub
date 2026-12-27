import { expect, test } from "vitest";
import { excluirProfessor, removerDistribuicao } from "./acoes";
import { lerBackup } from "./arquivos";
import { inicial } from "./testes/base";
import { incompleta, passoAtual, separar } from "./meus";
import { analisar, escolherPorDisciplina, planejar, semQuemLecione } from "./regras";
import { guardarVersao, medir, temVersaoIgual, usarVersao } from "./versoes";

const d = inicial();
test("sem escolha, com todos ou só com curso que não existe, mostra todos", () => {
  for (const ids of [[], d.cursos.map((c) => c.id), ["nao-existe"]]) expect(separar(d.cursos, ids)).toMatchObject({ filtra: false, cursos: d.cursos });
});
test("filtra os cursos escolhidos", () => {
  const m = separar(d.cursos, ["ads", "nao-existe"]);
  expect(m.cursos.map((c) => c.id)).toEqual(["ads"]);
  expect([m.filtra, m.tem("ads"), m.tem("engs")]).toEqual([true, true, false]);
});
test("cadastro incompleto só segura o começo", () => {
  const p = { cadastro: 20, preencher: 10, conflitos: 1, escolher: 5 };
  expect(passoAtual(p, false)).toBe("cadastro");
  expect(passoAtual(p, true)).toBe("preencher");
  expect(passoAtual({ ...p, preencher: 0 }, true)).toBe("conflitos");
  expect(passoAtual({ ...p, preencher: 0, conflitos: 0 }, true)).toBe("escolher");
  expect(passoAtual({ cadastro: 20, preencher: 0, conflitos: 0, escolher: 0 }, true)).toBeNull();
});
test("preencher só os meus cursos não mexe nos outros e não sobra passo de preencher", () => {
  const meu = (a: { turma: { cursoId: string } }) => a.turma.cursoId === "ads", p = planejar(d, meu);
  expect(p.feitas).toBeGreaterThan(0);
  expect(analisar(p.dados).aulas.filter((a) => !meu(a) && a.prof)).toHaveLength(0);
  expect(planejar(p.dados, meu).feitas).toBe(0);
  expect(analisar(p.dados).aulas.filter((a) => meu(a) && incompleta(a))).toHaveLength(p.propostas.length + p.semNinguem);
});
test("professor em dois cursos no mesmo horário: o conflito aparece para os dois", () => {
  const an = analisar(d), a = an.aulas.find((x) => x.turma.cursoId === "ads" && x.turma.turno === "N")!, b = an.aulas.find((x) => x.turma.cursoId === "engs" && x.turma.turno === "N")!;
  const professorId = d.professores[0].id, n = analisar({ ...d, aulas: d.aulas.map((x) => ([a.aula.id, b.aula.id].includes(x.id) ? { ...x, professorId, dia: 1 } : x)) });
  expect(n.conflitos).toHaveLength(1);
  expect(n.conflitos[0].cursos.sort()).toEqual(["ads", "engs"]);
});
test("um clique basta: preencher de novo, com todos os cursos, não acha mais nada", () => {
  const p = planejar(d, () => true);
  expect(planejar(p.dados, () => true).feitas).toBe(0);
  expect(analisar(p.dados).conflitos).toHaveLength(0);
});
test("escolher por disciplina: uma escolha vale para todas as turmas e entra no cadastro", () => {
  const p = planejar(d, () => true).dados, grupos = semQuemLecione(p, analisar(p), () => true), g = grupos[0], prof = d.professores[0];
  expect(g.aulas.length).toBeGreaterThan(1);
  const n = escolherPorDisciplina(p, grupos, { [g.chave]: prof.id, "nao-existe": prof.id }), an = analisar(n);
  expect(g.aulas.every((a) => an.porId.get(a.aula.id)!.prof?.id === prof.id)).toBe(true);
  expect(semQuemLecione(n, an, () => true)).toHaveLength(grupos.length - 1);
  expect(an.conflitos).toHaveLength(0);
  expect(an.aulas.filter((a) => a.prof)).toHaveLength(analisar(p).aulas.filter((a) => a.prof).length + g.aulas.length);
});
test("escolher por disciplina respeita o limite cadastrado", () => {
  const p = planejar(d, () => true).dados, prof = d.professores[0], h = analisar(p).cargas.get(prof.id)!.horas;
  const q = { ...p, professores: p.professores.map((x) => (x.id === prof.id ? { ...x, limite: h } : x)) }, grupos = semQuemLecione(q, analisar(q), (a) => a.disc.modalidade === "PRE");
  expect(analisar(escolherPorDisciplina(q, grupos, { [grupos[0].chave]: prof.id })).cargas.get(prof.id)!.horas).toBe(h);
});
test("remover a distribuição tira só professor e dia, e a versão guardada traz tudo de volta", () => {
  const a = planejar(d, () => true).dados, g = guardarVersao(a, "x"), ads = new Set(analisar(g).aulas.filter((x) => x.turma.cursoId === "ads").map((x) => x.aula.id));
  const tudo = removerDistribuicao(g, new Set(g.aulas.map((x) => x.id))), parte = removerDistribuicao(g, ads);
  expect(tudo.aulas.some((x) => x.professorId || x.dia)).toBe(false);
  expect([tudo.professores, tudo.turmas, tudo.salas, tudo.disciplinas]).toEqual([g.professores, g.turmas, g.salas, g.disciplinas]);
  expect(ads.size).toBeGreaterThan(0);
  expect(parte.aulas.filter((x) => !ads.has(x.id))).toEqual(g.aulas.filter((x) => !ads.has(x.id)));
  expect([temVersaoIgual(g), temVersaoIgual(tudo)]).toEqual([true, false]);
  expect(usarVersao(tudo, g.versoes[0]).aulas).toEqual(a.aulas);
});
test("versões: guardar, mudar, comparar e voltar", () => {
  const a = planejar(d, () => true).dados, g = guardarVersao(a, ""), v = g.versoes[0];
  expect(v.nome).toBe("Versão A");
  expect(lerBackup(JSON.stringify(g))).toEqual(g);
  const limpo = { ...g, aulas: g.aulas.map((x) => ({ ...x, professorId: null, dia: null })) };
  expect([medir(limpo).com, medir(usarVersao(limpo, v)).com]).toEqual([0, 250]);
  expect(usarVersao(limpo, v).aulas).toEqual(a.aulas);
  // Professor que saiu do cadastro não volta, e aula criada depois não é tocada.
  const p = a.aulas.find((x) => x.professorId)!.professorId!, sem = excluirProfessor(g, p), nova = { ...g.aulas[0], id: "nova", professorId: g.professores[1].id };
  const r = usarVersao({ ...sem, aulas: [...sem.aulas, nova] }, v);
  expect(r.aulas.some((x) => x.professorId === p)).toBe(false);
  expect(r.aulas.at(-1)).toEqual(nova);
});
