/** Cópias da distribuição, para testar outra ideia sem perder a atual e comparar as duas. */
import { analisar, ocupaDia } from "./regras";
import { novoId, type Aula, type Dados, type Versao } from "./tipos";

export const MAXIMO = 10;
export const nomeSugerido = (d: Dados) => { const tem = new Set(d.versoes.map((v) => v.nome)); return [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((l) => `Versão ${l}`).find((n) => !tem.has(n)) ?? "Nova versão"; };
export const guardarVersao = (d: Dados, nome: string, quando = new Date().toISOString()): Dados => ({ ...d, versoes: [...d.versoes, { id: novoId(), nome: nome.trim().slice(0, 60) || nomeSugerido(d), quando, itens: d.aulas.map((a) => [a.id, a.professorId, a.dia, a.juntoDe, a.salaId]) }] });
export const excluirVersao = (d: Dados, id: string): Dados => ({ ...d, versoes: d.versoes.filter((v) => v.id !== id) });

/** Volta professor, dia, junção e sala de cada aula. Turmas, cadastro e aulas criadas depois ficam como estão. */
export function usarVersao(d: Dados, v: Versao): Dados {
  const itens = new Map(v.itens.map((i) => [i[0], i])), profs = new Set(d.professores.map((p) => p.id)), salas = new Set(d.salas.map((s) => s.id)), aulas = new Set(d.aulas.map((a) => a.id));
  const voltam = d.aulas.map((a): Aula => {
    const i = itens.get(a.id);
    if (!i) return a;
    const [, prof, dia, junto, sala] = i, juntoDe = junto && aulas.has(junto) ? junto : null, salaId = sala && salas.has(sala) ? sala : null;
    return { ...a, juntoDe, salaId, professorId: !juntoDe && prof && profs.has(prof) ? prof : null, dia: juntoDe ? null : dia };
  });
  const guias = new Set(voltam.filter((a) => !a.juntoDe).map((a) => a.id));
  return { ...d, aulas: voltam.map((a) => (a.juntoDe && !guias.has(a.juntoDe) ? { ...a, juntoDe: null } : a)) };
}

export const igualA = (a: Dados, b: Dados) => a.aulas.every((x, i) => { const y = b.aulas[i]; return x.professorId === y.professorId && x.dia === y.dia && x.juntoDe === y.juntoDe && x.salaId === y.salaId; });
/** A distribuição atual já está guardada em alguma versão? */
export const temVersaoIgual = (d: Dados) => d.versoes.some((v) => igualA(usarVersao(d, v), d));

export interface Medida { com: number; total: number; conflitos: number; professores: number; /** Soma dos dias em que cada professor vem. */ dias: number; maior: number }
export function medir(d: Dados): Medida {
  const an = analisar(d), cargas = [...an.cargas.values()].filter((c) => c.aulas.length);
  return { com: an.aulas.filter((a) => a.prof).length, total: an.aulas.length, conflitos: an.conflitos.length, professores: cargas.length, dias: cargas.reduce((s, c) => s + new Set(c.aulas.flatMap((a) => (ocupaDia(a) ? a.aula.dia! : []))).size, 0), maior: Math.max(0, ...cargas.map((c) => c.horas)) };
}
