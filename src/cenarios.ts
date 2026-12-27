/**
 * Cenários de distribuição: cada um dá professor e dia a todas as aulas, com um objetivo diferente.
 * Parte de uma solução qualquer e a melhora por trocas (têmpera simulada). Os mesmos dados dão sempre o mesmo resultado.
 */
import { LIMITE_TURNO, analisar, chave, horas, limiteDe, ocupaDia, semelhanca, type AulaCheia } from "./regras";
import type { Casa, Dados, Professor } from "./tipos";

export type Modo = "cheia" | "equilibrada" | "completa";
export const MODOS: { id: Modo; nome: string; texto: string }[] = [
  { id: "cheia", nome: "Carga cheia", texto: "Leva o máximo de professores a 30 h, somando manhã e noite." },
  { id: "equilibrada", nome: "Carga equilibrada", texto: "Divide as horas por igual, conforme a disponibilidade de cada um." },
  { id: "completa", nome: "Completar e corrigir", texto: "Preenche o que falta e resolve os conflitos, mudando o mínimo do que já existe." },
];

/** Área da disciplina, pelo nome. Serve para indicar alguém quando ninguém a tem no cadastro. */
const AREAS: [string, RegExp][] = [
  ["extensão", /projeto integrador|extens/], ["estágio e TCC", /estagio|conclusao de curso|projeto profissional|metodologia/],
  ["inteligência artificial", /inteligencia artificial|aprendizagem|machine|python/], ["segurança", /seguranca|auditoria/],
  ["interface e web", /interface|interacao|ux|front|web|digital/], ["dados", /banco|bancos|dados ii|manipulacao/],
  ["redes e infraestrutura", /rede|cloud|distribuido|paralelo|sistemas operacionais|arquitetura e organizacao/],
  ["eletrônica e física", /fisica|mecanica|eletr|sinais|controle|embarcado|digitais|automacao|desenho tecnico|fenomeno|quimica|ambiente|solidos/],
  ["matemática", /calculo|algebra|probabilidade|estatistica|matematica|pesquisa operacional/],
  ["programação", /program|algoritmo|estrutura|logica|compilador|linguage|back|desenvolvimento|computacao grafica|teoria da computacao|grafos/],
  ["engenharia de software", /software|requisito|teste|qualidade|configuracao|analise|modelagem|agei|sistemas de informacao gerencial/],
  ["gestão", /gestao|gerencia|governanca|negocio|empreend|etica|legislacao|economia|sociedade|tecnologia da informacao|informacao gerencial|risco/],
];
const limpo = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const areasDe = (nome: string) => AREAS.filter(([, r]) => r.test(limpo(nome))).map(([a]) => a);

export type Ligacao = { tipo: "leciona" } | { tipo: "parecida"; com: string } | { tipo: "area"; com: string } | { tipo: "nenhuma" };
/** O que o cadastro diz sobre o professor e a disciplina. */
export function ligacao(p: Pick<Professor, "disciplinas">, nome: string): Ligacao {
  const k = chave(nome);
  if (p.disciplinas.some((x) => chave(x) === k)) return { tipo: "leciona" };
  const perto = p.disciplinas.map((x) => [semelhanca(x, nome), x] as const).sort((a, b) => b[0] - a[0])[0];
  if (perto && perto[0] >= 0.5) return { tipo: "parecida", com: perto[1] };
  const areas = areasDe(nome), mesma = p.disciplinas.find((x) => areasDe(x).some((a) => areas.includes(a)));
  return mesma ? { tipo: "area", com: mesma } : { tipo: "nenhuma" };
}

export interface AConfirmar { id: string; professor: Professor; nome: string; ligacao: Ligacao; aulas: AulaCheia[] }
/** Professor em disciplina que ele não tem no cadastro: a coordenação precisa confirmar ou trocar. */
export function aConfirmar(aulas: AulaCheia[]): AConfirmar[] {
  const m = new Map<string, AConfirmar>();
  for (const a of aulas) {
    if (!a.prof || a.junto) continue;
    const id = `${a.prof.id}/${chave(a.disc.nome)}`, tem = m.get(id);
    if (tem) { tem.aulas.push(a); continue; }
    const l = ligacao(a.prof, a.disc.nome);
    if (l.tipo !== "leciona") m.set(id, { id, professor: a.prof, nome: a.disc.nome, ligacao: l, aulas: [a] });
  }
  return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome) || a.professor.nome.localeCompare(b.professor.nome));
}
/** Põe cada disciplina no cadastro de quem vai dá-la. */
export function confirmar(d: Dados, l: AConfirmar[]): Dados {
  return { ...d, professores: d.professores.map((p) => { const novas = l.filter((x) => x.professor.id === p.id).map((x) => x.nome); return novas.length ? { ...p, disciplinas: [...p.disciplinas, ...novas].sort((a, b) => a.localeCompare(b)) } : p; }) };
}

const sortear = (semente: number) => () => { semente = (semente + 0x6d2b79f5) | 0; let t = Math.imul(semente ^ (semente >>> 15), 1 | semente); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const CHOQUE = 4000, NIVEL = { leciona: 0, parecida: 1, area: 2, nenhuma: 3 };
/** Custo de cada ligação. Só pesa mais quando alguém no cadastro leciona a disciplina. */
const CUSTO = [0, 60, 90, 260], COM_DONO = 900, MUDAR_PROF = 400, MUDAR_DIA = 200;

export interface Opcoes { /** Aulas que podem mudar. As outras ficam como estão. */ escopo: (a: AulaCheia) => boolean; /** Mantém professor e dia já definidos e só completa. "Completar e corrigir" ignora: ele pode mudar, mas evita. */ manter: boolean }

export function gerarCenario(d: Dados, modo: Modo, o: Opcoes): Dados {
  const r = montar(d, modo, { ...o, manter: o.manter && modo !== "completa" });
  const faltam = (x: Dados) => analisar(x).aulas.filter((a) => !a.prof && o.escopo(a)).length, n = faltam(r);
  if (!n || modo === "completa") return r;
  // Sobrou alguma: abre espaço para ela, mudando pouco do que o cenário montou.
  const eram = new Set(d.aulas.filter((a) => a.professorId).map((a) => a.id)), s = montar(r, "completa", { escopo: (a) => o.escopo(a) && !(o.manter && eram.has(a.aula.id)), manter: false });
  return faltam(s) < n ? s : r;
}
function montar(d: Dados, modo: Modo, { escopo, manter }: Opcoes): Dados {
  const an = analisar(d), guias = an.aulas.filter((a) => !a.junto), P = d.professores.length;
  if (!P || !guias.length) return d;
  const turmaN = new Map(d.turmas.map((t, i) => [t.id, i])), salaN = new Map(d.salas.map((s, i) => [s.id, i])), profN = new Map(d.professores.map((p, i) => [p.id, i]));
  const junto = new Map<string, AulaCheia[]>();
  for (const a of an.aulas) if (a.aula.juntoDe && a.junto) junto.set(a.aula.juntoDe, [...(junto.get(a.aula.juntoDe) ?? []), a]);
  const disp = d.professores.map((p) => new Set<Casa>(p.disponibilidade)), limites = d.professores.map(limiteDe);
  const pode = d.professores.map((_, i) => Array.from({ length: 14 }, (_, s) => { const turno = s < 7 ? "M" : "N", dia = s % 7; return dia > 0 && (disp[i].size ? disp[i].has(`${turno}${dia}` as Casa) : dia < 6); }));
  /** Horas que cabem nos dias que o professor marcou, até o limite dele. */
  const cabem = d.professores.map((p, i) => {
    const livres = [0, 7].map((b) => pode[i].slice(b, b + 7).filter(Boolean).length), dias = p.maxDias ?? 6;
    return Math.max(3, Math.min(limites[i], p.umTurno ? Math.min(6, dias) * 3 : LIMITE_TURNO * 2, livres.reduce((n, x) => n + Math.min(LIMITE_TURNO, Math.min(x, dias) * 3), 0)));
  });

  const nomes = [...new Set(guias.map((a) => chave(a.disc.nome)))], nomeN = new Map(nomes.map((k, i) => [k, i]));
  const primeira = new Map(guias.map((a) => [chave(a.disc.nome), a.disc.nome]));
  const nivel = nomes.map((k) => d.professores.map((p) => NIVEL[ligacao(p, primeira.get(k)!).tipo]));
  const temDono = nivel.map((l) => l.includes(0));
  /** Quem tentar para cada disciplina: do mais ligado a ela ao menos. */
  const opcoes = nivel.map((l) => { const niveis = [0, 1, 2, 3].map((n) => l.flatMap((x, i) => (x === n ? [i] : []))); const bons = niveis[0].length ? niveis[0] : [...niveis[1], ...niveis[2]]; return { bons: bons.length ? bons : niveis[3], todos: d.professores.map((_, i) => i) }; });

  const itens = guias.map((a) => {
    const segue = junto.get(a.aula.id) ?? [], solta = escopo(a) && segue.every(escopo), ead = a.disc.modalidade === "EAD";
    return { a, b: a.turma.turno === "M" ? 0 : 7, ead, pre: a.disc.modalidade === "PRE", h: d.contam.includes(a.disc.modalidade) ? a.horas : 0, k: nomeN.get(chave(a.disc.nome))!, sala: ead || !a.sala ? -1 : salaN.get(a.sala.id)!,
      turmas: ead ? [] : [a.turma.id, ...segue.map((x) => x.turma.id)].map((t) => turmaN.get(t)!),
      livreProf: solta && !(manter && a.prof), livreDia: solta && !ead && !(manter && a.aula.dia), p: a.prof ? profN.get(a.prof.id)! : -1, dia: a.aula.dia && ocupaDia(a) ? a.aula.dia : 0 };
  });
  type Item = (typeof itens)[number];
  const minimo = modo === "completa", eraProf = new Map(itens.map((x) => [x, x.p])), eraDia = new Map(itens.map((x) => [x, x.dia]));
  const naCasa = new Int16Array(P * 14), naTurma = new Int16Array(d.turmas.length * 7), naSala = new Int16Array(d.salas.length * 14), hTurno = new Float64Array(P * 2), nEad = new Int16Array(P), pares = new Int16Array(nomes.length * P);
  const porTurma: Item[][] = d.turmas.map(() => []);
  for (const x of itens) for (const t of x.turmas) porTurma[t].push(x);

  // Equilibrada: quem tem menos disponibilidade recebe na mesma proporção.
  const peso = cabem.map((c) => 30 / c);
  const carga = (p: number) => {
    const h = hTurno[p * 2] + hTurno[p * 2 + 1], passa = Math.max(0, h - limites[p]) + Math.max(0, hTurno[p * 2] - LIMITE_TURNO) + Math.max(0, hTurno[p * 2 + 1] - LIMITE_TURNO);
    const forma = modo === "cheia" ? -1.1 * h * h * peso[p] : modo === "equilibrada" ? 1.6 * h * h * peso[p] : 0.08 * h * h * peso[p];
    let dias = 0;
    for (let n = 1; n < 7; n++) { const m = naCasa[p * 14 + n], t = naCasa[p * 14 + 7 + n]; if (m || t) dias++; }
    let mais = 0;
    const prof = d.professores[p];
    if (prof.maxDias !== null) mais += Math.max(0, dias - prof.maxDias) * CHOQUE;
    if (prof.umTurno) for (let n = 1; n < 7; n++) if (naCasa[p * 14 + n] && naCasa[p * 14 + 7 + n]) mais += CHOQUE;
    return forma + passa * CHOQUE + mais + dias * 2 + nEad[p] * nEad[p] * 4;
  };
  /** Põe ou tira um item do quadro e devolve quanto o custo muda. */
  const por = (x: Item, sinal: 1 | -1) => {
    let c = 0;
    const { p, dia, k, b } = x;
    if (p < 0) c += CHOQUE * 2;
    else {
      const n = nivel[k][p];
      if (x.livreProf && !(minimo && eraProf.get(x) === p)) c += CUSTO[n] + (n && temDono[k] ? COM_DONO : 0);
      const par = k * P + p;
      if (n) { if (sinal > 0 ? !pares[par] : pares[par] === 1) c += 25; pares[par] += sinal; }
    }
    if (!dia && !x.ead) c += x.pre ? CHOQUE : 700;
    if (minimo) { const ep = eraProf.get(x)!, ed = eraDia.get(x)!; if (ep >= 0 && ep !== p) c += MUDAR_PROF; if (ed && ed !== dia) c += MUDAR_DIA; }
    let delta = c * sinal;
    if (dia) {
      if (dia === 6 && x.livreDia) delta += 40 * sinal;
      for (const t of x.turmas) { const i = t * 7 + dia; delta += CHOQUE * (sinal > 0 ? naTurma[i] : 1 - naTurma[i]); naTurma[i] += sinal; }
      if (x.sala >= 0) { const i = x.sala * 14 + b + dia; delta += CHOQUE * (sinal > 0 ? naSala[i] : 1 - naSala[i]); naSala[i] += sinal; }
    }
    if (p >= 0) {
      delta -= carga(p);
      hTurno[p * 2 + (b ? 1 : 0)] += x.h * sinal;
      if (x.ead) nEad[p] += sinal;
      if (dia) { const i = p * 14 + b + dia; delta += CHOQUE * (sinal > 0 ? naCasa[i] : 1 - naCasa[i]) + (pode[p][b + dia] ? 0 : CHOQUE * sinal); naCasa[i] += sinal; }
      delta += carga(p);
    }
    return delta;
  };

  const acaso = sortear(20271), livres = itens.filter((x) => x.livreProf || x.livreDia), um = <T,>(l: T[]) => l[Math.floor(acaso() * l.length)];
  if (!livres.length) return d;
  for (const x of itens) { if (x.livreProf && !(minimo && x.p >= 0)) x.p = um(opcoes[x.k].bons); if (x.livreDia && !minimo) x.dia = 0; por(x, 1); }
  const passos = Math.min(700000, 60000 + livres.length * 2200), T0 = 900, T1 = 1.5;
  let custo = 0, melhor = 0, guarda: [number, number][] = itens.map((x) => [x.p, x.dia]);
  for (let i = 0; i < passos; i++) {
    const T = T0 * (T1 / T0) ** (i / passos), x = um(livres), r = acaso();
    let y: Item | undefined, np = x.p, nd = x.dia, yp = -1, yd = 0;
    if (x.livreProf && (r < 0.5 || !x.livreDia)) np = um(acaso() < 0.96 ? opcoes[x.k].bons : opcoes[x.k].todos);
    const ep = eraProf.get(x)!, ed = eraDia.get(x)!, volta = minimo && ep >= 0 && acaso() < 0.4;
    if (volta) { if (x.livreProf) np = ep; if (x.livreDia && ed) nd = ed; }
    if (volta) { if (nd && nd !== x.dia) { const n = nd; y = porTurma[x.turmas[0]].find((o) => o !== x && o.dia === n && o.livreDia); if (y) { yp = y.p; yd = x.dia; } } }
    else if (x.livreDia && (r >= 0.35 || !x.livreProf)) {
      // Prefere um dia em que o professor pode e está livre.
      const casas = [1, 2, 3, 4, 5, 6].filter((n) => pode[np][x.b + n] && !naCasa[np * 14 + x.b + n]);
      nd = casas.length && acaso() < 0.85 ? um(casas) : 1 + Math.floor(acaso() * 5);
      if (!x.pre && acaso() < 0.04) nd = 0;
      // A turma já tem aula nesse dia: as duas trocam de lugar.
      if (nd && nd !== x.dia) { const n = nd; y = porTurma[x.turmas[0]].find((o) => o !== x && o.dia === n && o.livreDia); if (y) { yp = y.p; yd = x.dia; } }
    } else if (r > 0.4 && x.livreProf) { const o = um(livres); if (o !== x && o.livreProf && o.k === x.k) { y = o; np = o.p; yp = x.p; yd = o.dia; } }
    if (np === x.p && nd === x.dia) continue;
    const antes = [x.p, x.dia, y?.p ?? 0, y?.dia ?? 0];
    let delta = por(x, -1);
    if (y) delta += por(y, -1);
    x.p = np; x.dia = nd; delta += por(x, 1);
    if (y) { y.p = yp; y.dia = yd; delta += por(y, 1); }
    if (delta <= 0 || acaso() < Math.exp(-delta / T)) { custo += delta; if (custo < melhor - 1e-6 && i > passos * 0.6) { melhor = custo; guarda = itens.map((z) => [z.p, z.dia]); } }
    else { por(x, -1); if (y) por(y, -1); [x.p, x.dia] = antes; if (y) { [, , y.p, y.dia] = antes; por(y, 1); } por(x, 1); }
  }
  const novo = new Map(itens.flatMap((x, i) => (x.livreProf || x.livreDia ? [[x.a.aula.id, { professorId: guarda[i][0] >= 0 ? d.professores[guarda[i][0]].id : null, dia: x.ead ? x.a.aula.dia : guarda[i][1] || null }] as const] : [])));
  return limpar({ ...d, aulas: d.aulas.map((a) => { const n = novo.get(a.id); return n ? { ...a, ...n } : a; }) }, itens.filter((x) => x.livreProf).map((x) => x.a.aula.id), new Set(itens.filter((x) => x.livreDia).map((x) => x.a.aula.id)));
}

/** O que não coube sem conflito fica sem professor, para a pessoa decidir. Nenhum cenário cria conflito. */
function limpar(d: Dados, ids: string[], diaLivre: Set<string>): Dados {
  for (let sobra = ids; ; ) {
    const an = analisar(d), ruim = sobra.map((id) => an.porId.get(id)!).find((a) => a.prof && (a.alertas.length || an.cargas.get(a.prof.id)!.alerta));
    if (!ruim) return d;
    d = { ...d, aulas: d.aulas.map((a) => (a.id === ruim.aula.id ? { ...a, professorId: null, dia: diaLivre.has(a.id) ? null : a.dia } : a)) };
    sobra = sobra.filter((id) => id !== ruim.aula.id);
  }
}

export interface MedidaCenario { com: number; total: number; semDia: number; conflitos: number; /** Professores na maior carga que cabe nas regras: 27 h ou mais, ou o limite deles. */ cheios: number; semAula: number; menor: number; maior: number; media: number; novas: number }
export function medirCenario(d: Dados, serve: (a: AulaCheia) => boolean = () => true): MedidaCenario {
  const an = analisar(d), aulas = an.aulas.filter(serve), h = d.professores.map((p) => ({ p, c: an.cargas.get(p.id)! })), com = h.filter((x) => x.c.horas > 0).map((x) => x.c.horas);
  return { com: aulas.filter((a) => a.prof).length, total: aulas.length, semDia: aulas.filter((a) => !a.aula.dia && a.disc.modalidade !== "EAD").length, conflitos: an.conflitos.length,
    cheios: h.filter((x) => x.c.horas >= Math.min(27, limiteDe(x.p))).length, semAula: h.filter((x) => !x.c.horas).length, menor: Math.min(...com, com.length ? 99 : 0), maior: Math.max(0, ...com), media: com.reduce((a, b) => a + b, 0) / (com.length || 1), novas: aConfirmar(aulas).reduce((n, x) => n + x.aulas.length, 0) };
}

/** Horas a distribuir contra horas que os professores podem dar: diz se é possível encher a carga de todos. */
export function capacidade(d: Dados) {
  const an = analisar(d), demanda = an.aulas.reduce((n, a) => n + (a.junto || !d.contam.includes(a.disc.modalidade) ? 0 : a.horas), 0), oferta = d.professores.reduce((n, p) => n + limiteDe(p), 0);
  return { demanda, oferta, texto: `São ${horas(demanda)} de aula por semana e ${horas(oferta)} de limite somado dos professores.` };
}
