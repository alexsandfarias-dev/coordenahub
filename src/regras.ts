/** Regras da distribuição. Funções puras: não conhecem tela nem armazenamento. */
import { DIAS, noDia, type Aula, type Casa, type Dados, type Disciplina, type Modalidade, type Professor, type Sala, type Turma, type Turno } from "./tipos";

export const SEMANAS = 22;
/** 66 h em 22 semanas = 3 h. Arredonda para meia hora. */
export const horasSemana = (ch: number) => Math.max(0.5, Math.round((ch / SEMANAS) * 2) / 2);
/** Quanto cada uma vale na carga do professor, por semana, qualquer que seja a carga da disciplina. EAD não soma e segue a carga dela. */
const HORAS: Partial<Record<Modalidade, number>> = { PRE: 3, EXT: 4, EST: 3, TCC: 3 };
export const horasDe = (d: Pick<Disciplina, "modalidade" | "ch">) => HORAS[d.modalidade] ?? horasSemana(d.ch);
/** Não há aula à tarde: cinco aulas de manhã e cinco à noite. */
export const LIMITE_TURNO = 15, LIMITE = 30;
/** O limite geral vale para todos; a ficha só pode reduzi-lo. */
export const limiteDe = (p: Pick<Professor, "limite">) => Math.min(p.limite ?? LIMITE, LIMITE);
const NO_TURNO = { M: "de manhã", N: "à noite" };
export const horas = (n: number) => `${n.toLocaleString("pt-BR")} h`;

export const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const LIGACOES = new Set(["de", "da", "do", "das", "dos", "e", "em", "a", "o", "para", "com", "no", "na", "ao"]);
const chaves = new Map<string, string>();
/** "Projetos de Bancos de Dados" e "Projeto de Banco de Dados" viram a mesma chave. "I" e "II" não. */
export function chave(nome: string) {
  let k = chaves.get(nome);
  if (k === undefined) chaves.set(nome, (k = calcularChave(nome)));
  return k;
}
const calcularChave = (nome: string) =>
  (semAcento(nome.replace(/\(.*?\)/g, " ")).match(/[a-z0-9]+/g) ?? []).filter((p) => !LIGACOES.has(p)).map((p) => (p.length > 3 && p.endsWith("s") ? p.slice(0, -1) : p)).join(" ");

/** 0 a 1: proporção de palavras em comum. */
export function semelhanca(a: string, b: string) {
  const x = new Set(chave(a).split(" ")), y = new Set(chave(b).split(" "));
  const comuns = [...x].filter((p) => y.has(p)).length;
  return comuns / (x.size + y.size - comuns);
}

/** Semestre em que a turma entrou: 5º período em 2027.1 entrou em 2025.1. */
export function entrada(d: Dados, periodo: number) {
  const [ano, sem] = d.semestre.split(".").map(Number), meio = ano * 2 + (sem - 1) - (periodo - 1);
  return `${Math.floor(meio / 2)}.${(meio % 2) + 1}`;
}
/** Código usado pela faculdade: ADS262N01 = ADS, entrada 2026.2, noturno, turma 01. */
export function codigoTurma(d: Dados, t: Turma) {
  const sigla = d.cursos.find((c) => c.id === t.cursoId)?.sigla ?? "?";
  return `${sigla}${entrada(d, t.periodo).slice(2).replace(".", "")}${t.turno}${String(t.numero).padStart(2, "0")}`;
}

/** "204" vira "Sala 204"; "Laboratório 1" fica como está. */
export const nomeSala = (s: Sala) => (/^\d/.test(s.nome) ? `Sala ${s.nome}` : s.nome);

export interface AulaCheia { aula: Aula; turma: Turma; disc: Disciplina; prof: Professor | null; codigo: string; horas: number; alertas: string[];
  /** Código da turma principal, quando assiste junto. */
  junto: string | null;
  /** A da aula ou, sem ela, a da turma; EAD não ocupa a da turma. Quem assiste junto vai para a sala da principal. */
  sala: Sala | null }
export interface Carga { horas: number; porTurno: Record<Turno, number>; aulas: AulaCheia[]; alerta: string | null }
export interface Analise { aulas: AulaCheia[]; porId: Map<string, AulaCheia>; cargas: Map<string, Carga>; conflitos: { texto: string; aula: AulaCheia | null; profId: string | null; /** Cursos envolvidos. */ cursos: string[] }[] }

const agrupar = <T,>(itens: T[], por: (i: T) => string | null) => {
  const m = new Map<string, T[]>();
  for (const i of itens) { const k = por(i); if (k) m.set(k, [...(m.get(k) ?? []), i]); }
  return m;
};

/** EAD não ocupa sala nem horário: com ou sem dia marcado, não choca com nada. */
export const ocupaDia = (a: Pick<AulaCheia, "aula" | "disc">) => !!a.aula.dia && a.disc.modalidade !== "EAD";

export function analisar(d: Dados): Analise {
  const turmas = new Map(d.turmas.map((t) => [t.id, t]));
  const discs = new Map(d.disciplinas.map((x) => [x.id, x]));
  const profs = new Map(d.professores.map((p) => [p.id, p]));
  const salas = new Map(d.salas.map((s) => [s.id, s]));
  const codigos = new Map(d.turmas.map((t) => [t.id, codigoTurma(d, t)]));
  const porAula = new Map(d.aulas.map((a) => [a.id, a]));
  const aulas: AulaCheia[] = d.aulas.flatMap((crua) => {
    const guia = crua.juntoDe ? porAula.get(crua.juntoDe) : undefined;
    const aula = guia ? { ...crua, professorId: guia.professorId, dia: guia.dia } : crua;
    const turma = turmas.get(aula.turmaId), disc = discs.get(aula.disciplinaId);
    if (!turma || !disc) return [];
    return [{ aula, turma, disc, prof: profs.get(aula.professorId ?? "") ?? null, codigo: codigos.get(turma.id)!, horas: horasDe(disc), alertas: [], junto: guia ? codigos.get(guia.turmaId) ?? null : null, sala: salas.get((guia ?? crua).salaId ?? (disc.modalidade === "EAD" ? null : turmas.get((guia ?? crua).turmaId)?.salaId) ?? "") ?? null }];
  });
  const conflitos: Analise["conflitos"] = [], cursosDe = (l: AulaCheia[]) => [...new Set(l.map((a) => a.turma.cursoId))];

  for (const grupo of agrupar(aulas, (a) => (ocupaDia(a) ? `${a.turma.id}/${a.aula.dia}` : null)).values()) {
    if (grupo.length < 2) continue;
    for (const a of grupo) a.alertas.push(`A turma também tem ${grupo.find((x) => x !== a)!.disc.nome} ${noDia(a.aula.dia!)}.`);
    conflitos.push({ texto: `${grupo[0].codigo} tem ${grupo.length} disciplinas ${noDia(grupo[0].aula.dia!)}.`, aula: grupo[0], profId: null, cursos: cursosDe(grupo) });
  }
  for (const grupo of agrupar(aulas, (a) => (a.prof && ocupaDia(a) && !a.junto ? `${a.prof.id}/${a.turma.turno}${a.aula.dia}` : null)).values()) {
    if (grupo.length < 2) continue;
    for (const a of grupo) a.alertas.push(`${a.prof!.nome} também está com ${grupo.find((x) => x !== a)!.codigo} ${noDia(a.aula.dia!)}.`);
    conflitos.push({ texto: `${grupo[0].prof!.nome} está em ${grupo.length} turmas ${noDia(grupo[0].aula.dia!)} ${grupo[0].turma.turno === "M" ? "de manhã" : "à noite"}.`, aula: grupo[0], profId: null, cursos: cursosDe(grupo) });
  }
  for (const grupo of agrupar(aulas, (a) => (a.sala && ocupaDia(a) && !a.junto ? `${a.sala.id}/${a.turma.turno}${a.aula.dia}` : null)).values()) {
    if (new Set(grupo.map((a) => a.turma.id)).size < 2) continue; // duas da mesma turma no dia já é outro aviso
    for (const a of grupo) a.alertas.push(`${nomeSala(a.sala!)} também está com ${grupo.find((x) => x.turma.id !== a.turma.id)!.codigo} ${noDia(a.aula.dia!)}.`);
    conflitos.push({ texto: `${nomeSala(grupo[0].sala!)} tem ${new Set(grupo.map((a) => a.turma.id)).size} turmas ${noDia(grupo[0].aula.dia!)} ${grupo[0].turma.turno === "M" ? "de manhã" : "à noite"}.`, aula: grupo[0], profId: null, cursos: cursosDe(grupo) });
  }
  const cargas = new Map<string, Carga>(d.professores.map((p) => [p.id, { horas: 0, porTurno: { M: 0, N: 0 }, aulas: [], alerta: null }]));
  for (const a of aulas) {
    if (!a.prof || a.junto) continue;
    const c = cargas.get(a.prof.id)!;
    if (d.contam.includes(a.disc.modalidade)) { c.horas += a.horas; c.porTurno[a.turma.turno] += a.horas; }
    c.aulas.push(a);
    if (a.aula.dia && ocupaDia(a) && a.prof.disponibilidade.length && !a.prof.disponibilidade.includes(`${a.turma.turno}${a.aula.dia}`)) {
      const texto = `${a.prof.nome} não pode ${noDia(a.aula.dia)} ${a.turma.turno === "M" ? "de manhã" : "à noite"}.`;
      a.alertas.push(texto);
      conflitos.push({ texto, aula: a, profId: null, cursos: [a.turma.cursoId] });
    }
  }
  for (const p of d.professores) {
    const c = cargas.get(p.id)!, dias = agrupar(c.aulas, (a) => (ocupaDia(a) ? String(a.aula.dia) : null));
    if (p.umTurno) for (const [dia, l] of dias) if (new Set(l.map((a) => a.turma.turno)).size > 1) {
      const texto = `${p.nome} não dá aula de manhã e à noite no mesmo dia, e tem as duas ${noDia(Number(dia))}.`;
      for (const a of l) a.alertas.push(texto);
      conflitos.push({ texto, aula: l[0], profId: null, cursos: cursosDe(l) });
    }
    if (p.maxDias !== null && dias.size > p.maxDias) {
      c.alerta = `${p.nome} está em ${dias.size} dias e o máximo é ${p.maxDias}.`;
      conflitos.push({ texto: c.alerta, aula: null, profId: p.id, cursos: cursosDe(c.aulas) });
    }
    const cheios = (["M", "N"] as const).filter((t) => c.porTurno[t] > LIMITE_TURNO).map((t) => `${p.nome} está com ${horas(c.porTurno[t])} ${NO_TURNO[t]} e o máximo por turno é ${horas(LIMITE_TURNO)}.`);
    if (c.horas > limiteDe(p) && limiteDe(p) < LIMITE) cheios.unshift(`${p.nome} está com ${horas(c.horas)} e o limite é ${horas(limiteDe(p))}.`);
    for (const texto of cheios.reverse()) {
      c.alerta = c.alerta ? `${texto} ${c.alerta}` : texto;
      conflitos.push({ texto, aula: null, profId: p.id, cursos: cursosDe(c.aulas) });
    }
  }
  return { aulas, porId: new Map(aulas.map((a) => [a.aula.id, a])), cargas, conflitos };
}

export type EstadoDia = "livre" | "ocupado" | "indisponivel" | "turma";
export interface Candidato { prof: Professor; leciona: boolean; parecida: string | null; atual: boolean; horas: number; horasDepois: number; /** Por que não cabe na carga dele. Vazio: cabe. */ excesso: string; dias: { n: number; estado: EstadoDia; motivo: string }[] }

export function candidatos(d: Dados, an: Analise, alvo: AulaCheia): Candidato[] {
  const k = chave(alvo.disc.nome);
  const grupo = an.aulas.filter((a) => a === alvo || a.aula.juntoDe === alvo.aula.id), turmas = new Set(grupo.map((a) => a.turma.id));
  const soma = d.contam.includes(alvo.disc.modalidade) ? alvo.horas : 0;
  const diasDaTurma = new Map(an.aulas.filter((a) => turmas.has(a.turma.id) && !grupo.includes(a) && ocupaDia(a)).map((a) => [a.aula.dia!, a]));
  const naSala = new Map(alvo.sala ? an.aulas.filter((a) => a.sala === alvo.sala && ocupaDia(a) && !a.junto && !grupo.includes(a) && !turmas.has(a.turma.id) && a.turma.turno === alvo.turma.turno).map((a) => [a.aula.dia!, a]) : []);
  return d.professores
    .map((prof): Candidato => {
      const carga = an.cargas.get(prof.id)!;
      const atual = alvo.prof?.id === prof.id;
      const diasDele = new Set(carga.aulas.filter((a) => a !== alvo && ocupaDia(a)).map((a) => a.aula.dia!));
      const horasDepois = carga.horas + (atual ? 0 : soma);
      const noTurno = carga.porTurno[alvo.turma.turno] + (atual ? 0 : soma);
      const leciona = prof.disciplinas.some((x) => chave(x) === k);
      return {
        prof, atual, horas: carga.horas, horasDepois,
        leciona, parecida: leciona ? null : prof.disciplinas.map((x) => [semelhanca(x, alvo.disc.nome), x] as const).filter(([s]) => s >= 0.5).sort((x, y) => y[0] - x[0])[0]?.[1] ?? null,
        excesso: horasDepois > limiteDe(prof) && limiteDe(prof) < LIMITE ? `${horas(horasDepois)}, acima do limite de ${horas(limiteDe(prof))}` : noTurno > LIMITE_TURNO ? `${horas(noTurno)} ${NO_TURNO[alvo.turma.turno]}, acima do máximo de ${horas(LIMITE_TURNO)} por turno` : "",
        dias: DIAS.map(({ n, nome }) => {
          if (alvo.disc.modalidade === "EAD") return { n, estado: "livre", motivo: `Atribuir ${noDia(n)}` };
          const outra = carga.aulas.find((a) => a !== alvo && ocupaDia(a) && a.aula.dia === n && a.turma.turno === alvo.turma.turno);
          if (outra) return { n, estado: "ocupado", motivo: `${nome}: já está com ${outra.codigo}` };
          if (prof.disponibilidade.length && !prof.disponibilidade.includes(`${alvo.turma.turno}${n}` as Casa)) return { n, estado: "indisponivel", motivo: `${nome}: professor não pode` };
          if (prof.umTurno && carga.aulas.some((a) => a !== alvo && ocupaDia(a) && a.aula.dia === n && a.turma.turno !== alvo.turma.turno)) return { n, estado: "indisponivel", motivo: `${nome}: já dá aula no outro turno` };
          if (prof.maxDias !== null && diasDele.size >= prof.maxDias && !diasDele.has(n)) return { n, estado: "indisponivel", motivo: `${nome}: já está em ${diasDele.size === 1 ? "1 dia" : `${diasDele.size} dias`}` };
          if (diasDaTurma.has(n)) return { n, estado: "turma", motivo: `${nome}: a turma tem ${diasDaTurma.get(n)!.disc.nome}` };
          if (naSala.has(n)) return { n, estado: "turma", motivo: `${nome}: ${nomeSala(alvo.sala!)} está com ${naSala.get(n)!.codigo}` };
          return { n, estado: "livre", motivo: `Atribuir ${noDia(n)}` };
        }),
      };
    })
    .sort((a, b) =>
      Number(b.atual) - Number(a.atual) || Number(b.leciona) - Number(a.leciona) || Number(!!b.parecida) - Number(!!a.parecida) || Number(!!a.excesso) - Number(!!b.excesso) ||
      Number(b.dias.some((x) => x.estado === "livre")) - Number(a.dias.some((x) => x.estado === "livre")) || a.horas - b.horas || a.prof.nome.localeCompare(b.prof.nome));
}

/** Sábado só entra por escolha: o sistema não o usa para quem não o marcou. */
const primeiroLivre = (c: Candidato) => c.dias.find((d) => d.estado === "livre" && (d.n < 6 || c.prof.disponibilidade.length))?.n;
/** O dia em que o candidato assume a aula: o que ela já tem ou o primeiro livre. Nulo se ela não ocupa um dia; indefinido se ele não pode. */
export const diaPara = (a: AulaCheia, c: Candidato): number | null | undefined => (a.aula.dia ? (c.dias[a.aula.dia - 1].estado === "livre" ? a.aula.dia : undefined) : a.disc.modalidade === "PRE" ? primeiroLivre(c) : null);

export interface Proposta { aulaId: string; professorId: string; dia: number | null; parecida: string }
export interface Plano { dados: Dados; feitas: number; propostas: Proposta[]; semNinguem: number }

/**
 * Completa só o que está vazio, sem criar conflito e sem mexer no que já foi decidido.
 * Respeita o máximo por turno e por semana de cada professor.
 * Quem leciona disciplina de nome parecido não entra direto: vira proposta para a pessoa aprovar.
 */
export function planejar(d: Dados, escopo: (a: AulaCheia) => boolean): Plano {
  let atual = d;
  const inicio = analisar(d);
  const incompleta = (a: AulaCheia) => !a.junto && (!a.prof || (a.disc.modalidade === "PRE" && !a.aula.dia));
  const cabe = (c: Candidato) => !c.excesso;
  /** Dia em que o candidato pode assumir a aula; undefined se não há. */
  const diaPara = (a: AulaCheia, c: Candidato, fixo: number | null): number | null | undefined => {
    if (fixo) return c.dias[fixo - 1].estado === "livre" ? fixo : undefined;
    return a.disc.modalidade === "PRE" ? primeiroLivre(c) : null;
  };
  const por = (id: string, professorId: string, dia: number | null) => { atual = { ...atual, aulas: atual.aulas.map((x) => (x.id === id ? { ...x, professorId, dia } : x)) }; };
  const tentar = (id: string, serve: (c: Candidato) => boolean) => {
    const an = analisar(atual), a = an.porId.get(id)!;
    for (const c of candidatos(atual, an, a)) {
      if (a.prof ? !c.atual : !serve(c) || !cabe(c)) continue;
      const dia = diaPara(a, c, a.aula.dia);
      if (dia !== undefined) { por(id, c.prof.id, dia); return c; }
    }
    return null;
  };
  // Primeiro as que têm menos professores possíveis: são as mais difíceis de encaixar.
  const fila = inicio.aulas.filter((a) => escopo(a) && incompleta(a))
    .map((a) => ({ id: a.aula.id, tinhaProf: !!a.prof, tinhaDia: a.aula.dia, opcoes: a.prof ? 0 : candidatos(d, inicio, a).filter((c) => c.leciona).length }))
    .sort((a, b) => a.opcoes - b.opcoes);
  const feitas = fila.filter((x) => tentar(x.id, (c) => c.leciona));

  const dividir = () => {
    // Divide melhor: passa aulas de quem está mais carregado para quem também leciona e tem menos horas.
    for (let volta = 0; volta < 4; volta++) {
      let mudou = false;
      for (const x of feitas) {
        if (x.tinhaProf) continue;
        const an = analisar(atual), a = an.porId.get(x.id)!, de = an.cargas.get(a.prof!.id)!.horas;
        const op = candidatos(atual, an, a).filter((c) => !c.atual && c.leciona && cabe(c) && c.horasDepois < de).sort((p, q) => p.horas - q.horas)
          .map((c) => ({ c, dia: diaPara(a, c, a.aula.dia) ?? (x.tinhaDia ? undefined : diaPara(a, c, null)) })).find((o) => o.dia !== undefined);
        if (op) { por(x.id, op.c.prof.id, op.dia ?? null); mudou = true; }
      }
      if (!mudou) break;
    }
  };
  // Dividir abre espaço em quem estava cheio: tenta de novo o que sobrou, até não caber mais nada.
  for (let novas = feitas; novas.length; feitas.push(...novas)) {
    dividir();
    novas = fila.filter((x) => !feitas.includes(x) && tentar(x.id, (c) => c.leciona));
  }

  const dados = atual, ids = new Set(feitas.map((x) => x.id)), propostas: Proposta[] = [];
  const restantes = fila.filter((x) => !ids.has(x.id));
  // As propostas são montadas juntas, uma sobre a outra: aprovar qualquer parte delas não cria conflito.
  for (const x of restantes) {
    if (x.tinhaProf) continue;
    const c = tentar(x.id, (k) => !!k.parecida);
    if (c) propostas.push({ aulaId: x.id, professorId: c.prof.id, dia: atual.aulas.find((a) => a.id === x.id)!.dia, parecida: c.parecida! });
  }
  return { dados, feitas: feitas.length, propostas, semNinguem: restantes.length - propostas.length };
}
export const aprovar = (d: Dados, propostas: Proposta[]): Dados => ({ ...d, aulas: d.aulas.map((a) => { const p = propostas.find((x) => x.aulaId === a.id); return p ? { ...a, professorId: p.professorId, dia: p.dia } : a; }) });

export interface SemDono { chave: string; nome: string; aulas: AulaCheia[] }
/** Aulas sem professor cuja disciplina ninguém leciona no cadastro, reunidas por disciplina. O preenchimento não alcança nenhuma delas. */
export function semQuemLecione(d: Dados, an: Analise, escopo: (a: AulaCheia) => boolean): SemDono[] {
  const lecionadas = new Set(d.professores.flatMap((p) => p.disciplinas.map(chave)));
  const grupos = agrupar(an.aulas.filter((a) => !a.prof && !a.junto && escopo(a)), (a) => chave(a.disc.nome));
  return [...grupos].filter(([k]) => !lecionadas.has(k)).map(([k, aulas]) => ({ chave: k, nome: aulas[0].disc.nome, aulas })).sort((a, b) => b.aulas.length - a.aulas.length || a.nome.localeCompare(b.nome));
}
/**
 * Põe cada disciplina no cadastro do professor escolhido (chave → professor) e distribui as aulas dela.
 * As que passam do máximo do professor continuam sem ninguém.
 */
export function escolherPorDisciplina(d: Dados, grupos: SemDono[], escolhas: Record<string, string>): Dados {
  const feitos = grupos.filter((g) => d.professores.some((p) => p.id === escolhas[g.chave])), ids = new Set(feitos.flatMap((g) => g.aulas.map((a) => a.aula.id)));
  if (!feitos.length) return d;
  const professores = d.professores.map((p) => { const novas = feitos.filter((g) => escolhas[g.chave] === p.id).map((g) => g.nome); return novas.length ? { ...p, disciplinas: [...p.disciplinas, ...novas] } : p; });
  return planejar({ ...d, professores }, (a) => ids.has(a.aula.id)).dados;
}
