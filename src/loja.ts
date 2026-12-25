/** Estado da aplicação: guarda no navegador, avisa as telas e permite desfazer. */
import { useSyncExternalStore } from "react";
import { lerBackup } from "./arquivos";
import { inicial } from "./exemplo";
import type { Dados } from "./tipos";

const CHAVE = "coordenahub:dados";
export interface Aviso { id: number; texto: string; desfaz: boolean; erro?: boolean }
interface Estado { dados: Dados; aviso: Aviso | null; salva: boolean }

function carregar(): Estado {
  try {
    const t = localStorage.getItem(CHAVE);
    if (t) {
      try { return { dados: lerBackup(t), aviso: null, salva: true }; }
      catch { localStorage.setItem(`${CHAVE}:danificado`, t); }
    }
    return { dados: inicial(), aviso: null, salva: true };
  } catch { return { dados: inicial(), aviso: null, salva: false }; }
}

let estado = carregar();
let passado: Dados[] = [];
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
  passado = [...passado.slice(-49), estado.dados];
  guardar(novo);
  avisar(texto, { desfaz: true });
}
export function desfazer() {
  const antes = passado.pop();
  if (!antes) return;
  guardar(antes);
  avisar("Desfeito.", { desfaz: passado.length > 0 });
}
// Outra aba salvou: acompanha, e esquece o histórico para não desfazer o trabalho dela.
addEventListener("storage", (e) => {
  if (e.key !== CHAVE || !e.newValue) return;
  try { passado = []; publicar({ dados: lerBackup(e.newValue) }); } catch { /* ignora conteúdo inválido */ }
});

export const useLoja = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => estado);
