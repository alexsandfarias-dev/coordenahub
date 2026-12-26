/** Conversa com o servidor. Envia as alterações em ordem e acompanha as dos colegas. */
import { lerBackup } from "./arquivos";
import { aplicar, type Mudancas } from "./diferenca";
import { novoId, type Dados } from "./tipos";

export const SERVIDOR = import.meta.env.MODE === "servidor";
export interface Pessoa { nome: string; login: string; edita: boolean; administra: boolean }
interface Resposta { revisao: number; dados: unknown; usuario: Pessoa; erro?: string }
interface Pedido { base: number; descricao: string; mudancas: Mudancas }

const ABA = novoId();
export const cookie = (n: string) => document.cookie.split("; ").find((c) => c.startsWith(`${n}=`))?.slice(n.length + 1) ?? "";
const pedir = (url: string, corpo?: unknown) => fetch(url, { redirect: "manual", ...(corpo ? { method: "POST", body: JSON.stringify(corpo), headers: { "Content-Type": "application/json", "X-CSRFToken": cookie("csrftoken") } } : {}) });

let revisao = 0, confirmado: Dados, enviando = false;
let fila: Pedido[] = [];
let avisarTela: (e: { dados?: Dados; pessoa?: Pessoa; erro?: string; espera?: number }) => void = () => {};

const receber = (r: Resposta) => { revisao = r.revisao; confirmado = lerBackup(JSON.stringify(r.dados)); };
const naTela = () => fila.reduce((d, p) => aplicar(d, p.mudancas), confirmado);
const saiu = (r: Response) => { if (r.status !== 401 && r.type !== "opaqueredirect") return false; fila = []; location.href = "/entrar/"; return true; };

/** Primeira leitura e acompanhamento a cada 8 segundos com a página visível. */
export async function conectar(tela: typeof avisarTela): Promise<{ dados: Dados; pessoa: Pessoa }> {
  avisarTela = tela;
  const r = await pedir("/api/dados");
  if (saiu(r)) return new Promise(() => {});
  if (!r.ok) throw new Error(`O servidor respondeu ${r.status}.`);
  const j = (await r.json()) as Resposta;
  receber(j);
  setInterval(acompanhar, 8000);
  document.addEventListener("visibilitychange", acompanhar);
  addEventListener("online", () => void enviar());
  addEventListener("beforeunload", (e) => { if (fila.length) e.preventDefault(); });
  return { dados: confirmado, pessoa: j.usuario };
}
async function acompanhar() {
  if (document.hidden) return;
  if (fila.length) return void enviar();
  try {
    const r = await pedir(`/api/dados?desde=${revisao}`);
    if (saiu(r) || r.status !== 200) return;
    const j = (await r.json()) as Resposta;
    if (enviando || fila.length || j.revisao <= revisao) return;
    receber(j);
    avisarTela({ dados: confirmado, pessoa: j.usuario });
  } catch { /* sem conexão: tenta na próxima volta */ }
}

export function enfileirar(descricao: string, mudancas: Mudancas) { fila.push({ base: revisao, descricao, mudancas }); void enviar(); }
async function enviar() {
  if (enviando) return;
  enviando = true;
  try {
    while (fila.length) {
      let r: Response;
      try { r = await pedir("/api/mudancas", { ...fila[0], origem: ABA }); } catch { return avisarTela({ espera: fila.length }); }
      if (saiu(r)) return;
      if (r.status >= 500) return avisarTela({ espera: fila.length });
      const j = (await r.json().catch(() => ({ erro: "Não foi possível salvar. Recarregue a página." }))) as Resposta;
      // Recusada: as alterações seguintes podem depender dela, então a tela volta ao que está no servidor.
      if (r.ok) fila.shift(); else fila = [];
      if (j.dados) receber(j);
      avisarTela({ dados: naTela(), espera: 0, erro: r.ok ? undefined : j.erro });
    }
  } finally { enviando = false; }
}

export interface Alteracao { id: number; quando: string; quem: string; texto: string }
export async function historico(antes?: number): Promise<{ itens: Alteracao[]; mais: boolean }> {
  const r = await pedir(`/api/historico${antes ? `?antes=${antes}` : ""}`);
  if (!r.ok) throw new Error();
  return r.json();
}
