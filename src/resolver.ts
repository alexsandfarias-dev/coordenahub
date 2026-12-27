/** Resolve conflitos com o mínimo de mudança: primeiro outro dia, depois outro professor que já leciona a disciplina. */
import { analisar, candidatos, diaPara, planejar, type AulaCheia } from "./regras";
import type { Dados } from "./tipos";

export interface Ajuste { aulaId: string; antes: { professorId: string | null; dia: number | null }; depois: { professorId: string | null; dia: number | null } }
export interface Solucao { dados: Dados; antes: number; /** Conflitos que continuam e pedem uma decisão. */ restam: number; ajustes: Ajuste[] }

type Troca = [id: string, professorId: string | null, dia: number | null];
const trocar = (d: Dados, l: Troca[]): Dados => ({ ...d, aulas: d.aulas.map((a) => { const t = l.find(([id]) => id === a.id); return t ? { ...a, professorId: t[1], dia: t[2] } : a; }) });

/** Só mexe em aulas do escopo. Cada passo precisa diminuir o total de conflitos, e nenhuma aula perde o professor. */
export function resolver(d: Dados, escopo: (a: AulaCheia) => boolean): Solucao {
  const contar = (x: Dados) => analisar(x).conflitos.length;
  let atual = d, quantos = contar(d);
  const antes = quantos, serve = (novo: Dados) => { const n = contar(novo); if (n >= quantos) return false; atual = novo; quantos = n; return true; };

  const tentar = (id: string): boolean => {
    const an = analisar(atual), a = an.porId.get(id)!, prof = a.aula.professorId, lista = candidatos(atual, an, a);
    // 1. O mesmo professor, em outro dia.
    if (a.aula.dia) for (const x of lista.find((c) => c.atual)?.dias ?? []) if (x.estado === "livre" && x.n !== a.aula.dia && (x.n < 6 || a.prof!.disponibilidade.length) && serve(trocar(atual, [[id, prof, x.n]]))) return true;
    // 2. Troca de dia com outra aula da mesma turma.
    const colegas = an.aulas.filter((b) => b !== a && b.turma.id === a.turma.id && !b.junto && b.aula.dia && b.aula.dia !== a.aula.dia && escopo(b));
    if (a.aula.dia) for (const b of colegas) if (serve(trocar(atual, [[id, prof, b.aula.dia], [b.aula.id, b.aula.professorId, a.aula.dia]]))) return true;
    // 3. Outro professor que já leciona a disciplina, no mesmo dia ou em outro.
    for (const c of lista) if (!c.atual && c.leciona && !c.excesso) for (const dia of new Set([diaPara(a, c), diaPara({ ...a, aula: { ...a.aula, dia: null } }, c)])) if (dia !== undefined && serve(trocar(atual, [[id, c.prof.id, dia]]))) return true;
    // 4. Refaz a aula junto de outra da mesma turma.
    for (const b of colegas) { const par = new Set([id, b.aula.id]), p = planejar(trocar(atual, [[id, null, null], [b.aula.id, null, null]]), (x) => par.has(x.aula.id)); if (p.feitas === 2 && serve(p.dados)) return true; }
    return false;
  };
  for (let andou = true; andou && quantos; ) {
    andou = false;
    const an = analisar(atual), cheios = new Set([...an.cargas].filter(([, c]) => c.alerta).map(([id]) => id));
    for (const a of an.aulas.filter((x) => !x.junto && x.prof && escopo(x) && (x.alertas.length || cheios.has(x.prof.id)))) {
      const agora = analisar(atual), x = agora.porId.get(a.aula.id)!;
      if (x.prof && (x.alertas.length || agora.cargas.get(x.prof.id)?.alerta) && tentar(a.aula.id)) andou = true;
    }
  }
  const eram = new Map(d.aulas.map((a) => [a.id, a]));
  const ajustes = atual.aulas.flatMap((a): Ajuste[] => { const e = eram.get(a.id)!; return e.professorId === a.professorId && e.dia === a.dia ? [] : [{ aulaId: a.id, antes: { professorId: e.professorId, dia: e.dia }, depois: { professorId: a.professorId, dia: a.dia } }]; });
  return { dados: atual, antes, restam: quantos, ajustes };
}
