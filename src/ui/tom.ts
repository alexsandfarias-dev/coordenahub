import type { CSSProperties } from "react";
import { chave } from "../regras";

/** Matiz da classe `cor`. A mesma disciplina tem a mesma cor em toda parte. Pula os vermelhos, que são de conflito. */
export const tom = (nome: string) => { let h = 7; for (const l of chave(nome)) h = (h * 31 + l.charCodeAt(0)) % 9973; return { "--tom": 75 + (h % 13) * 21 } as CSSProperties; };
