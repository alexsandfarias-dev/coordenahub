/** Importação e exportação. Tudo acontece no navegador; nenhum arquivo é enviado a servidor. */
import { z } from "zod";
import { salvarDisciplina, salvarProfessor } from "./acoes";
import { analisar, chave, semAcento, type AulaCheia } from "./regras";
import { CONTAVEIS, DIAS, MODALIDADES, TURNOS, novoId, type Casa, type Dados, type Modalidade } from "./tipos";

const id = z.string().min(1), matriz = z.string().max(20).default("");
const esquema = z.object({
  versao: z.union([z.literal(1), z.literal(2)]), semestre: z.string().regex(/^20\d\d\.[12]$/),
  contam: z.array(z.enum(["PRE", "EAD", "EXT", "EST", "TCC"])).default(["PRE", "EAD", "EXT", "EST", "TCC"]),
  dispensados: z.array(z.string().max(140)).default([]),
  cursos: z.array(z.object({ id, sigla: z.string().min(1).max(8), nome: z.string().min(1).max(120), periodos: z.number().int().min(1).max(20) })),
  disciplinas: z.array(z.object({ id, cursoId: id, periodo: z.number().int().min(1).max(20), nome: z.string().min(1).max(160), ch: z.number().int().min(1).max(1000), modalidade: z.enum(["PRE", "EAD", "EXT", "EST", "TCC"]), matriz })),
  professores: z.array(z.object({ id, nome: z.string().min(1).max(140), limite: z.number().min(1).max(60).nullable(), disponibilidade: z.array(z.string().regex(/^[MN][1-6]$/).transform((x) => x as Casa)), disciplinas: z.array(z.string().max(160)) })),
  turmas: z.array(z.object({ id, cursoId: id, periodo: z.number().int().min(1).max(20), turno: z.enum(["M", "N"]), numero: z.number().int().min(1).max(99), matriz })),
  aulas: z.array(z.object({ id, turmaId: id, disciplinaId: id, professorId: id.nullable(), dia: z.number().int().min(1).max(6).nullable(), juntoDe: id.nullable().default(null) })),
});

/** Dados da versão 1 (até a 0.2.0): TCC ainda não era modalidade e EAD podia somar na carga. */
function atualizar(d: z.infer<typeof esquema>): Dados {
  if (d.versao === 2) return { ...d, versao: 2, contam: d.contam.filter((m) => CONTAVEIS.includes(m)) };
  return {
    ...d, versao: 2, contam: CONTAVEIS.filter((m) => m === "TCC" || d.contam.includes(m)),
    disciplinas: d.disciplinas.map((x) => (x.modalidade === "PRE" && /trabalho de conclus|\btcc\b/i.test(x.nome) ? { ...x, modalidade: "TCC" } : x)),
  };
}

export function lerBackup(texto: string): Dados {
  let bruto: unknown;
  try { bruto = JSON.parse(texto); } catch { throw new Error("O arquivo não é um backup do CoordenaHub."); }
  const r = esquema.safeParse(bruto);
  if (!r.success) throw new Error("O arquivo não é um backup do CoordenaHub ou está danificado.");
  const d = atualizar(r.data);
  const tem = (l: { id: string }[]) => new Set(l.map((x) => x.id));
  const cursos = tem(d.cursos), profs = tem(d.professores);
  const disciplinas = d.disciplinas.filter((x) => cursos.has(x.cursoId)), turmas = d.turmas.filter((t) => cursos.has(t.cursoId));
  const discs = tem(disciplinas), ts = tem(turmas);
  const aulas = d.aulas.filter((a) => ts.has(a.turmaId) && discs.has(a.disciplinaId));
  const guias = tem(aulas.filter((a) => !a.juntoDe));
  return { ...d, disciplinas, turmas, aulas: aulas.map((a) => ({ ...a, professorId: a.professorId && profs.has(a.professorId) ? a.professorId : null, juntoDe: a.juntoDe && guias.has(a.juntoDe) ? a.juntoDe : null })) };
}

/** Texto começando com = + - @ seria lido como fórmula pelo Excel. */
const celula = (v: string | number | null) => {
  let t = v === null ? "" : String(v);
  if (typeof v === "string" && /^[=+\-@\t]/.test(t)) t = `'${t}`;
  return /[";\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
};
export const csv = (linhas: (string | number | null)[][]) => "\ufeff" + linhas.map((l) => l.map(celula).join(";")).join("\r\n");

export function lerCsv(texto: string): string[][] {
  const t = texto.replace(/^\ufeff/, ""), primeira = t.split("\n", 1)[0];
  const sep = primeira.includes(";") ? ";" : primeira.includes("\t") ? "\t" : ",";
  const linhas: string[][] = [[""]];
  let aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i], l = linhas[linhas.length - 1];
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') { l[l.length - 1] += '"'; i++; } else if (c === '"') aspas = false; else l[l.length - 1] += c;
    } else if (c === '"' && l[l.length - 1] === "") aspas = true;
    else if (c === sep) l.push("");
    else if (c === "\n") linhas.push([""]);
    else if (c !== "\r") l[l.length - 1] += c;
  }
  return linhas.map((l) => l.map((x) => x.trim())).filter((l) => l.some(Boolean));
}

function tabela(texto: string, exigidas: string[]) {
  const [cab, ...resto] = lerCsv(texto);
  const nomes = (cab ?? []).map(semAcento);
  const faltam = exigidas.filter((e) => !nomes.includes(semAcento(e)));
  if (faltam.length) throw new Error(`Falta a coluna ${faltam.join(", ")} na primeira linha.`);
  if (!resto.length) throw new Error("A planilha não tem linhas.");
  return resto.map((l, i) => ({ n: i + 2, veio: (c: string) => !!l[nomes.indexOf(semAcento(c))], v: (c: string) => l[nomes.indexOf(semAcento(c))] ?? "" }));
}
const falhar = (erros: string[]) => { if (erros.length) throw new Error(erros.slice(0, 5).join("\n") + (erros.length > 5 ? `\ne mais ${erros.length - 5}.` : "")); };

const nomeCasa = (c: Casa) => `${DIAS[Number(c[1]) - 1].curto} ${TURNOS.find((t) => t.id === c[0])!.nome}`.toLowerCase();
const CASAS = new Map(TURNOS.flatMap((t) => DIAS.map((d) => [semAcento(`${d.curto} ${t.nome}`), `${t.id}${d.n}` as Casa] as const)));

export const csvProfessores = (d: Dados) => csv([["nome", "limite", "disponibilidade", "disciplinas"], ...d.professores.map((p) => [p.nome, p.limite, p.disponibilidade.map(nomeCasa).join(" | "), p.disciplinas.join(" | ")])]);
/** Coluna ausente ou célula vazia mantém o que o professor já tinha. */
export function importarProfessores(d: Dados, texto: string): { dados: Dados; n: number } {
  const erros: string[] = [];
  let dados = d, n = 0;
  for (const { n: linha, v, veio } of tabela(texto, ["nome"])) {
    const nome = v("nome").replace(/\s+/g, " ").slice(0, 140);
    const limite = v("limite") ? Number(v("limite").replace(",", ".").replace(/\s*h$/i, "")) : null;
    const casas = v("disponibilidade").split("|").map(semAcento).filter(Boolean);
    const ruim = casas.find((c) => !CASAS.has(c));
    if (!nome) erros.push(`Linha ${linha}: falta o nome.`);
    else if (limite !== null && !(limite >= 1 && limite <= 60)) erros.push(`Linha ${linha}: limite inválido.`);
    else if (ruim) erros.push(`Linha ${linha}: “${ruim}” não é um horário. Use, por exemplo, “seg noite”.`);
    else {
      const ja = dados.professores.find((p) => semAcento(p.nome) === semAcento(nome));
      dados = salvarProfessor(dados, {
        id: ja?.id ?? novoId(), nome,
        limite: veio("limite") ? limite : ja?.limite ?? null,
        disponibilidade: veio("disponibilidade") ? casas.map((c) => CASAS.get(c)!) : ja?.disponibilidade ?? [],
        disciplinas: veio("disciplinas") ? v("disciplinas").split("|").map((x) => x.trim().slice(0, 160)).filter(Boolean) : ja?.disciplinas ?? [],
      });
      n++;
    }
  }
  falhar(erros);
  return { dados, n };
}

export const csvDisciplinas = (d: Dados) => csv([["curso", "periodo", "disciplina", "ch", "modalidade", "matriz"], ...d.cursos.flatMap((c) => d.disciplinas.filter((x) => x.cursoId === c.id).sort((a, b) => a.matriz.localeCompare(b.matriz) || a.periodo - b.periodo).map((x) => [c.sigla, x.periodo, x.nome, x.ch, MODALIDADES[x.modalidade], x.matriz]))]);
export function importarDisciplinas(d: Dados, texto: string): { dados: Dados; n: number } {
  const modos = new Map<string, Modalidade>([["", "PRE"], ...(Object.entries(MODALIDADES) as [Modalidade, string][]).flatMap(([k, n]) => [[semAcento(n), k], [k.toLowerCase(), k]] as [string, Modalidade][])]);
  const erros: string[] = [];
  let dados = d, n = 0;
  for (const { n: linha, v, veio } of tabela(texto, ["curso", "periodo", "disciplina", "ch"])) {
    const curso = d.cursos.find((c) => [semAcento(c.sigla), semAcento(c.nome)].includes(semAcento(v("curso"))));
    const periodo = parseInt(v("periodo")), ch = parseInt(v("ch")), nome = v("disciplina").replace(/\s+/g, " ").slice(0, 160), modalidade = modos.get(semAcento(v("modalidade"))), matriz = v("matriz").slice(0, 20);
    if (!curso) erros.push(`Linha ${linha}: o curso “${v("curso")}” não está cadastrado.`);
    else if (!nome) erros.push(`Linha ${linha}: falta a disciplina.`);
    else if (!(periodo >= 1 && periodo <= curso.periodos)) erros.push(`Linha ${linha}: ${curso.sigla} tem períodos de 1 a ${curso.periodos}.`);
    else if (!(ch >= 1 && ch <= 1000)) erros.push(`Linha ${linha}: carga horária inválida.`);
    else if (!modalidade) erros.push(`Linha ${linha}: modalidade “${v("modalidade")}” desconhecida.`);
    else {
      const ja = dados.disciplinas.find((x) => x.cursoId === curso.id && x.periodo === periodo && x.matriz === matriz && chave(x.nome) === chave(nome));
      dados = salvarDisciplina(dados, { id: ja?.id ?? novoId(), cursoId: curso.id, periodo, nome, ch, matriz, modalidade: veio("modalidade") ? modalidade : ja?.modalidade ?? modalidade });
      n++;
    }
  }
  falhar(erros);
  return { dados, n };
}

export const csvQuadro = (d: Dados) => csvAulas(d, analisar(d).aulas);
export function csvAulas(d: Dados, aulas: AulaCheia[]) {
  const cursos = new Map(d.cursos.map((c) => [c.id, c.nome]));
  return csv([["curso", "turma", "período", "turno", "disciplina", "ch", "h/semana", "modalidade", "dia", "professor", "junto de", "conflitos"], ...aulas.map((a) => [
    cursos.get(a.turma.cursoId) ?? "", a.codigo, a.turma.periodo, a.turma.turno === "M" ? "Manhã" : "Noite", a.disc.nome, a.disc.ch, String(a.horas).replace(".", ","), MODALIDADES[a.disc.modalidade],
    a.aula.dia ? DIAS[a.aula.dia - 1].curto : "", a.prof?.nome ?? "", a.junto ?? "", a.alertas.join(" ")])]);
}
