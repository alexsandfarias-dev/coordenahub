/** Única parte que conhece o Firebase. */
import { initializeApp } from "firebase/app";
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { collection, deleteDoc, deleteField, doc, getDoc, getDocs, getFirestore, limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, setDoc, startAfter, Timestamp, writeBatch, type DocumentData } from "firebase/firestore";
import { APAGAR, type Acesso, type Documentos } from "./banco";
import { CONFIG, DOMINIO } from "./firebase";
import type { Convite, RespostaRecebida } from "./formulario";
import type { Porta } from "./nuvem";

const POR_VEZ = 30;
const acesso = (id: string, d: DocumentData): Acesso => ({ email: id, nome: String(d.nome || id), papel: d.papel });
const convite = (id: string, d: DocumentData): Convite => ({ ...(d as Convite), id, prazo: d.prazo.toMillis(), enviado: d.enviado?.toMillis() ?? null });
const resposta = (id: string, d: DocumentData): RespostaRecebida => ({ id, disponibilidade: d.disponibilidade, disciplinas: d.disciplinas, horas: d.horas ?? null, obs: d.obs ?? "", quando: d.quando?.toMillis() ?? Date.now(), aplicada: d.aplicada === true });
/** Troca a marca de exclusão pela do Firebase. */
const traduzir = (x: unknown): unknown => (x === APAGAR ? deleteField() : x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, traduzir(v)])) : x);

export function portaFirebase(): Porta {
  const app = initializeApp(CONFIG!), auth = getAuth(app), db = getFirestore(app);
  auth.languageCode = "pt-BR";
  return {
    quem: (ao) => { onAuthStateChanged(auth, (u) => ao(u?.email ? { email: u.email, nome: u.displayName ?? u.email } : null)); },
    async entrar() { const g = new GoogleAuthProvider(); g.setCustomParameters({ hd: DOMINIO, prompt: "select_account" }); await signInWithPopup(auth, g); },
    sair: () => signOut(auth),
    banco: {
      observar: (ao, erro) => onSnapshot(collection(db, "dados"), (s) => ao(Object.fromEntries(s.docs.map((d) => [d.id, d.data()]))), erro),
      gravar: (nomes, calcular, registro) => runTransaction(db, async (t) => {
        const lidos: Documentos = Object.fromEntries(await Promise.all(nomes.map(async (n) => [n, (await t.get(doc(db, "dados", n))).data()] as const)));
        for (const [n, d] of Object.entries(calcular(lidos))) t.set(doc(db, "dados", n), traduzir(d) as DocumentData, { merge: true });
        t.set(doc(collection(db, "historico")), { ...registro, quando: serverTimestamp() });
      }),
      async historico(antes) {
        const ordem = [collection(db, "historico"), orderBy("quando", "desc")] as const;
        const s = await getDocs(antes ? query(...ordem, startAfter(await getDoc(doc(db, "historico", antes))), limit(POR_VEZ + 1)) : query(...ordem, limit(POR_VEZ + 1)));
        return { mais: s.docs.length > POR_VEZ, itens: s.docs.slice(0, POR_VEZ).map((d) => { const x = d.data(); return { id: d.id, texto: x.texto, quem: x.nome, quando: (x.quando?.toDate() ?? new Date()).toISOString() }; }) };
      },
      async acesso(email) { const d = await getDoc(doc(db, "pessoas", email)); return d.exists() ? acesso(d.id, d.data()) : null; },
      async acessos() { return (await getDocs(collection(db, "pessoas"))).docs.map((d) => acesso(d.id, d.data())).sort((a, b) => a.nome.localeCompare(b.nome)); },
      salvarAcesso: ({ email, nome, papel }) => setDoc(doc(db, "pessoas", email), { nome, papel }),
      retirarAcesso: (email) => deleteDoc(doc(db, "pessoas", email)),
      async convite(id) {
        try { const d = await getDoc(doc(db, "convites", id)); return d.exists() ? convite(id, d.data()) : null; }
        catch (e) { if ((e as { code?: string }).code === "permission-denied") return null; throw e; } // as regras recusam link vencido ou inexistente
      },
      responder: (id, r) => setDoc(doc(db, "respostas", id), { ...r, quando: serverTimestamp() }),
      observarCorreio(ao, erro) {
        let c: Convite[] | undefined, r: RespostaRecebida[] | undefined;
        const diz = () => { if (c && r) ao(c, r); };
        const x = onSnapshot(collection(db, "convites"), (s) => { c = s.docs.map((d) => convite(d.id, d.data())); diz(); }, erro);
        const y = onSnapshot(collection(db, "respostas"), (s) => { r = s.docs.map((d) => resposta(d.id, d.data())); diz(); }, erro);
        return () => { x(); y(); };
      },
      async salvarConvites(l) { const b = writeBatch(db); for (const { id, ...c } of l) b.set(doc(db, "convites", id), { ...c, prazo: Timestamp.fromMillis(c.prazo), enviado: c.enviado ? Timestamp.fromMillis(c.enviado) : null }); await b.commit(); },
      async excluirConvites(ids) { const b = writeBatch(db); for (const id of ids) { b.delete(doc(db, "respostas", id)); b.delete(doc(db, "convites", id)); } await b.commit(); },
      receber: (id, calcular, quem) => runTransaction(db, async (t) => {
        const [p, c, r] = await Promise.all([t.get(doc(db, "dados", "professores")), t.get(doc(db, "convites", id)), t.get(doc(db, "respostas", id))]);
        const x = calcular(p.data(), c.exists() ? convite(id, c.data()) : null, r.exists() ? resposta(id, r.data()) : null);
        if (!x) return null;
        t.set(doc(db, "dados", "professores"), { itens: { [x.professorId]: x.campos } }, { merge: true });
        t.update(doc(db, "respostas", id), { aplicada: true });
        t.set(doc(collection(db, "historico")), { quem: quem.email, nome: quem.nome, texto: `Resposta de ${x.nome} ao formulário recebida.`, quando: serverTimestamp() });
        return x.nome;
      }),
    },
  };
}
