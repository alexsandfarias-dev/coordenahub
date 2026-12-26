/** Onde ficam os dados compartilhados: Firebase, servidor Django ou nenhum dos dois (só este navegador). */
import type { Mudancas } from "./diferenca";
import { CONFIG } from "./firebase";
import type { Dados } from "./tipos";

const { MODE } = import.meta.env;
export const NUVEM = (!!CONFIG || !!import.meta.env.VITE_BANCO) && MODE !== "servidor" && MODE !== "previa" && MODE !== "test";
/** Os dados são compartilhados e há login. */
export const SERVIDOR = MODE === "servidor" || NUVEM;

export interface Pessoa { nome: string; login: string; edita: boolean; administra: boolean }
export interface Alteracao { id: string | number; quando: string; quem: string; texto: string }
export type Avisar = (e: { dados?: Dados; pessoa?: Pessoa; erro?: string; aviso?: string; espera?: number }) => void;

// O Firebase só é baixado por quem usa.
const via = () => (NUVEM ? import("./nuvem") : import("./django"));
let fila = Promise.resolve();
export const conectar = async (tela: Avisar) => (await via()).conectar(tela);
export const enfileirar = (descricao: string, mudancas: Mudancas) => { fila = fila.then(async () => (await via()).enfileirar(descricao, mudancas)); };
export const historico = async (antes?: string, porVez?: number) => (await via()).historico(antes, porVez);
