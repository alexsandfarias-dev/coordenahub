/** Números para acompanhar a distribuição. Funções puras. */
import { analisar, chave, limiteDe, ocupaDia, type AulaCheia } from "./regras";
import type { Dados, Turno } from "./tipos";

export const FAIXAS: { nome: string; ate: number }[] = [{ nome: "Sem horas", ate: 0 }, { nome: "Até 9 h", ate: 9 }, { nome: "10 a 15 h", ate: 15 }, { nome: "16 a 20 h", ate: 20 }, { nome: "21 a 26 h", ate: 26 }, { nome: "27 a 30 h", ate: 999 }];
export interface Indicadores {
  /** Horas atribuídas e o que os professores podem dar, somados. */ dadas: number; limite: number; comCarga: number; media: number;
  turnos: { id: Turno; aulas: number; com: number }[]; faixas: number[];
  /** Aulas de cada dia, de segunda a sábado. */ dias: { id: Turno; n: number[] }[];
  /** Disciplinas abertas que só uma pessoa leciona, ou ninguém, pelo cadastro. */ risco: { nome: string; aulas: number; professor: string | null }[];
}
export function indicadores(d: Dados, aulas: AulaCheia[]): Indicadores {
  const an = analisar(d), h = d.professores.map((p) => an.cargas.get(p.id)!.horas), com = h.filter((x) => x > 0), faixas = FAIXAS.map(() => 0);
  for (const x of h) faixas[FAIXAS.findIndex((f) => x <= f.ate)]++;
  const nomes = new Map<string, { nome: string; aulas: number }>(), sabem = new Map<string, string[]>();
  for (const a of aulas) { const k = chave(a.disc.nome), x = nomes.get(k) ?? { nome: a.disc.nome, aulas: 0 }; x.aulas++; nomes.set(k, x); }
  for (const p of d.professores) for (const k of new Set(p.disciplinas.map(chave))) sabem.set(k, [...(sabem.get(k) ?? []), p.nome]);
  const turno = (t: Turno) => aulas.filter((a) => a.turma.turno === t);
  return {
    dadas: h.reduce((a, b) => a + b, 0), limite: d.professores.reduce((n, p) => n + limiteDe(p), 0), comCarga: com.length, media: com.reduce((a, b) => a + b, 0) / (com.length || 1), faixas,
    turnos: (["M", "N"] as const).map((id) => ({ id, aulas: turno(id).length, com: turno(id).filter((a) => a.prof).length })),
    dias: (["M", "N"] as const).map((id) => ({ id, n: [1, 2, 3, 4, 5, 6].map((n) => turno(id).filter((a) => ocupaDia(a) && a.aula.dia === n && !a.junto).length) })),
    risco: [...nomes].filter(([k]) => (sabem.get(k)?.length ?? 0) < 2).map(([k, x]) => ({ ...x, professor: sabem.get(k)?.[0] ?? null })).sort((a, b) => Number(!!a.professor) - Number(!!b.professor) || b.aulas - a.aulas || a.nome.localeCompare(b.nome)),
  };
}
