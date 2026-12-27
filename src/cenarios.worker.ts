/** Monta os cenários fora da tela, que continua respondendo enquanto isso. */
import { MODOS, gerarCenario } from "./cenarios";
import type { Dados } from "./tipos";

export interface Pedido { dados: Dados; ids: string[]; manter: boolean }
onmessage = ({ data }: MessageEvent<Pedido>) => {
  const ids = new Set(data.ids);
  for (const m of MODOS) postMessage({ modo: m.id, aulas: gerarCenario(data.dados, m.id, { escopo: (a) => ids.has(a.aula.id), manter: data.manter }).aulas });
};
