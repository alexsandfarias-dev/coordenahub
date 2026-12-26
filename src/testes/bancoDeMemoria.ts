/** Banco simulado, com as mesmas permissões de `firestore.rules`. Só para testes: não entra na versão publicada. */
import type { Convite, RespostaRecebida } from "../formulario";
import { APAGAR, type Acesso, type Banco, type Documentos } from "../banco";

export interface Mundo { dados: Documentos; pessoas: Record<string, Acesso>; historico: { id: string; quando: string; quem: string; texto: string }[]; convites?: Record<string, Convite>; respostas?: Record<string, RespostaRecebida> }
const negado = () => Object.assign(new Error("negado"), { code: "permission-denied" });
const mesclar = (a: Record<string, unknown> = {}, b: Record<string, unknown>) => { const r = { ...a }; for (const [k, v] of Object.entries(b)) { if (v === APAGAR) delete r[k]; else r[k] = v && typeof v === "object" && !Array.isArray(v) ? mesclar(r[k] as Record<string, unknown>, v as Record<string, unknown>) : v; } return r; };

export function bancoDeMemoria(ler: () => Mundo, escrever: (m: Mundo) => void, ouvir: (f: () => void) => () => void, eu: () => string, controle: { offline?: boolean } = {}): Banco {
  const papel = () => ler().pessoas[eu()]?.papel, copia = <T>(x: T): T => JSON.parse(JSON.stringify(x));
  const edita = () => { if (papel() !== "ADMIN" && papel() !== "COORD") throw negado(); };
  const aberto = (id: string) => { const c = ler().convites?.[id]; return c && c.prazo > Date.now() ? c : null; };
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
    async historico(antes, porVez = 30) { const l = ler().historico, i = antes ? l.findIndex((x) => x.id === antes) + 1 : 0; return { itens: l.slice(i, i + porVez), mais: l.length > i + porVez }; },
    acesso: async (e) => ler().pessoas[e] ?? null,
    async acessos() { admin(); return Object.values(ler().pessoas); },
    async salvarAcesso(a) { admin(); if (a.email === eu()) throw negado(); const m = copia(ler()); m.pessoas[a.email] = a; escrever(m); },
    async retirarAcesso(e) { admin(); if (e === eu()) throw negado(); const m = copia(ler()); delete m.pessoas[e]; escrever(m); },
    convite: async (id) => copia(aberto(id)),
    async responder(id, r) {
      const c = aberto(id);
      if (controle.offline) throw Object.assign(new Error(), { code: "unavailable" });
      if (!c || !r.disponibilidade.length || r.obs.length > 500 || r.disciplinas.some((x) => !c.opcoes.includes(x))) throw negado();
      const m = copia(ler()); m.respostas = { ...m.respostas, [id]: { ...r, id, quando: Date.now(), aplicada: false } }; escrever(m);
    },
    observarCorreio(ao, erro) { const f = () => { try { edita(); } catch (e) { return erro(e); } const m = copia(ler()); ao(Object.values(m.convites ?? {}), Object.values(m.respostas ?? {})); }; queueMicrotask(f); return ouvir(f); },
    async salvarConvites(l) { edita(); const m = copia(ler()); m.convites = { ...m.convites, ...Object.fromEntries(l.map((c) => [c.id, c])) }; escrever(m); },
    async excluirConvites(ids) { edita(); const m = copia(ler()); for (const id of ids) { delete m.convites?.[id]; delete m.respostas?.[id]; } escrever(m); },
    async receber(id, calcular, quem) {
      edita(); await Promise.resolve();
      const m = copia(ler()), x = calcular(m.dados.professores, m.convites?.[id] ?? null, m.respostas?.[id] ?? null);
      if (!x) return null;
      m.dados.professores = mesclar(m.dados.professores, { itens: { [x.professorId]: x.campos } }); m.respostas![id].aplicada = true;
      m.historico.unshift({ id: String(m.historico.length + 1), quando: new Date().toISOString(), quem: quem.nome, texto: `Resposta de ${x.nome} ao formulário recebida.` });
      escrever(m); return x.nome;
    },
  };
}
