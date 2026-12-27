/** Estado da aplicação: guarda no navegador ou no servidor, avisa as telas e permite desfazer. */
import { useSyncExternalStore } from "react";
import { lerBackup } from "./arquivos";
import { copiaDoDia, guardarCopia, marcarBaixado, pausarCopias } from "./copias";
import { aplicar, diferenca, intacta, vazia, type Mudancas } from "./diferenca";
import { inicial, vazio } from "./exemplo";
import { SERVIDOR, conectar, enfileirar, type Pessoa } from "./servidor";
import { esquecer, juntar, lembrar, retomar, type Simulacao } from "./simulacao";
import type { Dados } from "./tipos";
import { MAXIMO, guardarVersao, temVersaoIgual } from "./versoes";

const CHAVE = "coordenahub:dados", SEM_BACKUP = "coordenahub:sem-backup";
export interface Aviso { id: number; texto: string; desfaz: boolean; erro?: boolean }
interface Estado { dados: Dados; aviso: Aviso | null; salva: boolean; /** Alterações desde o último backup. */ semBackup: number;
  /** Só com servidor: quem entrou e quantas alterações esperam conexão. */ pessoa?: Pessoa; espera?: number;
  /** Presente enquanto a pessoa simula: `dados` passa a ser a simulação, e nada é enviado. */ simulacao?: Simulacao }

const pendentes = () => { try { return Number(localStorage.getItem(SEM_BACKUP)) || 0; } catch { return 0; } };
const guardarPendentes = (n: number) => { try { localStorage.setItem(SEM_BACKUP, String(n)); } catch { /* sem armazenamento */ } publicar({ semBackup: n }); };
export const backupFeito = () => { marcarBaixado(); guardarPendentes(0); };

function carregar(): Estado {
  if (SERVIDOR) return { dados: vazio(), aviso: null, salva: true, semBackup: 0 };
  try {
    const t = localStorage.getItem(CHAVE);
    if (t) {
      try { return { dados: lerBackup(t), aviso: null, salva: true, semBackup: pendentes() }; }
      catch { localStorage.setItem(`${CHAVE}:danificado`, t); }
    }
    return { dados: inicial(), aviso: null, salva: true, semBackup: 0 };
  } catch { return { dados: inicial(), aviso: null, salva: false, semBackup: 0 }; }
}

/** O que ficou neste navegador antes de haver login. */
export function dadosDoNavegador(): Dados | null {
  try { const t = localStorage.getItem(CHAVE), d = t ? lerBackup(t) : null; return d?.aulas.length ? d : null; } catch { return null; }
}

let estado = carregar();
let passado: Dados[] = [];
/** Com servidor, desfaz-se só o que foi seu: guardar o estado inteiro apagaria o trabalho dos colegas. */
let meus: { texto: string; fez: Mudancas; volta: Mudancas }[] = [];
let relogio: ReturnType<typeof setTimeout> | undefined;
const ouvintes = new Set<() => void>();
const publicar = (e: Partial<Estado>) => { estado = { ...estado, ...e }; ouvintes.forEach((o) => o()); };

function guardar(dados: Dados) {
  let salva = true;
  try { localStorage.setItem(CHAVE, JSON.stringify(dados)); } catch { salva = false; }
  publicar({ dados, salva });
}
export function avisar(texto: string, extra: Partial<Aviso> = {}) {
  clearTimeout(relogio);
  publicar({ aviso: { id: Date.now(), texto, desfaz: false, ...extra } });
  relogio = setTimeout(() => publicar({ aviso: null }), 6000);
}
export const fecharAviso = () => publicar({ aviso: null });
export function mudar(texto: string, novo: Dados) {
  if (novo === estado.dados) return;
  if (estado.simulacao) {
    ensaiado = [...ensaiado.slice(-49), estado.dados];
    ensaiar(novo, 1);
    return avisar(texto, { desfaz: true });
  }
  if (!SERVIDOR || estado.pessoa?.edita) copiaDoDia(estado.dados);
  if (SERVIDOR) {
    if (!estado.pessoa?.edita) return avisar("Seu acesso é só de leitura.");
    const fez = diferenca(estado.dados, novo);
    if (vazia(fez)) return;
    meus = [...meus.slice(-49), { texto, fez, volta: diferenca(novo, estado.dados) }];
    publicar({ dados: novo });
    enfileirar(texto, fez);
    return avisar(texto, { desfaz: true });
  }
  passado = [...passado.slice(-49), estado.dados];
  guardar(novo);
  guardarPendentes(estado.semBackup + 1);
  avisar(texto, { desfaz: true });
}
export function desfazer() {
  if (estado.simulacao) {
    const antes = ensaiado.pop();
    if (!antes) return;
    ensaiar(antes, -1);
    return avisar("Desfeito.", { desfaz: ensaiado.length > 0 });
  }
  if (SERVIDOR) {
    const u = meus.pop();
    if (!u) return;
    if (!intacta(estado.dados, u.fez)) return avisar("Alguém já mudou isso depois de você. Não dá mais para desfazer.");
    publicar({ dados: aplicar(estado.dados, u.volta) });
    enfileirar(`Desfez: ${u.texto}`, u.volta);
    return avisar("Desfeito.", { desfaz: meus.length > 0 });
  }
  const antes = passado.pop();
  if (!antes) return;
  guardar(antes);
  avisar("Desfeito.", { desfaz: passado.length > 0 });
}

/* Simulação: enquanto dura, `mudar` e `desfazer` só mexem nela. Os dados reais continuam chegando em `simulacao.real`. */
let ensaiado: Dados[] = [];
const quem = () => estado.pessoa?.login ?? "";
const ensaiar = (dados: Dados, passo: number) => { const s = { ...estado.simulacao!, passos: Math.max(0, estado.simulacao!.passos + passo) }; lembrar(quem(), s, dados); publicar({ dados, simulacao: s }); };
const receberReal = (dados: Dados) => publicar(estado.simulacao ? { simulacao: { ...estado.simulacao, real: dados } } : { dados });
export function simular() {
  if (estado.simulacao || (SERVIDOR && !estado.pessoa?.edita)) return;
  const s = { base: estado.dados, real: estado.dados, passos: 0 };
  ensaiado = []; pausarCopias(true);
  const guardou = lembrar(quem(), s, estado.dados);
  publicar({ simulacao: s });
  avisar(guardou ? "Simulação iniciada. Mexa à vontade." : "Simulação iniciada. Se fechar a página, ela se perde.");
}
/** Volta aos dados reais, como eles estão agora. */
function encerrar(): Simulacao | undefined {
  const s = estado.simulacao;
  if (!s) return;
  ensaiado = []; esquecer(); pausarCopias(false);
  publicar({ dados: s.real, simulacao: undefined });
  return s;
}
export function descartarSimulacao() { if (encerrar()) avisar("Simulação descartada. Os dados reais não mudaram."); }
const agora = () => new Date().toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
export function aplicarSimulacao() {
  const simulado = estado.dados, s = encerrar();
  if (!s) return;
  void guardarCopia(s.real, "antes").catch((e) => console.warn("Cópia não gravada", e));
  const { novo } = juntar(s.base, simulado, s.real);
  const volta = s.real.aulas.some((a) => a.professorId) && !temVersaoIgual(s.real) && novo.versoes.length < MAXIMO ? guardarVersao({ ...s.real, versoes: novo.versoes }, `Antes da simulação, ${agora()}`).versoes : novo.versoes;
  mudar("Simulação aplicada.", { ...novo, versoes: volta });
}
/** Guarda só a distribuição simulada, para comparar depois com a real. */
export function guardarSimulacao() {
  const simulado = estado.dados, s = encerrar();
  if (s) mudar("Simulação guardada em Versões.", { ...s.real, versoes: guardarVersao({ ...simulado, versoes: s.real.versoes }, `Simulação, ${agora()}`).versoes });
}

// Outra aba salvou: acompanha, e esquece o histórico para não desfazer o trabalho dela.
addEventListener("storage", (e) => {
  if (SERVIDOR || e.key !== CHAVE || !e.newValue) return;
  try { passado = []; receberReal(lerBackup(e.newValue)); } catch { /* ignora conteúdo inválido */ }
});

export async function iniciar() {
  if (!SERVIDOR) { copiaDoDia(estado.dados); return continuar(); }
  publicar(await conectar(({ dados, pessoa, erro, aviso, espera }) => {
    if (dados) receberReal(dados);
    publicar({ ...(pessoa && { pessoa }), ...(espera !== undefined && { espera }) });
    if (aviso) avisar(aviso);
    if (erro) { meus = []; avisar(erro); }
  }));
  if (estado.pessoa?.edita) { copiaDoDia(estado.dados); continuar(); }
}
/** Havia uma simulação quando a página foi fechada. */
function continuar() {
  const s = retomar(quem());
  if (!s) return;
  pausarCopias(true);
  publicar({ dados: s.dados, simulacao: { base: s.base, real: estado.dados, passos: s.passos } });
}

/** As planilhas tiradas durante a simulação dizem isso no nome. */
export const prefixo = () => (estado.simulacao ? "simulacao-" : "");
export const useLoja = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => estado);
