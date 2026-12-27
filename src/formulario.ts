/** Formulário que o professor preenche por um link só dele, sem login. */
import { analisar, chave } from "./regras";
import { DIAS, TURNOS, type Casa, type Dados, type Professor } from "./tipos";

/** O que o link abre. Só traz dados do próprio professor e a lista de disciplinas dos cursos. */
export interface Convite { id: string; professorId: string; nome: string; semestre: string;
  /** Depois disso o link não abre. Milissegundos. */ prazo: number;
  disponibilidade: Casa[]; disciplinas: string[]; /** Todas as que podem ser marcadas. */ opcoes: string[];
  /** Quando a coordenação enviou. null: link criado e ainda não enviado. */ enviado: number | null }
export interface Resposta { disponibilidade: Casa[]; disciplinas: string[]; /** Quantas gostaria. É só uma sugestão: o limite é da coordenação. */ horas: number | null; obs: string }
export interface RespostaRecebida extends Resposta { id: string; quando: number; /** Já passou para o cadastro. */ aplicada: boolean }

export const CASAS: Casa[] = TURNOS.flatMap((t) => DIAS.map((d) => `${t.id}${d.n}` as Casa));
export const MAX_OBS = 500, MAX_DISCIPLINAS = 60;
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
/** Impossível de adivinhar: quem tem o link responde pelo professor. */
export function novoCodigo(): string {
  let s = "";
  while (s.length < 24) for (const n of crypto.getRandomValues(new Uint8Array(32))) if (n < 224 && s.length < 24) s += LETRAS[n % 56];
  return s;
}
export const codigoDaUrl = (hash: string) => /^#responder=([A-Za-z0-9]{24})$/.exec(hash)?.[1] ?? null;
export const linkDe = (codigo: string, base = location.href) => `${base.split(/[?#]/)[0]}#responder=${codigo}`;
/** O último instante do dia, no relógio de quem escolheu. */
export const fimDoDia = (data: string) => new Date(`${data}T23:59:59`).getTime();
export const comoData = (n: number) => new Date(n).toLocaleDateString("sv-SE");
export const dataCurta = (n: number) => new Date(n).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

export function novoConvite(d: Dados, p: Professor, prazo: number): Convite {
  const opcoes = [...new Map([...d.disciplinas.map((x) => x.nome), ...p.disciplinas].map((n) => [chave(n), n])).values()].sort((a, b) => a.localeCompare(b));
  const nomes = new Map(opcoes.map((n) => [chave(n), n]));
  return { id: novoCodigo(), professorId: p.id, nome: p.nome, semestre: d.semestre, prazo, disponibilidade: p.disponibilidade, disciplinas: p.disciplinas.map((n) => nomes.get(chave(n))!), opcoes, enviado: null };
}

/** Prazo de guarda, dito na Política de Privacidade. */
export const MESES_FORMULARIO = 6;
/** Links vencidos há mais que o prazo de guarda. Resposta que ainda não entrou no cadastro espera. */
export function paraApagar(convites: Convite[], respostas: RespostaRecebida[], agora = Date.now()): string[] {
  const d = new Date(agora); d.setMonth(d.getMonth() - MESES_FORMULARIO);
  const esperam = new Set(respostas.filter((r) => !r.aplicada).map((r) => r.id));
  return convites.filter((c) => c.prazo < d.getTime() && !esperam.has(c.id)).map((c) => c.id);
}

/** Tudo o que o sistema guarda sobre um professor, para atender a um pedido de acesso (LGPD, artigo 18). */
export function dadosDoProfessor(d: Dados, id: string, convites: Convite[], respostas: RespostaRecebida[]) {
  const p = d.professores.find((x) => x.id === id)!, an = analisar(d), casa = (c: Casa) => `${DIAS[Number(c[1]) - 1].nome}, ${TURNOS.find((t) => t.id === c[0])!.nome.toLowerCase()}`, meus = new Map(convites.filter((c) => c.professorId === id).map((c) => [c.id, c]));
  return {
    sistema: "CoordenaHub", geradoEm: new Date().toISOString(), nome: p.nome, disciplinas: p.disciplinas, disponibilidade: p.disponibilidade.map(casa), limiteDeHoras: p.limite, maximoDeDias: p.maxDias, umTurnoPorDia: p.umTurno,
    aulas: an.cargas.get(id)!.aulas.map((a) => ({ semestre: d.semestre, disciplina: a.disc.nome, turma: a.codigo, dia: a.aula.dia ? DIAS[a.aula.dia - 1].nome : null, horas: a.horas })),
    formularios: [...meus.values()].map((c) => { const r = respostas.find((x) => x.id === c.id); return { semestre: c.semestre, prazo: new Date(c.prazo).toISOString(), resposta: r ? { quando: new Date(r.quando).toISOString(), disponibilidade: r.disponibilidade.map(casa), disciplinas: r.disciplinas, horasDesejadas: r.horas, observacao: r.obs } : null }; }),
  };
}

export type Situacao = "sem" | "enviar" | "aguarda" | "respondeu" | "vencido";
export interface Envio { prof: Professor; convite: Convite | null; resposta: RespostaRecebida | null; situacao: Situacao }
/** A situação de cada professor neste semestre. */
export function situacoes(d: Dados, convites: Convite[], respostas: RespostaRecebida[], agora = Date.now()): Envio[] {
  const de = new Map<string, Convite>(), r = new Map(respostas.map((x) => [x.id, x]));
  // Havendo mais de um link, vale o respondido; depois, o de maior prazo.
  const peso = (c: Convite) => (r.has(c.id) ? 1e15 : 0) + c.prazo;
  for (const c of convites) { const a = de.get(c.professorId); if (c.semestre === d.semestre && (!a || peso(c) > peso(a))) de.set(c.professorId, c); }
  return d.professores.map((prof) => {
    const convite = de.get(prof.id) ?? null, resposta = (convite && r.get(convite.id)) ?? null;
    return { prof, convite, resposta, situacao: resposta ? "respondeu" : !convite ? "sem" : convite.prazo <= agora ? "vencido" : convite.enviado ? "aguarda" : "enviar" };
  });
}

/** Leva a resposta ao cadastro. Confere tudo de novo: ela veio de quem não fez login. */
export function comResposta(p: Pick<Professor, "disponibilidade" | "disciplinas">, c: Pick<Convite, "opcoes">, r: Resposta): { disponibilidade: Casa[]; disciplinas: string[] } {
  const casas = CASAS.filter((x) => r.disponibilidade.includes(x)), pode = new Set(c.opcoes);
  return { disponibilidade: casas.length ? casas : p.disponibilidade, disciplinas: [...new Set(r.disciplinas)].filter((x) => pode.has(x)).slice(0, MAX_DISCIPLINAS) };
}

export const mensagem = (c: Convite, base?: string) => `Olá, ${c.nome}! Aqui é a coordenação dos cursos de computação da Fametro.

Estamos planejando os horários de ${c.semestre} e gostaríamos de considerar a sua disponibilidade. O formulário é curto e pode ser respondido pelo celular:

${linkDe(c.id, base)}

O prazo é ${dataCurta(c.prazo)}. O link é individual, por isso pedimos que não o encaminhe.

Agradecemos a sua colaboração.`;
