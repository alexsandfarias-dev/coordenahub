import { avisar, backupFeito, prefixo } from "../loja";
import type { Dados } from "../tipos";

// A prévia no Claude não permite baixar nem imprimir; nela o botão copia o conteúdo.
export const PREVIA = import.meta.env.MODE === "previa";
export async function entregar(nome: string, conteudo: string | Blob | Uint8Array<ArrayBuffer>, tipo: string) {
  if (PREVIA && typeof conteudo === "string") {
    try { await navigator.clipboard.writeText(conteudo.replace(/^\ufeff/, "")); avisar("Conteúdo copiado."); return true; } catch { avisar("O navegador não permitiu copiar."); return false; }
  }
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.href = url; a.download = tipo === "application/json" ? nome : prefixo() + nome; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export async function baixarBackup(dados: Dados) {
  const hoje = new Date().toLocaleDateString("sv-SE");
  if (await entregar(`coordenahub-${hoje}.json`, JSON.stringify(dados, null, 1), "application/json")) { backupFeito(); if (!PREVIA) avisar("Backup baixado."); }
}
