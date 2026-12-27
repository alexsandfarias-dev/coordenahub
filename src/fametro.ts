// Este repositório é público: não acrescente nomes nem outros dados de professores. Eles entram por planilha, em Arquivos, e ficam só no banco.
import type { Turno } from "./tipos";

// Turmas de 2027.1: [período, turno, número].
export const TURMAS: Record<string, [number, Turno, number][]> = {
  ads: [[5, "M", 1], [5, "N", 1], [4, "M", 1], [4, "N", 1], [3, "M", 1], [3, "N", 1], [3, "N", 2], [2, "M", 1], [2, "N", 1]],
  cco: [[7, "N", 1], [5, "N", 1], [3, "M", 1], [3, "N", 1], [2, "M", 1], [2, "N", 1]],
  engco: [[10, "M", 1], [10, "N", 1], [9, "M", 1], [9, "N", 1], [9, "N", 2], [8, "N", 1], [7, "M", 1], [7, "N", 1], [6, "N", 1], [5, "M", 1], [5, "M", 2], [4, "M", 1], [4, "N", 1], [2, "M", 1], [2, "N", 1]],
  engs: [[9, "M", 1], [9, "N", 1], [7, "M", 1], [7, "N", 1], [6, "M", 1], [6, "N", 1], [5, "M", 1], [5, "M", 2], [5, "N", 1], [5, "N", 2], [4, "M", 1], [4, "N", 1], [3, "M", 1], [3, "M", 2], [3, "M", 3], [3, "N", 1], [3, "N", 2], [3, "N", 3], [2, "M", 1], [2, "N", 1]],
  sis: [[8, "N", 1], [7, "M", 1], [7, "N", 1], [7, "N", 2], [6, "M", 1], [5, "N", 1], [3, "M", 1], [3, "N", 1], [2, "M", 1], [2, "N", 1]],
};
