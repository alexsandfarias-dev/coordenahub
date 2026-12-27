/** Dados compartilhados no Firebase: login com a conta institucional e gravação em tempo real. */
import { receberResposta, sessao, type Acesso, type Banco } from "./banco";
import { publicarCorreio } from "./correio";
import type { Mudancas } from "./diferenca";
import { DOMINIO } from "./firebase";
import { paraApagar, type Convite, type Resposta, type RespostaRecebida } from "./formulario";
import type { Avisar, Pessoa } from "./servidor";

export interface Conta { email: string; nome: string }
export interface Porta { banco: Banco; /** Avisa a cada entrada ou saída. */ quem(ao: (c: Conta | null) => void): void; entrar(): Promise<void>; sair(): Promise<void> }

let porta: Promise<Porta> | undefined;
const abrir = () => (porta ??= import.meta.env.VITE_BANCO ? import("./testes/portaDeTeste").then((m) => m.portaDeTeste()) : import("./googleFirebase").then((m) => m.portaFirebase()));

export type Entrada = { estado: "lendo" | "fora" | "erro" } | { estado: "negado"; email: string } | { estado: "dentro" };
let dono: Acesso | undefined, atual: ReturnType<typeof sessao> | undefined;

/** Acompanha a porta de entrada até a pessoa estar dentro. */
export async function observarEntrada(ao: (e: Entrada) => void) {
  const p = await abrir();
  p.quem(async (c) => {
    if (dono) return location.reload(); // saiu ou trocou de conta com o sistema aberto
    if (!c) return ao({ estado: "fora" });
    ao({ estado: "lendo" });
    const email = c.email.toLowerCase();
    try {
      const a = email.endsWith(`@${DOMINIO}`) ? await p.banco.acesso(email) : null;
      if (!a) return ao({ estado: "negado", email });
      dono = a;
      ao({ estado: "dentro" });
    } catch { ao({ estado: "erro" }); }
  });
}
export const entrar = async () => (await abrir()).entrar();
export const sair = async () => (await abrir()).sair();

export async function conectar(tela: Avisar): Promise<{ dados: Awaited<ReturnType<ReturnType<typeof sessao>["iniciar"]>>; pessoa: Pessoa }> {
  const { banco } = await abrir(), a = dono!;
  atual = sessao(banco, a, tela, () => location.reload());
  const dados = await atual.iniciar();
  if (a.papel !== "LEITURA") acompanharCorreio(banco, a, tela);
  addEventListener("online", () => void atual!.enviar());
  setInterval(() => void atual!.enviar(), 8000);
  addEventListener("beforeunload", (e) => { if (atual!.pendentes()) e.preventDefault(); });
  return { dados, pessoa: { nome: a.nome, login: a.email, edita: a.papel !== "LEITURA", administra: a.papel === "ADMIN" } };
}
/** Cada resposta nova passa para o cadastro assim que alguém da coordenação está com o sistema aberto. */
function acompanharCorreio(banco: Banco, quem: Acesso, tela: Avisar) {
  let recebendo = false, limpou = false, fila: RespostaRecebida[] = [];
  const receber = async () => {
    if (recebendo) return;
    recebendo = true;
    const nomes: string[] = [];
    try { for (let r = fila[0]; r; r = fila[0]) { const n = await banco.receber(r.id, receberResposta, quem); fila = fila.filter((x) => x !== r); if (n) nomes.push(n); } }
    catch (e) { console.warn("Resposta adiada", e); setTimeout(() => void receber(), 15000); }
    recebendo = false;
    if (nomes.length) tela({ aviso: nomes.length === 1 ? `Resposta de ${nomes[0]} recebida.` : `${nomes.length} respostas de professores recebidas.` });
  };
  banco.observarCorreio((convites, respostas) => { publicarCorreio({ pronto: true, negado: false, convites, respostas }); fila = respostas.filter((r) => !r.aplicada); void receber();
    if (!limpou) { limpou = true; const ids = paraApagar(convites, respostas).slice(0, 200); if (ids.length) banco.excluirConvites(ids).catch((e) => console.warn("Limpeza adiada", e)); } }, (e) => { console.warn("Formulários indisponíveis", e); publicarCorreio({ negado: true }); });
}
export const convite = async (id: string) => (await abrir()).banco.convite(id);
export const responder = async (id: string, r: Resposta) => (await abrir()).banco.responder(id, r);
export const salvarConvites = async (c: Convite[]) => (await abrir()).banco.salvarConvites(c);
export const excluirConvites = async (ids: string[]) => (await abrir()).banco.excluirConvites(ids);
export const enfileirar = (descricao: string, mudancas: Mudancas) => { void atual!.enfileirar(descricao, mudancas); };
export const historico = async (antes?: string, porVez?: number) => (await abrir()).banco.historico(antes, porVez);
export const acessos = async () => (await abrir()).banco.acessos();
export const salvarAcesso = async (a: Acesso) => (await abrir()).banco.salvarAcesso(a);
export const retirarAcesso = async (email: string) => (await abrir()).banco.retirarAcesso(email);
