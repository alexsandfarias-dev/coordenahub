/** O que mudou entre dois estados, item por item. É o que viaja para o servidor e o que permite desfazer. */
import type { Dados } from "./tipos";

export const COLECOES = ["cursos", "disciplinas", "professores", "salas", "turmas", "aulas", "versoes"] as const;
export type Colecao = (typeof COLECOES)[number];
interface Parte<T> { criar: T[]; mudar: T[]; excluir: string[] }
export type Mudancas = { [C in Colecao]?: Parte<Dados[C][number]> } & { config?: Pick<Dados, "contam" | "dispensados"> };

export const igual = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

export function diferenca(antes: Dados, depois: Dados): Mudancas {
  const m: Record<string, unknown> = {};
  for (const c of COLECOES) {
    if (antes[c] === depois[c]) continue;
    const a = new Map<string, { id: string }>(antes[c].map((x) => [x.id, x])), d = new Set(depois[c].map((x) => x.id));
    const criar = depois[c].filter((x) => !a.has(x.id)), mudar = depois[c].filter((x) => a.has(x.id) && !igual(a.get(x.id), x)), excluir = [...a.keys()].filter((id) => !d.has(id));
    if (criar.length || mudar.length || excluir.length) m[c] = { criar, mudar, excluir };
  }
  if (!igual(antes.contam, depois.contam) || !igual(antes.dispensados, depois.dispensados)) m.config = { contam: depois.contam, dispensados: depois.dispensados };
  return m as Mudancas;
}
export const vazia = (m: Mudancas) => !Object.keys(m).length;

export function aplicar(d: Dados, m: Mudancas): Dados {
  const r: Record<string, unknown> = { ...d, ...m.config };
  for (const c of COLECOES) {
    const p = m[c] as Parte<{ id: string }> | undefined;
    if (!p) continue;
    const novo = new Map(p.mudar.map((x) => [x.id, x])), sai = new Set(p.excluir), tem = new Set((d[c] as { id: string }[]).map((x) => x.id));
    r[c] = [...(d[c] as { id: string }[]).filter((x) => !sai.has(x.id)).map((x) => novo.get(x.id) ?? x), ...p.criar.filter((x) => !tem.has(x.id))];
  }
  return r as unknown as Dados;
}

/** Os itens que `m` deixou ainda estão como `m` os deixou? */
export function intacta(d: Dados, m: Mudancas) {
  return COLECOES.every((c) => {
    const p = m[c] as Parte<{ id: string }> | undefined;
    if (!p) return true;
    const agora = new Map((d[c] as { id: string }[]).map((x) => [x.id, x]));
    return [...p.criar, ...p.mudar].every((x) => igual(agora.get(x.id), x)) && p.excluir.every((id) => !agora.has(id));
  }) && (!m.config || (igual(d.contam, m.config.contam) && igual(d.dispensados, m.config.dispensados)));
}
