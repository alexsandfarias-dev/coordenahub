/** Simulação: uma cópia de trabalho só deste navegador. Os dados reais seguem por fora, e o resultado só entra neles se a pessoa pedir. */
import { lerBackup } from "./arquivos";
import { COLECOES, aplicar, diferenca } from "./diferenca";
import type { Dados } from "./tipos";

export interface Simulacao { /** Os dados reais quando ela começou. */ base: Dados; /** Os dados reais agora. */ real: Dados; passos: number }

/** Leva para os dados reais só o que a simulação mudou. O que os colegas fizeram enquanto isso fica, salvo nos mesmos itens. */
export function juntar(base: Dados, simulado: Dados, real: Dados): { novo: Dados; /** Itens que um colega também mudou. */ repetidos: number } {
  const minhas = diferenca(base, simulado), deles = diferenca(base, real);
  let repetidos = 0;
  for (const c of COLECOES) {
    const a = minhas[c], b = deles[c];
    if (!a || !b) continue;
    const seus = new Set([...b.mudar.map((x) => x.id), ...b.excluir]);
    repetidos += [...a.mudar.map((x) => x.id), ...a.excluir].filter((id) => seus.has(id)).length;
  }
  const d = aplicar(real, minhas), ids = (l: { id: string }[]) => new Set(l.map((x) => x.id));
  // Nada pode apontar para o que um colega excluiu.
  const cursos = ids(d.cursos), disciplinas = d.disciplinas.filter((x) => cursos.has(x.cursoId)), turmas = d.turmas.filter((x) => cursos.has(x.cursoId));
  const profs = ids(d.professores), salas = ids(d.salas), comDisc = ids(disciplinas), comTurma = ids(turmas), aulas = d.aulas.filter((a) => comTurma.has(a.turmaId) && comDisc.has(a.disciplinaId)), tem = ids(aulas);
  return { repetidos, novo: { ...d, disciplinas, turmas: turmas.map((t) => (t.salaId && !salas.has(t.salaId) ? { ...t, salaId: null } : t)),
    aulas: aulas.map((a) => { const professorId = a.professorId && profs.has(a.professorId) ? a.professorId : null, salaId = a.salaId && salas.has(a.salaId) ? a.salaId : null, juntoDe = a.juntoDe && tem.has(a.juntoDe) ? a.juntoDe : null; return professorId === a.professorId && salaId === a.salaId && juntoDe === a.juntoDe ? a : { ...a, professorId, salaId, juntoDe }; }) } };
}

const CHAVE = "coordenahub:simulacao";
/** Recarregar ou fechar a página não perde a simulação. */
export function lembrar(quem: string, s: Simulacao, dados: Dados) { try { localStorage.setItem(CHAVE, JSON.stringify({ quem, passos: s.passos, base: JSON.stringify(s.base), dados: JSON.stringify(dados) })); return true; } catch { return false; } }
export function esquecer() { try { localStorage.removeItem(CHAVE); } catch { /* sem armazenamento */ } }
export function retomar(quem: string): { base: Dados; dados: Dados; passos: number } | null {
  try { const t = JSON.parse(localStorage.getItem(CHAVE) ?? "null"); return t && t.quem === quem ? { base: lerBackup(t.base), dados: lerBackup(t.dados), passos: t.passos } : null; } catch { return null; }
}
