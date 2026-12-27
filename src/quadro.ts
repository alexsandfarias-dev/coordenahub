/** O quadro de horários de um professor, para a mensagem e para a imagem. */
import { horas, nomeSala, type Analise, type AulaCheia } from "./regras";
import { DIAS, MODALIDADES, TURNOS, type Dados, type Turno } from "./tipos";

export interface ItemQuadro { disciplina: string; /** Mais de um quando turmas assistem juntas. */ turmas: string[]; sala: string | null; tipo: string | null }
export interface Quadro { id: string; nome: string; semestre: string; turnos: { id: Turno; nome: string; horario: string; /** Uma lista por dia, de segunda a sábado. */ dias: ItemQuadro[][] }[]; semDia: ItemQuadro[]; horas: number; conflito: boolean }

export function quadroDe(d: Dados, an: Analise, id: string): Quadro | null {
  const prof = d.professores.find((p) => p.id === id), carga = an.cargas.get(id);
  if (!prof || !carga?.aulas.length) return null;
  const item = (a: AulaCheia): ItemQuadro => ({ disciplina: a.disc.nome, turmas: [a.codigo, ...an.aulas.filter((x) => x.aula.juntoDe === a.aula.id).map((x) => x.codigo)], sala: a.sala ? nomeSala(a.sala) : null, tipo: a.disc.modalidade === "PRE" ? null : MODALIDADES[a.disc.modalidade] });
  const turnos = TURNOS.map((t) => ({ id: t.id, nome: t.nome, horario: t.horario, dias: DIAS.map((x) => carga.aulas.filter((a) => a.turma.turno === t.id && a.aula.dia === x.n).map(item)) })).filter((t) => t.dias.some((l) => l.length));
  return { id, nome: prof.nome, semestre: d.semestre, turnos, semDia: carga.aulas.filter((a) => !a.aula.dia).map(item), horas: carga.horas, conflito: !!carga.alerta || carga.aulas.some((a) => a.alertas.length) };
}
export const linhaItem = (i: ItemQuadro) => `${i.disciplina} (${[i.turmas.join(" e "), i.sala, i.tipo].filter(Boolean).join(", ")})`;
export const PROVISORIO = "Esta é uma proposta e ainda pode mudar.";
const maiuscula = (t: string) => t[0].toUpperCase() + t.slice(1);

export function textoDoQuadro(q: Quadro, provisorio: boolean): string {
  const blocos = [
    ...q.turnos.map((t) => `*${t.nome}, ${t.horario}*\n${t.dias.flatMap((l, i) => l.map((x) => `${maiuscula(DIAS[i].nome)}: ${linhaItem(x)}`)).join("\n")}`),
    ...(q.semDia.length ? [`*Sem dia definido*\n${q.semDia.map(linhaItem).join("\n")}`] : []),
  ];
  return [`Olá, ${q.nome}! Segue o seu quadro de horários de ${q.semestre} nos cursos de computação da Fametro.`, ...blocos, `Total: ${horas(q.horas)} por semana.`, `${provisorio ? `${PROVISORIO} ` : ""}Se algo não estiver de acordo, fale com a coordenação.`].join("\n\n");
}
/** Muda quando o horário muda: diz se o que foi enviado ainda vale. */
export const assinatura = (q: Quadro) => { let h = 5381; for (const c of textoDoQuadro(q, false)) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
