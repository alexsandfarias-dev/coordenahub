import { useLayoutEffect, useRef, useState } from "react";
import { SERVIDOR } from "../servidor";

const CHAVE = "coordenahub:guia";
export const guiaVisto = () => { try { return !!localStorage.getItem(CHAVE); } catch { return true; } };
const marcar = () => { try { localStorage.setItem(CHAVE, "visto"); } catch { /* aparece de novo na próxima visita */ } };

/** `onde` é o data-guia do elemento que fica iluminado. */
const PASSOS = [
  { onde: "passos", titulo: "Siga a etapa em destaque", texto: "Este quadro diz o que fazer agora. Ao concluir uma etapa, a próxima fica em destaque." },
  { onde: "professores", titulo: "Diga quando cada um pode", texto: "Em Professores ficam as disciplinas, o limite de horas, os dias livres e as regras de cada um." },
  { onde: "cursos", titulo: "Acompanhe cada curso", texto: "A barra mostra quantas aulas já têm professor. Abra o curso para ver as turmas." },
  { onde: "distribuicao", titulo: "Ajuste no quadro", texto: "Em Distribuição, veja por turma, professor ou sala. Clique na aula para trocar o professor." },
  { onde: "relatorios", titulo: "Confira e imprima", texto: "Em Relatórios, escolha o que quer imprimir: o mapa de turmas, os horários dos professores ou uma lista para conferir." },
  { onde: "arquivos", titulo: SERVIDOR ? "Traga suas planilhas" : "Guarde um backup", texto: SERVIDOR ? "Em Arquivos você importa professores e disciplinas do Excel e baixa cópias." : "Os dados ficam só neste navegador. Baixe o backup em Arquivos sempre que avançar. Lá também se importa do Excel." },
];
const achar = (onde: string) => [...document.querySelectorAll<HTMLElement>(`[data-guia="${onde}"]`)].find((e) => e.getClientRects().length > 0);

/** Mostra o sistema em poucos passos, iluminando cada parte da tela. Com `um`, ilumina só aquele lugar. */
export function Guia({ um, fechar }: { um?: { onde: string; titulo: string; texto: string }; fechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), cartao = useRef<HTMLDivElement>(null);
  const [passos] = useState(() => um ? [um] : PASSOS.filter((p) => achar(p.onde)));
  const [i, setI] = useState(0);
  const [luz, setLuz] = useState<{ x: number; y: number; l: number; a: number; cx: number; cy: number } | null>(null);
  const sair = () => { if (um) return fechar(); marcar(); fechar(); scrollTo(0, 0); };
  /** O lugar iluminado funciona: clicar nele já faz a ação. */
  const clicar = (x: number, y: number) => { if (um && luz && x >= luz.x && x <= luz.x + luz.l && y >= luz.y && y <= luz.y + luz.a) { const alvo = achar(um.onde); fechar(); if (alvo?.matches("button, a")) setTimeout(() => alvo.click()); } };
  // Antes de medir: fechado, o balão não tem tamanho e sairia da tela.
  useLayoutEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); if (!passos.length) sair(); return () => d.close(); }, []);
  useLayoutEffect(() => {
    const alvo = passos[i] && achar(passos[i].onde);
    if (!alvo) return;
    const q = alvo.getBoundingClientRect();
    if (!alvo.closest("header")) alvo.scrollIntoView({ block: "center" }); else if (q.top < 0 || q.bottom > innerHeight) scrollTo(0, 0);
    const medir = () => {
      const r = alvo.getBoundingClientRect(), c = cartao.current!.getBoundingClientRect(), L = innerWidth, A = innerHeight, m = 6, v = 14;
      const x = Math.max(4, r.left - m), y = Math.max(4, r.top - m), l = Math.min(L - 4, r.right + m) - x, a = Math.min(A - 4, r.bottom + m) - y;
      const noMeio = Math.min(L - c.width - 12, Math.max(12, x)), lado = x + l + v + c.width < L && l < 320;
      const cy = lado ? Math.min(A - c.height - 12, Math.max(12, y)) : y + a + v + c.height < A ? y + a + v : y - v - c.height > 0 ? y - v - c.height : A - c.height - 12;
      setLuz({ x, y, l, a, cx: lado ? x + l + v : noMeio, cy: Math.max(12, cy) });
    };
    medir(); addEventListener("resize", medir); addEventListener("scroll", medir, true);
    return () => { removeEventListener("resize", medir); removeEventListener("scroll", medir, true); };
  }, [i]);
  const p = passos[i], fim = i === passos.length - 1;
  if (!p) return <dialog ref={ref} />;
  return (
    <dialog ref={ref} onClick={(e) => clicar(e.clientX, e.clientY)} aria-labelledby="guia-t" aria-describedby="guia-d" onCancel={(e) => { e.preventDefault(); sair(); }} className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent">
      {luz && <div aria-hidden className={`absolute rounded-xl ${um ? "cursor-pointer" : ""} ring-3 ring-manha motion-safe:transition-all motion-safe:duration-200`} style={{ left: luz.x, top: luz.y, width: luz.l, height: luz.a, boxShadow: "0 0 0 3px var(--manha), 0 0 0 200vmax rgb(10 12 25 / 0.62)" }} />}
      <div ref={cartao} className="absolute w-[min(360px,calc(100vw-24px))] rounded-2xl bg-fundo p-5 motion-safe:transition-all motion-safe:duration-200" style={luz ? { left: luz.cx, top: luz.cy } : { visibility: "hidden" }}>
        <div aria-live="polite"><h2 id="guia-t" className="text-xl leading-tight font-bold">{p.titulo}</h2><p id="guia-d" className="mt-2">{p.texto}</p></div>
        {um ? <button type="button" autoFocus className="botao botao-forte mt-5 w-full" onClick={sair}>Entendi</button> : <div className="mt-5 flex items-center gap-2"><span className="mr-auto text-suave">{i + 1} de {passos.length}</span>
          {i === 0 ? <button type="button" className="min-h-11 rounded-lg px-3 font-semibold hover:bg-plano" onClick={sair}>Pular</button> : <button type="button" className="min-h-11 rounded-lg px-3 font-semibold hover:bg-plano" onClick={() => setI(i - 1)}>Voltar</button>}
          <button type="button" autoFocus className="botao botao-forte" onClick={() => (fim ? sair() : setI(i + 1))}>{fim ? "Começar" : "Próximo"}</button></div>}
      </div>
    </dialog>
  );
}
