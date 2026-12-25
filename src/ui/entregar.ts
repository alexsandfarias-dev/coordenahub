import { avisar } from "../loja";

// A prévia no Claude não permite baixar nem imprimir; nela o botão copia o conteúdo.
export const PREVIA = import.meta.env.MODE === "previa";
export async function entregar(nome: string, conteudo: string, tipo: string) {
  if (PREVIA) {
    try { await navigator.clipboard.writeText(conteudo.replace(/^\ufeff/, "")); avisar("Conteúdo copiado."); } catch { avisar("O navegador não permitiu copiar."); }
    return;
  }
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.href = url; a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
