/** O que a aplicação precisa de um banco de documentos. Uma implementação usa o Firebase; outra, a memória, para os testes. */
import { aplicar, COLECOES, type Colecao, type Mudancas } from "./diferenca";
import { lerBackup } from "./arquivos";
import { vazio } from "./exemplo";
import { comResposta, type Convite, type Resposta, type RespostaRecebida } from "./formulario";
import type { Dados, Professor } from "./tipos";

export type Papel = "ADMIN" | "COORD" | "LEITURA";
export interface Acesso { email: string; nome: string; papel: Papel }
/** Um documento por coleção, com os itens num mapa: a página inteira custa oito leituras. */
export type Documento = Record<string, unknown> & { itens?: Record<string, Item> };
export type Documentos = Record<string, Documento | undefined>;
type Item = Record<string, unknown> & { ordem?: number };
export const DOCUMENTOS = ["config", ...COLECOES] as const;
/** Marca de campo a excluir. */
export const APAGAR = Symbol("apagar");
export interface Registro { quem: string; nome: string; texto: string }

export interface Banco {
  /** Cada chamada traz todos os documentos. */
  observar(ao: (d: Documentos) => void, erro: (e: unknown) => void): () => void;
  /** Lê, calcula e grava de uma vez, ou nada. Se alguém gravar no meio, calcula de novo. */
  gravar(nomes: string[], calcular: (d: Documentos) => Documentos, registro: Registro): Promise<void>;
  historico(antes?: string, porVez?: number): Promise<{ itens: { id: string; quando: string; quem: string; texto: string }[]; mais: boolean }>;
  acesso(email: string): Promise<Acesso | null>;
  acessos(): Promise<Acesso[]>;
  salvarAcesso(a: Acesso): Promise<void>;
  retirarAcesso(email: string): Promise<void>;
  /** Sem login, com o código do link. null: não existe, venceu ou foi cancelado. */
  convite(id: string): Promise<Convite | null>;
  responder(id: string, r: Resposta): Promise<void>;
  observarCorreio(ao: (convites: Convite[], respostas: RespostaRecebida[]) => void, erro: (e: unknown) => void): () => void;
  salvarConvites(c: Convite[]): Promise<void>;
  /** Exclui o link e a resposta dele. */
  excluirConvites(ids: string[]): Promise<void>;
  /** Passa a resposta para o cadastro, uma vez só, mesmo com várias pessoas usando o sistema. */
  receber(id: string, calcular: Receber, quem: { email: string; nome: string }): Promise<string | null>;
}

/** O que gravar no professor, ou null se não há o que receber. */
export type Receber = (professores: Documento | undefined, convite: Convite | null, resposta: RespostaRecebida | null) => { professorId: string; nome: string; campos: Item } | null;
export const receberResposta: Receber = (docs, c, r) => {
  const p = c && (docs?.itens?.[c.professorId] as unknown as Professor | undefined);
  return !p || !r || r.aplicada ? null : { professorId: p.id, nome: p.nome, campos: { ...comResposta(p, c, r) } };
};

/** Alguém mudou o mesmo item antes. */
export class Conflito extends Error {}
export interface Pedido { descricao: string; mudancas: Mudancas; /** Como estava o que será mudado, na tela de quem mudou. */ antes: Dados }

// O Firestore não aceita lista dentro de lista: os itens de uma versão viajam como texto.
const paraBanco = (c: Colecao, x: object): Item => (c === "versoes" ? { ...x, itens: JSON.stringify((x as Dados["versoes"][number]).itens) } : { ...x });
const doBanco = (c: Colecao, x: Item) => { const { ordem: _, ...r } = x; return c === "versoes" ? { ...r, itens: JSON.parse(String(r.itens)) } : r; };
/** Texto igual para conteúdo igual, em qualquer ordem de campos. */
const fixo = (x: unknown): string => JSON.stringify(x, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));

export function montar(docs: Documentos): Dados {
  const base = vazio(), { semestre, contam, dispensados } = docs.config ?? {};
  const listas = Object.fromEntries(COLECOES.map((c) => [c, Object.values(docs[c]?.itens ?? {}).sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)).map((x) => doBanco(c, x))]));
  const d = lerBackup(JSON.stringify({ ...base, ...listas, ...(semestre ? { semestre } : {}), ...(contam ? { contam } : {}), ...(dispensados ? { dispensados } : {}) }));
  return { ...d, salas: [...d.salas].sort((a, b) => a.nome.localeCompare(b.nome, "pt", { numeric: true })) };
}

export const tocados = (m: Mudancas) => DOCUMENTOS.filter((n) => m[n]);
/** O que gravar em cada documento. Lança Conflito se algo mudou desde `antes`. */
export function calcular(docs: Documentos, { mudancas, antes }: Pedido, agora = Date.now()): Documentos {
  const sai: Documentos = {};
  for (const c of COLECOES) {
    const p = mudancas[c];
    if (!p) continue;
    const itens = docs[c]?.itens ?? {}, tinha = new Map((antes[c] as { id: string }[]).map((x) => [x.id, x])), novo: Record<string, unknown> = {};
    const conferir = (id: string) => { const a = tinha.get(id); if (!a || fixo(doBanco(c, itens[id])) !== fixo(a)) throw new Conflito(); };
    for (const x of p.mudar) { if (!itens[x.id]) throw new Conflito(); conferir(x.id); novo[x.id] = paraBanco(c, x); }
    for (const id of p.excluir) if (itens[id]) { conferir(id); novo[id] = APAGAR; }
    p.criar.forEach((x, i) => { if (itens[x.id]) throw new Conflito(); novo[x.id] = { ...paraBanco(c, x), ordem: agora * 1000 + i }; });
    sai[c] = { itens: novo as Record<string, Item> };
  }
  if (mudancas.config) {
    const { contam = antes.contam, dispensados = antes.dispensados } = docs.config ?? {};
    if (fixo({ contam, dispensados }) !== fixo({ contam: antes.contam, dispensados: antes.dispensados })) throw new Conflito();
    sai.config = { semestre: docs.config?.semestre ?? antes.semestre, ...mudancas.config };
  }
  return sai;
}

/** Fila de gravações de uma pessoa sobre o banco comum. */
export function sessao(banco: Banco, quem: { email: string; nome: string }, tela: (e: { dados?: Dados; erro?: string; espera?: number }) => void, saiu: () => void) {
  let confirmado: Dados | undefined, enviando = false, fila: Pedido[] = [];
  const naTela = () => fila.reduce((d, p) => aplicar(d, p.mudancas), confirmado!);
  async function enviar() {
    if (enviando) return;
    enviando = true;
    try {
      while (fila.length) {
        const p = fila[0];
        try {
          await banco.gravar(tocados(p.mudancas), (d) => calcular(d, p), { quem: quem.email, nome: quem.nome, texto: p.descricao.slice(0, 300) });
          fila = fila.slice(1);
          confirmado = aplicar(confirmado!, p.mudancas);
          tela({ dados: naTela(), espera: 0 });
        } catch (e) {
          const codigo = (e as { code?: string }).code;
          if (!(e instanceof Conflito) && codigo !== "permission-denied" && codigo !== "invalid-argument") { console.warn("Gravação adiada", e); return tela({ espera: fila.length }); }
          // As alterações seguintes podem depender da recusada: a tela volta ao que está no banco.
          fila = [];
          tela({ dados: confirmado, espera: 0, erro: e instanceof Conflito ? "Outra pessoa mudou isso antes de você. A tela foi atualizada." : codigo === "permission-denied" ? "Seu acesso não permite esta alteração." : "Não foi possível salvar esta alteração." });
        }
      }
    } finally { enviando = false; }
  }
  return {
    enviar,
    pendentes: () => fila.length,
    enfileirar(descricao: string, mudancas: Mudancas) { fila.push({ descricao, mudancas, antes: naTela() }); return enviar(); },
    iniciar: () => new Promise<Dados>((ok, falha) => {
      banco.observar((d) => { const primeira = !confirmado; confirmado = montar(d); if (primeira) ok(confirmado); else tela({ dados: naTela() }); }, (e) => { if (!confirmado) falha(e); else if ((e as { code?: string }).code === "permission-denied") saiu(); });
    }),
  };
}
