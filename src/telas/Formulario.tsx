import { useEffect, useMemo, useState, type ReactNode } from "react";
import { MAX_DISCIPLINAS, MAX_OBS, dataCurta, type Convite, type Resposta } from "../formulario";
import { LIMITE, LIMITE_TURNO, semAcento } from "../regras";
import { horarioDe } from "../tipos";
import { Horarios } from "../ui/Horarios";
import { LinkLegal } from "./Legal";
import { Marca } from "../ui/pecas";

/** O que já foi enviado deste aparelho, para corrigir sem preencher de novo. O banco não devolve respostas a quem não fez login. */
const chaveLocal = (id: string) => `coordenahub:resposta:${id}`;
function enviada(id: string): Resposta | null { try { return JSON.parse(localStorage.getItem(chaveLocal(id)) ?? "null"); } catch { return null; } }
const comPrazo = <T,>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, falha) => setTimeout(() => falha(new Error("demora")), 20000))]);

/** A página que o professor abre pelo link. Não carrega nada do restante do sistema. */
export function Formulario({ codigo }: { codigo: string | null }) {
  const [c, setC] = useState<Convite | null | "lendo" | "erro">(codigo ? "lendo" : null);
  const ler = () => { if (!codigo) return; setC("lendo"); comPrazo(import("../nuvem").then((n) => n.convite(codigo))).then(setC, () => setC("erro")); };
  useEffect(() => { document.title = "Disponibilidade docente | CoordenaHub"; ler(); }, []);
  if (c === "lendo") return <Pagina titulo="Disponibilidade docente"><p role="status" className="folha text-lg text-suave">Abrindo o formulário…</p></Pagina>;
  if (c === "erro") return <Pagina titulo="Disponibilidade docente"><div className="folha"><h2 className="titulo-cartao">Não foi possível abrir</h2><p className="mt-2 text-sm text-suave">Confira a sua conexão e tente de novo.</p><button type="button" className="botao botao-forte mt-5" onClick={ler}>Tentar de novo</button></div></Pagina>;
  if (!c) return <Pagina titulo="Disponibilidade docente"><div className="folha"><h2 className="titulo-cartao">Este link não está mais disponível</h2><p className="mt-2 text-sm text-suave">O prazo pode ter terminado, ou o endereço está incompleto. Peça um novo link à coordenação do seu curso.</p></div></Pagina>;
  return <Preencher c={c} />;
}

const Pagina = ({ titulo, sub, children }: { titulo: string; sub?: ReactNode; children: ReactNode }) => (
  <div className="min-h-dvh"><header className="bg-principal text-na-principal"><div className="mx-auto max-w-[720px] px-4 pt-5 pb-8 md:pt-8"><p className="flex items-center gap-2.5 text-lg font-medium tracking-tight"><Marca />CoordenaHub</p><h1 className="titulo-pagina mt-6">{titulo}</h1>{sub && <p className="mt-2 text-lg">{sub}</p>}</div></header>
    <main className="mx-auto grid max-w-[720px] gap-4 px-4 py-5">{children}<p className="px-1 text-sm text-suave">Cursos de computação da Fametro.</p></main></div>
);

function Preencher({ c }: { c: Convite }) {
  const [antes] = useState(() => enviada(c.id));
  const [r, setR] = useState<Resposta>(() => { const pode = new Set(c.opcoes), b = antes ?? { disponibilidade: c.disponibilidade, disciplinas: c.disciplinas, horas: null, obs: "" }; return { ...b, disciplinas: b.disciplinas.filter((x) => pode.has(x)) }; });
  const [horas, setHoras] = useState(r.horas?.toString() ?? "");
  const [lista, setLista] = useState(r.disciplinas); // as retiradas continuam à vista, desmarcadas
  const [busca, setBusca] = useState("");
  const [estado, setEstado] = useState<"" | "enviando" | "pronto">(antes ? "pronto" : "");
  const [erro, setErro] = useState("");
  const achadas = useMemo(() => (busca.trim() ? c.opcoes.filter((n) => !lista.includes(n) && semAcento(n).includes(semAcento(busca))).slice(0, 6) : []), [busca, lista]);
  const marcar = (n: string) => setR({ ...r, disciplinas: r.disciplinas.includes(n) ? r.disciplinas.filter((x) => x !== n) : [...r.disciplinas, n] });
  const incluir = (n: string) => { setLista([...lista, n]); setR({ ...r, disciplinas: [...r.disciplinas, n] }); setBusca(""); };
  const enviar = async () => {
    const n = horas ? Number(horas) : null;
    if (!r.disponibilidade.length) { setErro("Marque pelo menos um dia em que você pode dar aula."); document.getElementById("dias")?.scrollIntoView({ block: "center" }); return; }
    if (n !== null && !(n >= 1 && n <= LIMITE)) return setErro(`As horas precisam ficar entre 1 e ${LIMITE}.`);
    if (r.disciplinas.length > MAX_DISCIPLINAS) return setErro(`Marque no máximo ${MAX_DISCIPLINAS} disciplinas.`);
    setErro(""); setEstado("enviando");
    const vai: Resposta = { ...r, horas: n, obs: r.obs.trim() };
    try {
      await comPrazo(import("../nuvem").then((m) => m.responder(c.id, vai)));
      try { localStorage.setItem(chaveLocal(c.id), JSON.stringify(vai)); } catch { /* só não poderá corrigir a partir do que enviou */ }
      setR(vai); setEstado("pronto"); scrollTo(0, 0);
    } catch (e) {
      setEstado("");
      setErro((e as { code?: string }).code === "permission-denied" ? "O prazo deste link terminou. Peça um novo à coordenação do seu curso." : "Sem confirmação do envio. Confira a sua conexão e envie de novo.");
    }
  };
  if (estado === "pronto") return (
    <Pagina titulo="Resposta enviada" sub={c.nome}><div className="folha"><p className="text-lg">Agradecemos a sua colaboração. A coordenação já pode considerar a sua disponibilidade no planejamento de {c.semestre}.</p>
      <div className="pointer-events-none mt-5" inert><Horarios fixo valor={r.disponibilidade} mudar={() => {}} /></div>
      <p className="mt-4 text-sm text-suave">Você pode corrigir a resposta até {dataCurta(c.prazo)}, por este mesmo link.</p><button type="button" className="botao mt-4" onClick={() => setEstado("")}>Corrigir resposta</button></div></Pagina>
  );
  return (
    <Pagina titulo="Disponibilidade docente" sub={<>{c.nome}, semestre {c.semestre}. Responda até {dataCurta(c.prazo)}.</>}>
      <form className="grid gap-6" onSubmit={(e) => { e.preventDefault(); void enviar(); }}>
        <fieldset id="dias" className="folha min-w-0"><legend className="sr-only">Dias e turnos</legend><h2 className="titulo-cartao">Quando você pode dar aula?</h2><p className="mt-1 mb-4 text-sm text-suave">As aulas são das {horarioDe("M")} pela manhã e das {horarioDe("N")} à noite. Para marcar de segunda a sexta, toque em Manhã ou Noite.</p>
          <Horarios alto valor={r.disponibilidade} mudar={(disponibilidade) => { setR({ ...r, disponibilidade }); setErro(""); }} /></fieldset>
        <fieldset className="folha min-w-0"><legend className="sr-only">Disciplinas</legend><h2 className="titulo-cartao">Quais disciplinas você leciona?</h2><p className="mt-1 mb-3 text-sm text-suave">{lista.length ? "Desmarque as que não leciona mais e acrescente as que faltam." : "Busque pelo nome e acrescente."}</p>
          {lista.length > 0 && <ul className="mb-4 divide-y divide-linha border-y border-linha">{lista.map((n) => <li key={n}><label className="flex min-h-12 cursor-pointer items-center gap-3 py-2"><input type="checkbox" className="size-5 shrink-0 accent-principal" checked={r.disciplinas.includes(n)} onChange={() => marcar(n)} />{n}</label></li>)}</ul>}
          <label className="rotulo" htmlFor="fo-d">Acrescentar disciplina</label><input id="fo-d" className="campo min-h-12" value={busca} autoComplete="off" placeholder="Digite parte do nome" onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (achadas[0]) incluir(achadas[0]); } }} />
          {busca.trim() && (achadas.length ? <ul className="mt-1 rounded-lg border border-linha">{achadas.map((n) => <li key={n}><button type="button" className="min-h-12 w-full px-3 py-2 text-left hover:bg-plano" onClick={() => incluir(n)}>{n}</button></li>)}</ul> : <p className="mt-2 text-sm text-suave">Nenhuma outra disciplina com esse nome nos cursos.</p>)}</fieldset>
        <div className="folha"><h2 className="titulo-cartao">Algo mais?</h2><p className="mt-1 mb-4 text-sm text-suave">Opcional.</p>
          <label className="rotulo" htmlFor="fo-h">Quantas horas por semana gostaria de lecionar</label><input id="fo-h" type="number" inputMode="numeric" min={1} max={LIMITE} className="campo min-h-12 max-w-32" value={horas} onChange={(e) => setHoras(e.target.value)} /><p className="mt-1 text-sm text-suave">Até {LIMITE}, com no máximo {LIMITE_TURNO} por turno. É uma sugestão: quem define é a coordenação.</p>
          <label className="rotulo mt-5" htmlFor="fo-o">Observação para a coordenação</label><textarea id="fo-o" rows={3} maxLength={MAX_OBS} className="campo py-2.5" value={r.obs} onChange={(e) => setR({ ...r, obs: e.target.value })} /><p className="mt-1 text-sm text-suave">Não é preciso explicar motivos pessoais. Não informe dados de saúde nem documentos.</p></div>
        <div>{erro && <p role="alert" className="mb-3 rounded-lg bg-erro-claro px-4 py-3 text-erro">{erro}</p>}
          <button className="min-h-14 w-full rounded-lg bg-principal-claro px-5 text-lg font-medium text-na-principal-claro hover:brightness-105 disabled:opacity-60" disabled={estado === "enviando"}>{estado === "enviando" ? "Enviando…" : "Enviar resposta"}</button>
          <p className="mt-3 px-1 text-sm text-suave">Usamos estes dados só para planejar as aulas de {c.semestre}. A coordenação dos cursos de computação vê a sua resposta. Saiba mais na <LinkLegal qual="privacidade">Política de Privacidade</LinkLegal>.</p></div>
      </form></Pagina>
  );
}
