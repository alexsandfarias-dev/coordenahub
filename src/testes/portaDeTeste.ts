/** Login e banco simulados no navegador, para conferir as telas sem o Firebase (VITE_BANCO=memoria). */
import type { Porta } from "../nuvem";
import { bancoDeMemoria, type Mundo } from "./bancoDeMemoria";

export function portaDeTeste(): Porta {
  const K = "teste:mundo", ouvintes = new Set<() => void>();
  const ler = (): Mundo => JSON.parse(localStorage.getItem(K) ?? '{"dados":{},"pessoas":{},"historico":[]}'), eu = () => sessionStorage.getItem("teste:eu") ?? "";
  const todos = () => ouvintes.forEach((f) => f());
  addEventListener("storage", (e) => { if (e.key === K) todos(); });
  let ao: Parameters<Porta["quem"]>[0] = () => {};
  const diz = () => ao(eu() ? { email: eu(), nome: eu() } : null);
  return {
    banco: bancoDeMemoria(ler, (m) => { localStorage.setItem(K, JSON.stringify(m)); todos(); }, (f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, eu),
    quem: (f) => { ao = f; setTimeout(diz); },
    async entrar() { sessionStorage.setItem("teste:eu", sessionStorage.getItem("teste:conta") ?? ""); diz(); },
    async sair() { sessionStorage.removeItem("teste:eu"); diz(); },
  };
}
