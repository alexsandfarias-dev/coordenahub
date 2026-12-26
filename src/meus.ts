/** Cursos que a pessoa coordena. Fica só neste navegador e não muda os dados de ninguém. */
import { useSyncExternalStore } from "react";
import type { AulaCheia } from "./regras";
import type { Curso } from "./tipos";

const CHAVE = "coordenahub:meus-cursos";
const ler = (): string[] => { try { const v: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; } };
let atual = ler();
const ouvintes = new Set<() => void>();
export function escolherMeus(ids: string[]) {
  atual = ids;
  try { localStorage.setItem(CHAVE, JSON.stringify(ids)); } catch { /* vale até fechar a página */ }
  ouvintes.forEach((o) => o());
}

export interface Meus { cursos: Curso[]; /** Falso quando nenhum foi escolhido, ou quando todos foram. */ filtra: boolean; tem: (cursoId: string) => boolean }
/** Curso escolhido que já não existe é ignorado; sem nenhum válido, mostra todos. */
export function separar(cursos: Curso[], ids: string[]): Meus {
  const meus = cursos.filter((c) => ids.includes(c.id));
  if (!meus.length || meus.length === cursos.length) return { cursos, filtra: false, tem: () => true };
  const s = new Set(meus.map((c) => c.id));
  return { cursos: meus, filtra: true, tem: (id) => s.has(id) };
}
export const useMeus = (cursos: Curso[]) => separar(cursos, useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => atual));

/** Falta professor, ou falta dia em aula presencial. Turma que assiste junto segue a principal. */
export const incompleta = (a: AulaCheia) => !a.junto && (!a.prof || (a.disc.modalidade === "PRE" && !a.aula.dia));

export type Passo = "cadastro" | "preencher" | "conflitos" | "escolher";
/** O que fazer agora. Cadastro incompleto só segura o começo: depois da primeira aula distribuída ele não trava mais. */
export function passoAtual(p: Record<Passo, number>, comecou: boolean): Passo | null {
  if (p.cadastro && !comecou) return "cadastro";
  return p.preencher ? "preencher" : p.conflitos ? "conflitos" : p.escolher ? "escolher" : null;
}
