/** Dados compartilhados no Firebase: login com a conta institucional e gravação em tempo real. */
import { sessao, type Acesso, type Banco } from "./banco";
import type { Mudancas } from "./diferenca";
import { DOMINIO } from "./firebase";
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
  addEventListener("online", () => void atual!.enviar());
  setInterval(() => void atual!.enviar(), 8000);
  addEventListener("beforeunload", (e) => { if (atual!.pendentes()) e.preventDefault(); });
  return { dados, pessoa: { nome: a.nome, login: a.email, edita: a.papel !== "LEITURA", administra: a.papel === "ADMIN" } };
}
export const enfileirar = (descricao: string, mudancas: Mudancas) => { void atual!.enfileirar(descricao, mudancas); };
export const historico = async (antes?: string) => (await abrir()).banco.historico(antes);
export const acessos = async () => (await abrir()).banco.acessos();
export const salvarAcesso = async (a: Acesso) => (await abrir()).banco.salvarAcesso(a);
export const retirarAcesso = async (email: string) => (await abrir()).banco.retirarAcesso(email);
