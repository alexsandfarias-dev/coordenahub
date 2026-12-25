/** Regras da distribuição. Funções puras: não conhecem tela nem armazenamento. */
import { DIAS, nomeDia, type Aula, type Casa, type Dados, type Disciplina, type Professor, type Turma } from "./tipos";

export const SEMANAS = 22;
/** 66 h em 22 semanas = 3 h. Arredonda para meia hora. */
export const horasSemana = (ch: number) => Math.max(0.5, Math.round((ch / SEMANAS) * 2) / 2);
export const horas = (n: number) => `${n.toLocaleString("pt-BR")} h`;

export const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const LIGACOES = new Set(["de", "da", "do", "das", "dos", "e", "em", "a", "o", "para", "com", "no", "na", "ao"]);
/** "Projetos de Bancos de Dados" e "Projeto de Banco de Dados" viram a mesma chave. "I" e "II" não. */
export const chave = (nome: string) =>
  (semAcento(nome.replace(/\(.*?\)/g, " ")).match(/[a-z0-9]+/g) ?? []).filter((p) => !LIGACOES.has(p)).map((p) => (p.length > 3 && p.endsWith("s") ? p.slice(0, -1) : p)).join(" ");

/** 0 a 1: proporção de palavras em comum. */
export function semelhanca(a: string, b: string) {
  const x = new Set(chave(a).split(" ")), y = new Set(chave(b).split(" "));
  const comuns = [...x].filter((p) => y.has(p)).length;
  return comuns / (x.size + y.size - comuns);
}

/** Código usado pela faculdade: ADS262N01 = ADS, entrada 2026.2, noturno, turma 01. */
export function codigoTurma(d: Dados, t: Turma) {
  const [ano, sem] = d.semestre.split(".").map(Number);
  const meio = ano * 2 + (sem - 1) - (t.periodo - 1);
  const sigla = d.cursos.find((c) => c.id === t.cursoId)?.sigla ?? "?";
  return `${sigla}${String(Math.floor(meio / 2)).slice(2)}${(meio % 2) + 1}${t.turno}${String(t.numero).padStart(2, "0")}`;
}

export interface AulaCheia { aula: Aula; turma: Turma; disc: Disciplina; prof: Professor | null; codigo: string; horas: number; alertas: string[];
  /** Código da turma principal, quando assiste junto. */
  junto: string | null }
export interface Carga { horas: number; aulas: AulaCheia[]; alerta: string | null }
export interface Analise { aulas: AulaCheia[]; porId: Map<string, AulaCheia>; cargas: Map<string, Carga>; conflitos: { texto: string; aula: AulaCheia | null; profId: string | null }[] }

const agrupar = <T,>(itens: T[], por: (i: T) => string | null) => {
  const m = new Map<string, T[]>();
  for (const i of itens) { const k = por(i); if (k) m.set(k, [...(m.get(k) ?? []), i]); }
  return m;
};

export function analisar(d: Dados): Analise {
  const turmas = new Map(d.turmas.map((t) => [t.id, t]));
  const discs = new Map(d.disciplinas.map((x) => [x.id, x]));
  const profs = new Map(d.professores.map((p) => [p.id, p]));
  const codigos = new Map(d.turmas.map((t) => [t.id, codigoTurma(d, t)]));
  const porAula = new Map(d.aulas.map((a) => [a.id, a]));
  const aulas: AulaCheia[] = d.aulas.flatMap((crua) => {
    const guia = crua.juntoDe ? porAula.get(crua.juntoDe) : undefined;
    const aula = guia ? { ...crua, professorId: guia.professorId, dia: guia.dia } : crua;
    const turma = turmas.get(aula.turmaId), disc = discs.get(aula.disciplinaId);
    if (!turma || !disc) return [];
    return [{ aula, turma, disc, prof: profs.get(aula.professorId ?? "") ?? null, codigo: codigos.get(turma.id)!, horas: horasSemana(disc.ch), alertas: [], junto: guia ? codigos.get(guia.turmaId) ?? null : null }];
  });
  const conflitos: Analise["conflitos"] = [];

  for (const grupo of agrupar(aulas, (a) => (a.aula.dia ? `${a.turma.id}/${a.aula.dia}` : null)).values()) {
    if (grupo.length < 2) continue;
    for (const a of grupo) a.alertas.push(`A turma também tem ${grupo.find((x) => x !== a)!.disc.nome} na ${nomeDia(a.aula.dia!)}.`);
    conflitos.push({ texto: `${grupo[0].codigo} tem ${grupo.length} disciplinas na ${nomeDia(grupo[0].aula.dia!)}.`, aula: grupo[0], profId: null });
  }
  for (const grupo of agrupar(aulas, (a) => (a.prof && a.aula.dia && !a.junto ? `${a.prof.id}/${a.turma.turno}${a.aula.dia}` : null)).values()) {
    if (grupo.length < 2) continue;
    for (const a of grupo) a.alertas.push(`${a.prof!.nome} também está com ${grupo.find((x) => x !== a)!.codigo} na ${nomeDia(a.aula.dia!)}.`);
    conflitos.push({ texto: `${grupo[0].prof!.nome} está em ${grupo.length} turmas na ${nomeDia(grupo[0].aula.dia!)} ${grupo[0].turma.turno === "M" ? "de manhã" : "à noite"}.`, aula: grupo[0], profId: null });
  }
  const cargas = new Map<string, Carga>(d.professores.map((p) => [p.id, { horas: 0, aulas: [], alerta: null }]));
  for (const a of aulas) {
    if (!a.prof || a.junto) continue;
    const c = cargas.get(a.prof.id)!;
    if (d.contam.includes(a.disc.modalidade)) c.horas += a.horas;
    c.aulas.push(a);
    if (a.aula.dia && a.prof.disponibilidade.length && !a.prof.disponibilidade.includes(`${a.turma.turno}${a.aula.dia}`)) {
      const texto = `${a.prof.nome} não pode na ${nomeDia(a.aula.dia)} ${a.turma.turno === "M" ? "de manhã" : "à noite"}.`;
      a.alertas.push(texto);
      conflitos.push({ texto, aula: a, profId: null });
    }
  }
  for (const p of d.professores) {
    const c = cargas.get(p.id)!;
    if (p.limite !== null && c.horas > p.limite) {
      c.alerta = `${p.nome} está com ${horas(c.horas)} e o limite é ${horas(p.limite)}.`;
      conflitos.push({ texto: c.alerta, aula: null, profId: p.id });
    }
  }
  return { aulas, porId: new Map(aulas.map((a) => [a.aula.id, a])), cargas, conflitos };
}

export type EstadoDia = "livre" | "ocupado" | "indisponivel" | "turma";
export interface Candidato { prof: Professor; leciona: boolean; parecida: string | null; atual: boolean; horas: number; horasDepois: number; estoura: boolean; dias: { n: number; estado: EstadoDia; motivo: string }[] }

export function candidatos(d: Dados, an: Analise, alvo: AulaCheia): Candidato[] {
  const k = chave(alvo.disc.nome);
  const grupo = an.aulas.filter((a) => a === alvo || a.aula.juntoDe === alvo.aula.id), turmas = new Set(grupo.map((a) => a.turma.id));
  const soma = d.contam.includes(alvo.disc.modalidade) ? alvo.horas : 0;
  const diasDaTurma = new Map(an.aulas.filter((a) => turmas.has(a.turma.id) && !grupo.includes(a) && a.aula.dia).map((a) => [a.aula.dia!, a]));
  return d.professores
    .map((prof): Candidato => {
      const carga = an.cargas.get(prof.id)!;
      const atual = alvo.prof?.id === prof.id;
      const horasDepois = carga.horas + (atual ? 0 : soma);
      const leciona = prof.disciplinas.some((x) => chave(x) === k);
      return {
        prof, atual, horas: carga.horas, horasDepois,
        leciona, parecida: leciona ? null : prof.disciplinas.map((x) => [semelhanca(x, alvo.disc.nome), x] as const).filter(([s]) => s >= 0.5).sort((x, y) => y[0] - x[0])[0]?.[1] ?? null,
        estoura: prof.limite !== null && horasDepois > prof.limite,
        dias: DIAS.map(({ n, nome }) => {
          const outra = carga.aulas.find((a) => a !== alvo && a.aula.dia === n && a.turma.turno === alvo.turma.turno);
          if (outra) return { n, estado: "ocupado", motivo: `${nome}: já está com ${outra.codigo}` };
          if (prof.disponibilidade.length && !prof.disponibilidade.includes(`${alvo.turma.turno}${n}` as Casa)) return { n, estado: "indisponivel", motivo: `${nome}: professor não pode` };
          if (diasDaTurma.has(n)) return { n, estado: "turma", motivo: `${nome}: a turma tem ${diasDaTurma.get(n)!.disc.nome}` };
          return { n, estado: "livre", motivo: `Atribuir na ${nome}` };
        }),
      };
    })
    .sort((a, b) =>
      Number(b.atual) - Number(a.atual) || Number(b.leciona) - Number(a.leciona) || Number(!!b.parecida) - Number(!!a.parecida) || Number(a.estoura) - Number(b.estoura) ||
      Number(b.dias.some((x) => x.estado === "livre")) - Number(a.dias.some((x) => x.estado === "livre")) || a.horas - b.horas || a.prof.nome.localeCompare(b.prof.nome));
}

/** Completa só o que está vazio, com quem leciona a disciplina, sem criar conflito. Não mexe no que já foi decidido. */
export function preencher(d: Dados, escopo: (a: AulaCheia) => boolean): { dados: Dados; feitas: number; restantes: number } {
  let atual = d;
  const incompleta = (a: AulaCheia) => !a.junto && (!a.prof || (a.disc.modalidade === "PRE" && !a.aula.dia));
  const inicio = analisar(d);
  // Primeiro as que têm menos professores possíveis: são as mais difíceis de encaixar.
  const fila = inicio.aulas.filter((a) => escopo(a) && incompleta(a))
    .map((a) => ({ id: a.aula.id, opcoes: a.prof ? 0 : candidatos(d, inicio, a).filter((c) => c.leciona).length }))
    .sort((a, b) => a.opcoes - b.opcoes);
  let feitas = 0;
  for (const { id } of fila) {
    const an = analisar(atual), a = an.porId.get(id)!;
    const precisaDia = a.disc.modalidade === "PRE";
    const op = candidatos(atual, an, a).find((c) => {
      if (a.prof ? !c.atual : !c.leciona || c.estoura) return false;
      if (a.aula.dia) return c.dias[a.aula.dia - 1].estado === "livre";
      return !precisaDia || c.dias.some((x) => x.n < 6 && x.estado === "livre") || c.dias[5].estado === "livre";
    });
    if (!op) continue;
    const dia = a.aula.dia ?? (precisaDia ? op.dias.find((x) => x.estado === "livre")!.n : null);
    atual = { ...atual, aulas: atual.aulas.map((x) => (x.id === id ? { ...x, professorId: op.prof.id, dia } : x)) };
    feitas++;
  }
  return { dados: atual, feitas, restantes: fila.length - feitas };
}
