/** Banco simulado, com as mesmas permissões de `firestore.rules`. Só para testes: não entra na versão publicada. */
import { APAGAR, type Acesso, type Banco, type Documentos } from "../banco";

export interface Mundo { dados: Documentos; pessoas: Record<string, Acesso>; historico: { id: string; quando: string; quem: string; texto: string }[] }
const negado = () => Object.assign(new Error("negado"), { code: "permission-denied" });
const mesclar = (a: Record<string, unknown> = {}, b: Record<string, unknown>) => { const r = { ...a }; for (const [k, v] of Object.entries(b)) { if (v === APAGAR) delete r[k]; else r[k] = v && typeof v === "object" && !Array.isArray(v) ? mesclar(r[k] as Record<string, unknown>, v as Record<string, unknown>) : v; } return r; };

export function bancoDeMemoria(ler: () => Mundo, escrever: (m: Mundo) => void, ouvir: (f: () => void) => () => void, eu: () => string, controle: { offline?: boolean } = {}): Banco {
  const papel = () => ler().pessoas[eu()]?.papel, copia = <T>(x: T): T => JSON.parse(JSON.stringify(x));
  const admin = () => { if (papel() !== "ADMIN") throw negado(); };
  return {
    observar(ao, erro) { const f = () => (papel() ? ao(copia(ler().dados)) : erro(negado())); queueMicrotask(f); return ouvir(f); },
    async gravar(nomes, calcular, r) {
      await Promise.resolve();
      if (controle.offline) throw Object.assign(new Error(), { code: "unavailable" });
      const m = copia(ler()), sai = calcular(Object.fromEntries(nomes.map((n) => [n, m.dados[n]])));
      if (papel() !== "ADMIN" && papel() !== "COORD") throw negado();
      for (const [n, d] of Object.entries(sai)) m.dados[n] = mesclar(m.dados[n], d!);
      m.historico.unshift({ id: String(m.historico.length + 1), quando: new Date().toISOString(), quem: r.nome, texto: r.texto });
      escrever(m);
    },
    async historico(antes) { const l = ler().historico, i = antes ? l.findIndex((x) => x.id === antes) + 1 : 0; return { itens: l.slice(i, i + 30), mais: l.length > i + 30 }; },
    acesso: async (e) => ler().pessoas[e] ?? null,
    async acessos() { admin(); return Object.values(ler().pessoas); },
    async salvarAcesso(a) { admin(); if (a.email === eu()) throw negado(); const m = copia(ler()); m.pessoas[a.email] = a; escrever(m); },
    async retirarAcesso(e) { admin(); if (e === eu()) throw negado(); const m = copia(ler()); delete m.pessoas[e]; escrever(m); },
  };
}
