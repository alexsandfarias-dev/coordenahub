/** Mapa de turmas: uma folha por curso e turno, turmas nas linhas e dias nas colunas. */
import { horas, nomeSala, type AulaCheia } from "./regras";
import { DIAS, MODALIDADES, TURNOS, horarioDe, type Dados, type Turma, type Turno } from "./tipos";
import { linhaItem, type ItemQuadro, type Quadro } from "./quadro";
import type { Aba, Celula } from "./xlsxSaida";

export interface LinhaMapa { turma: Turma; codigo: string; /** Uma lista por dia, de segunda a sábado. */ dias: AulaCheia[][]; semDia: AulaCheia[] }
export interface FolhaMapa { id: string; sigla: string; curso: string; turno: Turno; linhas: LinhaMapa[] }

export function montarMapa(d: Dados, aulas: AulaCheia[]): FolhaMapa[] {
  return d.cursos.flatMap((c) => TURNOS.flatMap((t) => {
    const l = aulas.filter((a) => a.turma.cursoId === c.id && a.turma.turno === t.id), turmas = [...new Map(l.map((a) => [a.turma.id, a.turma])).values()].sort((a, b) => a.periodo - b.periodo || a.numero - b.numero);
    return turmas.length ? [{ id: `${c.id}-${t.id}`, sigla: c.sigla, curso: c.nome, turno: t.id, linhas: turmas.map((turma) => { const dela = l.filter((a) => a.turma.id === turma.id); return { turma, codigo: dela[0].codigo, dias: DIAS.map((x) => dela.filter((a) => a.aula.dia === x.n)), semDia: dela.filter((a) => !a.aula.dia) }; }) }] : [];
  }));
}
/** Professor e, se houver, a sala. Fora da presencial, diz o tipo. */
export const detalhe = (a: AulaCheia) => [a.prof?.nome ?? "Sem professor", a.sala && nomeSala(a.sala), a.disc.modalidade !== "PRE" && MODALIDADES[a.disc.modalidade]].filter(Boolean).join(", ");

export function planilhaDoMapa(d: Dados, folhas: FolhaMapa[]): Aba[] {
  const celula = (l: AulaCheia[]): Celula => ({ t: l.map((a) => `${a.disc.nome}\n${detalhe(a)}`).join("\n\n"), e: l.some((a) => a.alertas.length) ? "conflito" : l.some((a) => !a.prof) ? "falta" : "corpo" });
  return folhas.map((f) => {
    const topo = f.turno === "M" ? "manha" : "noite", comSemDia = f.linhas.some((l) => l.semDia.length), nomes = ["Turma", "Período", ...DIAS.map((x) => x.nome[0].toUpperCase() + x.nome.slice(1)), ...(comSemDia ? ["Sem dia definido"] : [])];
    return {
      nome: `${f.sigla} ${f.turno === "M" ? "Manhã" : "Noite"}`, larguras: [14, 9, ...DIAS.map(() => 25), ...(comSemDia ? [32] : [])], fixas: 2, repetir: 2,
      linhas: [[{ t: `${f.curso}, ${f.turno === "M" ? "manhã" : "noite"} (${horarioDe(f.turno)}), ${d.semestre}`, e: "titulo" }], nomes.map((t): Celula => ({ t, e: topo })),
        ...f.linhas.map((l): Celula[] => [{ t: l.codigo, e: "forte" }, { t: `${l.turma.periodo}º`, e: "forte" }, ...l.dias.map(celula), ...(comSemDia ? [celula(l.semDia)] : [])])],
    };
  });
}

/** Todos os professores em uma aba, uma linha por turno. */
export function planilhaDosHorarios(d: Dados, quadros: Quadro[]): Aba[] {
  const celula = (l: ItemQuadro[]): Celula => ({ t: l.map(linhaItem).join("\n\n"), e: "corpo" });
  return [{
    nome: "Horários dos professores", larguras: [26, 15, ...DIAS.map(() => 25), 32, 12], fixas: 2, repetir: 2,
    linhas: [[{ t: `Horários dos professores, ${d.semestre}`, e: "titulo" }], ["Professor", "Turno", ...DIAS.map((x) => x.nome[0].toUpperCase() + x.nome.slice(1)), "Sem dia definido", "Horas"].map((t): Celula => ({ t, e: "noite" })),
      ...quadros.flatMap((q) => (q.turnos.length ? q.turnos : [{ nome: "", horario: "", dias: DIAS.map((): ItemQuadro[] => []) }]).map((t, i): Celula[] => [{ t: q.nome, e: "forte" }, { t: [t.nome, t.horario].filter(Boolean).join("\n"), e: "forte" }, ...t.dias.map(celula), celula(i ? [] : q.semDia), { t: i ? "" : horas(q.horas), e: "forte" }]))],
  }];
}
