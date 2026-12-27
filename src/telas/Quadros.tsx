import { useEffect, useMemo, useState } from "react";
import { dataCurta } from "../formulario";
import { avisar, useLoja } from "../loja";
import { assinatura, quadroDe, textoDoQuadro, type Quadro } from "../quadro";
import { analisar, horas, semAcento } from "../regras";
import { entregar } from "../ui/entregar";
import { imagemDoQuadro } from "../ui/imagemQuadro";
import { Gaveta } from "../ui/pecas";
import { TODOS, abrirRelatorio, verQuadros } from "./filtro";

/** Abre a folha pronta e chama a impressão, que também salva em PDF. */
const imprimir = (professor = "") => { verQuadros(null); abrirRelatorio("horarios", { professor, curso: TODOS }); setTimeout(() => print(), 700); };

type Envios = Record<string, { quando: number; a: string }>;
const chaveDe = (semestre: string) => `coordenahub:quadros:${semestre}`;
const ler = (s: string): Envios => { try { return JSON.parse(localStorage.getItem(chaveDe(s)) ?? "{}"); } catch { return {}; } };
type Situacao = "enviar" | "mudou" | "enviado";

/** O horário de cada professor, em mensagem e imagem. `id` vazio mostra a lista. */
export function Quadros({ id, fechar }: { id: string; fechar: () => void }) {
  const { dados } = useLoja();
  const an = useMemo(() => analisar(dados), [dados]);
  const [envios, setEnvios] = useState(() => ler(dados.semestre));
  const [aba, setAba] = useState<"" | Situacao>("");
  const [busca, setBusca] = useState("");
  const lista = useMemo(() => dados.professores.flatMap((p) => { const q = quadroDe(dados, an, p.id); return q ? [q] : []; }).sort((a, b) => a.nome.localeCompare(b.nome)), [dados, an]);
  const situacao = (q: Quadro): Situacao => { const e = envios[q.id]; return !e ? "enviar" : e.a === assinatura(q) ? "enviado" : "mudou"; };
  const marcar = (q: Quadro) => { const n = { ...ler(dados.semestre), [q.id]: { quando: Date.now(), a: assinatura(q) } }; try { localStorage.setItem(chaveDe(dados.semestre), JSON.stringify(n)); } catch { /* sem armazenamento, só não lembra */ } setEnvios(n); };
  const aberto = id && lista.find((q) => q.id === id);
  if (id) {
    const resto = lista.filter((q) => q.id !== id && situacao(q) !== "enviado"), depois = aberto && (resto.find((q) => q.nome.localeCompare(aberto.nome) > 0) ?? resto[0]);
    return (
      <Gaveta key={id} titulo={aberto ? aberto.nome : "Quadro de horários"} sub={aberto ? `${horas(aberto.horas)} por semana` : undefined} fechar={fechar}>
        <button type="button" className="elo mb-3 min-h-10" onClick={() => verQuadros("")}>Ver todos os professores</button>
        {aberto ? <Enviar q={aberto} enviado={situacao(aberto) === "enviado"} marcar={() => marcar(aberto)} /> : <p>Este professor ainda não tem aulas em {dados.semestre}.</p>}
        {depois && <button type="button" className="botao mt-6 w-full" onClick={() => verQuadros(depois.id)}>Próximo: {depois.nome}</button>}
      </Gaveta>
    );
  }
  const n = (s: Situacao) => lista.filter((q) => situacao(q) === s).length;
  const abas: ["" | Situacao, string, number][] = [["", "Todos", lista.length], ["enviar", "A enviar", n("enviar")], ["mudou", "Mudaram", n("mudou")], ["enviado", "Enviados", n("enviado")]];
  const vistos = lista.filter((q) => (!aba || situacao(q) === aba) && semAcento(q.nome).includes(semAcento(busca)));
  return (
    <Gaveta titulo="Quadros de horários" sub="Envie a cada professor o horário dele, em imagem e mensagem prontas para o WhatsApp." fechar={fechar}>
      {!lista.length ? <p>Nenhum professor tem aula ainda. Gere a distribuição primeiro.</p> : <>
        <div role="group" aria-label="Mostrar" className="-mx-5 flex gap-1 overflow-x-auto px-5">{abas.map(([i, nome, q]) => (!i || q > 0 || i === aba) && <button key={i} type="button" aria-pressed={aba === i} onClick={() => setAba(i)} className="min-h-11 shrink-0 rounded-lg px-3 font-medium hover:bg-plano aria-pressed:bg-principal-claro aria-pressed:text-na-principal-claro">{nome} <span className="font-normal opacity-80">{q}</span></button>)}</div>
        <button type="button" className="botao mt-3 w-full" onClick={() => imprimir()}>Imprimir todos os horários</button>
        <input type="search" className="campo mt-3" placeholder="Buscar professor" aria-label="Buscar professor" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <ul className="mt-3 divide-y divide-linha border-y border-linha">{vistos.map((q) => { const s = situacao(q), e = envios[q.id]; return (
          <li key={q.id}><button type="button" onClick={() => verQuadros(q.id)} className="-mx-2 flex min-h-14 w-[calc(100%+16px)] items-center justify-between gap-4 rounded-lg px-2 py-2 text-left hover:bg-plano"><span className="min-w-0"><strong className="block truncate font-medium">{q.nome}</strong><span className={s === "mudou" ? "text-erro" : s === "enviado" ? "text-certo" : "text-suave"}>{s === "enviar" ? "Ainda não enviado" : s === "mudou" ? `Mudou depois do envio de ${dataCurta(e.quando)}` : `Enviado em ${dataCurta(e.quando)}`}</span></span><span className="shrink-0 text-sm text-suave">{horas(q.horas)}</span></button></li>); })}</ul>
        {!vistos.length && <p className="py-4 text-sm text-suave">Nenhum professor encontrado.</p>}
        <p className="mt-4 text-sm text-suave">A marca de enviado fica só neste navegador.</p></>}
    </Gaveta>
  );
}

const TOQUE = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
function Enviar({ q, enviado, marcar }: { q: Quadro; enviado: boolean; marcar: () => void }) {
  const [provisorio, setProvisorio] = useState(true);
  const [img, setImg] = useState<{ blob: Blob; url: string } | null>(null);
  const [falhou, setFalhou] = useState(false);
  const texto = textoDoQuadro(q, provisorio), versao = assinatura(q), nome = `horario-${semAcento(q.nome).replace(/[^a-z0-9]+/g, "-")}-${q.semestre}.png`;
  useEffect(() => {
    let vale = true, url = "";
    imagemDoQuadro(q, provisorio).then((blob) => { if (vale) { url = URL.createObjectURL(blob); setImg({ blob, url }); } }, () => { if (vale) setFalhou(true); });
    return () => { vale = false; if (url) URL.revokeObjectURL(url); };
  }, [versao, provisorio]);
  const arquivo = img && new File([img.blob], nome, { type: "image/png" }), compartilha = TOQUE && !!arquivo && !!navigator.canShare?.({ files: [arquivo] });
  const compartilhar = async () => { try { await navigator.share({ files: [arquivo!], text: texto }); marcar(); } catch (e) { if ((e as Error).name !== "AbortError") avisar("Não foi possível compartilhar. Baixe a imagem e envie pelo WhatsApp."); } };
  const copiar = async () => { try { await navigator.clipboard.write([new ClipboardItem({ "image/png": img!.blob })]); avisar("Imagem copiada. Na conversa do WhatsApp, use Ctrl+V."); } catch { avisar("O navegador não permitiu copiar. Use Baixar imagem."); } };
  return (
    <>
      {q.conflito && <p className="mb-4 rounded-lg bg-erro-claro px-4 py-3 text-erro">Este horário tem conflito para resolver. Confira antes de enviar.</p>}
      <label className="mb-4 flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 shrink-0 accent-principal" checked={provisorio} onChange={(e) => setProvisorio(e.target.checked)} />Avisar que ainda pode mudar</label>
      <div className="grid gap-2.5">
        {compartilha ? <button type="button" className="botao botao-forte min-h-12" onClick={compartilhar}>Compartilhar imagem</button> : <button type="button" className="botao botao-forte min-h-12" disabled={!img} onClick={copiar}>1. Copiar imagem</button>}
        <a className="botao min-h-12" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" onClick={marcar}>{compartilha ? "Enviar só a mensagem" : "2. Abrir no WhatsApp com a mensagem"}</a>
        <button type="button" className="elo min-h-11 text-left" disabled={!img} onClick={() => void entregar(nome, img!.blob, "image/png")}>Baixar imagem</button>
        <button type="button" className="elo min-h-11 text-left" onClick={() => imprimir(q.id)}>Imprimir ou salvar em PDF</button></div>
      {enviado && <p className="mt-2 text-certo">Marcado como enviado.</p>}
      {falhou ? <p className="mt-4 text-sm text-suave">Não foi possível montar a imagem. A mensagem funciona normalmente.</p> : img ? <img src={img.url} alt={`Quadro de horários de ${q.nome}`} className="mt-4 w-full rounded-xl border border-borda" /> : <p role="status" className="mt-4 text-sm text-suave">Montando a imagem…</p>}
      <details className="mt-4"><summary className="min-h-11 content-center font-medium">Ver a mensagem</summary><p className="rounded-lg bg-plano p-4 whitespace-pre-line">{texto.replace(/\*/g, "")}</p></details>
    </>
  );
}
