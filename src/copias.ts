/** Cópias automáticas no próprio navegador (IndexedDB): uma por dia, com o que havia antes da primeira alteração, e uma antes de cada substituição. */
import type { Dados } from "./tipos";

export type Motivo = "dia" | "antes";
export interface Copia { /** Momento, em ISO. */ id: string; motivo: Motivo; com: number; aulas: number; professores: number }
type Guardada = Copia & { conteudo: string };
const MAXIMO: Record<Motivo, number> = { dia: 10, antes: 5 };
export const diaDe = (d: Date) => d.toLocaleDateString("sv-SE");

/** As mais antigas de cada tipo, além do máximo. */
export const sobrando = (l: Copia[]) => (["dia", "antes"] as const).flatMap((m) => l.filter((c) => c.motivo === m).sort((a, b) => (a.id < b.id ? 1 : -1)).slice(MAXIMO[m])).map((c) => c.id);
export const faltaHoje = (l: Copia[], agora = new Date()) => !l.some((c) => c.motivo === "dia" && diaDe(new Date(c.id)) === diaDe(agora));

const pedido = <T>(r: IDBRequest<T>) => new Promise<T>((ok, nao) => { r.onsuccess = () => ok(r.result); r.onerror = () => nao(r.error); });
let banco: Promise<IDBDatabase> | undefined;
const abrir = () => (banco ??= new Promise((ok, nao) => { const r = indexedDB.open("coordenahub-copias", 1); r.onupgradeneeded = () => r.result.createObjectStore("copias", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => { banco = undefined; nao(r.error); }; }));
const loja = async (modo: IDBTransactionMode) => (await abrir()).transaction("copias", modo).objectStore("copias");

export async function listarCopias(): Promise<Copia[]> { const l = await pedido((await loja("readonly")).getAll() as IDBRequest<Guardada[]>); return l.map(({ conteudo: _, ...c }) => c).sort((a, b) => (a.id < b.id ? 1 : -1)); }
export async function lerCopia(id: string): Promise<string> { const c = await pedido((await loja("readonly")).get(id) as IDBRequest<Guardada | undefined>); if (!c) throw new Error("Esta cópia não existe mais."); return c.conteudo; }
/** Tira deste navegador as cópias, a simulação e as preferências. Os dados da nuvem não mudam. */
export async function apagarDesteComputador() {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith("coordenahub:")) localStorage.removeItem(k); } catch { /* sem armazenamento */ }
  await pedido((await loja("readwrite")).clear());
}
let pausadas = false;
/** Durante a simulação, nada do que está na tela pode virar cópia dos dados reais. */
export const pausarCopias = (sim: boolean) => { pausadas = sim; };
export async function guardarCopia(d: Dados, motivo: Motivo) {
  if (pausadas) return;
  if (!d.aulas.length && !d.professores.length) return;
  const c: Guardada = { id: new Date().toISOString(), motivo, com: d.aulas.filter((a) => a.professorId).length, aulas: d.aulas.length, professores: d.professores.length, conteudo: JSON.stringify(d) };
  await pedido((await loja("readwrite")).put(c));
  const sobra = sobrando(await listarCopias());
  if (sobra.length) { const s = await loja("readwrite"); await Promise.all(sobra.map((id) => pedido(s.delete(id)))); }
}

let feitoEm = "";
/** Chamada ao abrir e antes de cada alteração; só grava na primeira do dia. Falhar não pode atrapalhar o trabalho. */
export function copiaDoDia(d: Dados) {
  const hoje = diaDe(new Date());
  if (feitoEm === hoje || typeof indexedDB === "undefined" || (!d.aulas.length && !d.professores.length)) return;
  feitoEm = hoje;
  void listarCopias().then((l) => (faltaHoje(l) ? guardarCopia(d, "dia") : undefined)).catch((e) => { feitoEm = ""; console.warn("Cópia automática não gravada", e); });
}

const ULTIMO = "coordenahub:ultimo-backup";
export const marcarBaixado = () => { try { localStorage.setItem(ULTIMO, String(Date.now())); } catch { /* só não lembra */ } };
/** Dias desde o último arquivo baixado neste navegador. null: nenhum. */
export function diasSemBaixar(agora = Date.now()): number | null { try { const n = Number(localStorage.getItem(ULTIMO)); return n ? Math.floor((agora - n) / 864e5) : null; } catch { return null; } }
