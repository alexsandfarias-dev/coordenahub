import type { ReactNode } from "react";
import { Gaveta } from "../ui/pecas";

export interface ItemMenu { nome: string; sub: string; icone: ReactNode; ir: () => void }
/** No celular, o que não cabe na barra de baixo, com nome e explicação. */
export function MenuCelular({ itens, fechar }: { itens: ItemMenu[]; fechar: () => void }) {
  return (
    <Gaveta titulo="Menu" fechar={fechar}><ul className="lista divide-y divide-linha border-y border-linha">{itens.map((i) => (
      <li key={i.nome}><button type="button" onClick={() => { fechar(); i.ir(); }} className="flex min-h-11 w-full items-center gap-4 py-2 text-left hover:bg-plano"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-plano">{i.icone}</span><span className="min-w-0"><strong className="block font-medium">{i.nome}</strong><span className="block text-sm text-suave">{i.sub}</span></span></button></li>))}</ul></Gaveta>
  );
}
