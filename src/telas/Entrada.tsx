import { Autoria } from "./Rodape";
import { useEffect, useState, type ReactNode } from "react";
import { DOMINIO } from "../firebase";
import { LinkLegal } from "./Legal";
import { Marca } from "../ui/pecas";
import type { Entrada as Estado } from "../nuvem";

const ERROS: Record<string, string> = {
  "auth/popup-blocked": "O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente de novo.",
  "auth/network-request-failed": "Sem conexão com a internet. Tente de novo em instantes.",
  "auth/unauthorized-domain": "Este endereço ainda não foi autorizado no Firebase.",
};
const CALADOS = ["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"];
// Desenho do quadro: uma semana de aulas.
const CASAS = "1101 1011 0111 1110 1011 1101".split(" ").flatMap((l) => [...l]);

/** Só deixa passar quem está na lista de usuários autorizados. */
export function Entrada({ dentro }: { dentro: () => void }) {
  const [e, setE] = useState<Estado>({ estado: "lendo" });
  const [erro, setErro] = useState("");
  useEffect(() => { void import("../nuvem").then((n) => n.observarEntrada((x) => (x.estado === "dentro" ? dentro() : setE(x)))).catch(() => setE({ estado: "erro" })); }, []);
  const entrar = async () => { setErro(""); try { await (await import("../nuvem")).entrar(); } catch (x) { const c = (x as { code?: string }).code ?? ""; if (!CALADOS.includes(c)) setErro(ERROS[c] ?? "Não foi possível entrar. Tente de novo."); } };
  const trocar = async () => { await (await import("../nuvem")).sair(); };
  const corpo: Record<Exclude<Estado["estado"], "dentro">, ReactNode> = {
    lendo: <p role="status" className="text-lg text-suave">Abrindo o CoordenaHub…</p>,
    fora: <><h2 className="text-3xl font-semibold">Acesso da coordenação</h2><p className="mt-3 text-lg text-suave">Entre com a sua conta institucional da Fametro, terminada em @{DOMINIO}.</p>
      {erro && <p role="alert" className="mt-5 rounded-lg bg-erro-claro px-4 py-3 text-erro">{erro}</p>}
      <button type="button" className="botao botao-forte mt-7 min-h-13 w-full text-lg" onClick={entrar}>Entrar com o Google</button>
      <p className="mt-5 text-suave">O CoordenaHub não vê nem guarda a sua senha. Ao entrar, você concorda com os <LinkLegal qual="termos">Termos de Uso</LinkLegal> e declara que leu a <LinkLegal qual="privacidade">Política de Privacidade</LinkLegal>.</p></>,
    negado: <><h2 className="text-3xl font-semibold">Conta sem acesso</h2><p className="mt-3 text-lg text-suave"><strong className="text-tinta">{e.estado === "negado" && e.email}</strong> {e.estado === "negado" && !e.email.endsWith(`@${DOMINIO}`) ? `não é uma conta @${DOMINIO}. Entre com a conta institucional.` : "ainda não está na lista de usuários autorizados. Peça acesso ao administrador do sistema."}</p>
      <button type="button" className="botao mt-7 min-h-13 w-full text-lg" onClick={trocar}>Entrar com outra conta</button></>,
    erro: <><h2 className="text-3xl font-semibold">Não foi possível abrir</h2><p className="mt-3 text-lg text-suave">Confira a sua conexão e tente de novo.</p><button type="button" className="botao botao-forte mt-7 min-h-13 w-full text-lg" onClick={() => location.reload()}>Tentar de novo</button></>,
  };
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="flex flex-col justify-between gap-8 bg-principal px-6 py-8 text-na-principal md:px-12 lg:py-12">
        <p className="flex items-center gap-2.5 text-xl font-semibold tracking-tight"><Marca />CoordenaHub</p>
        <div><div aria-hidden className="mb-9 hidden max-w-[420px] grid-flow-col grid-cols-6 grid-rows-4 gap-2 lg:grid">{CASAS.map((c, i) => <span key={i} className={`h-11 rounded-md ${c === "0" ? "bg-white/10" : i % 5 === 1 ? "bg-white" : "bg-principal-claro"}`} />)}</div>
          <h1 className="max-w-[17ch] text-4xl leading-[1.08] font-semibold md:text-5xl">Distribuição da carga horária docente</h1><p className="mt-4 max-w-[46ch] text-lg">Planejamento acadêmico dos cursos de computação da Fametro.</p></div>
        <p className="opacity-85"><Autoria /></p>
      </div>
      <main className="grid place-items-center px-6 py-10 md:px-12"><div className="w-full max-w-[420px]">{e.estado !== "dentro" && corpo[e.estado]}</div></main>
    </div>
  );
}
