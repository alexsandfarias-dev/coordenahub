import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { NUVEM } from "../servidor";
import { filtrar } from "./filtro";
import { CenaAjuda, CenaArraste, CenaBackup, CenaCenarios, CenaConfirmar, CenaEtapas, CenaFormulario, CenaMosaico, CenaRelatorio, CenaSemana, CenaSimular, CenaTroca } from "./cenas";

const CHAVE = "coordenahub:guia";
export const guiaVisto = () => { try { return !!localStorage.getItem(CHAVE); } catch { return true; } };
const marcar = () => { try { localStorage.setItem(CHAVE, "visto"); } catch { /* aparece de novo na próxima visita */ } };

interface Passo { tela: string; /** Nomes de data-guia, do preferido ao alternativo. */ onde: string[]; titulo: string; texto: string; cena: ReactNode; quem?: "edita" | "consulta"; antes?: () => void }
const turmas = () => filtrar({ ver: "turmas" });
/** Na ordem em que o trabalho acontece. Nenhum passo altera os dados. */
const PASSOS: Passo[] = [
  { tela: "painel", onde: ["etapa-atual", "passos"], quem: "edita", cena: <CenaEtapas />, titulo: "Comece pela etapa em destaque", texto: "O Painel mostra em que ponto está o planejamento. Ao concluir uma etapa, a seguinte recebe o destaque." },
  { tela: "painel", onde: ["passos"], quem: "consulta", cena: <CenaMosaico />, titulo: "Acompanhe pelo Painel", texto: "Seu acesso é de consulta: você vê tudo o que os coordenadores definem, sem risco de alterar." },
  { tela: "professores", onde: ["formulario", "novo-professor"], quem: "edita", cena: <CenaFormulario />, titulo: "Pergunte os dias aos professores", texto: NUVEM ? "Cada professor recebe um link, marca os dias em que pode lecionar e envia. A resposta entra no cadastro sozinha." : "Na ficha de cada professor, marque os dias em que ele pode lecionar e as disciplinas que assume." },
  { tela: "distribuicao", onde: ["gerar"], quem: "edita", antes: turmas, cena: <CenaCenarios />, titulo: "Compare três cenários", texto: "Carga cheia, equilibrada ou completar e corrigir. As barras mostram as horas de cada professor, e nada muda até você escolher." },
  { tela: "painel", onde: ["passos"], quem: "edita", cena: <CenaConfirmar />, titulo: "Confirme quem é novo na disciplina", texto: "Se ninguém tem a disciplina no cadastro, o sistema indica alguém da área. A lista aparece aqui para você confirmar ou trocar." },
  { tela: "distribuicao", onde: ["aula", "ver-por"], quem: "edita", antes: turmas, cena: <CenaTroca />, titulo: "Clique na aula para trocar o professor", texto: "O sistema sugere quem já leciona a disciplina. Se a pessoa não tem dia livre, use Abrir espaço na semana." },
  { tela: "distribuicao", onde: ["aula", "ver-por"], quem: "edita", antes: turmas, cena: <CenaArraste />, titulo: "Vermelho indica conflito", texto: "Arraste a aula para outro dia ou, no Painel, use Resolver automaticamente. No celular, toque na aula e troque o dia." },
  { tela: "distribuicao", onde: ["ver-por"], quem: "edita", antes: () => filtrar({ ver: "professores" }), cena: <CenaSemana />, titulo: "Veja a semana de cada professor", texto: "Em Professores, manhã e noite aparecem juntas, com o total de horas. Fica fácil ver quem está cheio e quem está livre." },
  { tela: "distribuicao", onde: ["mais-opcoes"], quem: "edita", antes: turmas, cena: <CenaSimular />, titulo: "Teste sem medo", texto: "Em Mais opções, Simular abre uma cópia só sua. No fim, você aplica, guarda ou descarta. Ali também ficam as versões e as salas." },
  { tela: "distribuicao", onde: ["ver-por"], quem: "consulta", antes: turmas, cena: <CenaMosaico />, titulo: "Veja o quadro da semana", texto: "Escolha o curso e o turno e consulte por turma, por professor ou por sala." },
  { tela: "relatorios", onde: ["mapa"], cena: <CenaRelatorio />, titulo: "Imprima ou envie o resultado", texto: "O mapa de turmas e os horários saem prontos para imprimir, em PDF ou Excel, ou para enviar pelo WhatsApp. Os Indicadores mostram a ocupação e as disciplinas em risco." },
  { tela: "painel", onde: ["arquivos", "menu"], quem: "edita", cena: <CenaBackup />, titulo: "Guarde uma cópia sua", texto: "Em Arquivos, baixe o backup para o seu computador. Em computador compartilhado, ao terminar, clique no seu nome e use Sair e apagar deste computador." },
  { tela: "como-usar", onde: ["procurar"], cena: <CenaAjuda />, titulo: "Procure quando tiver dúvida", texto: "Escreva o que quer fazer e clique em Mostrar na tela. O sistema abre o lugar certo e indica onde clicar." },
];
const achar = (onde: string) => [...document.querySelectorAll<HTMLElement>(`[data-guia="${onde}"]`)].find((e) => e.getClientRects().length > 0);

const NOMES: Record<string, string> = { painel: "Painel", professores: "Professores", distribuicao: "Distribuição", relatorios: "Relatórios", "como-usar": "Como usar" };

/** Percorre as telas na ordem do trabalho, iluminando cada parte. Com `um`, ilumina só aquele lugar. */
export function Guia({ um, edita = true, fechar }: { um?: { onde: string; titulo: string; texto: string }; edita?: boolean; fechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), cartao = useRef<HTMLDivElement>(null), titulo = useRef<HTMLHeadingElement>(null);
  const [passos] = useState<(Partial<Passo> & { onde: string[]; titulo: string; texto: string })[]>(() => um ? [{ ...um, onde: [um.onde] }] : PASSOS.filter((p) => !p.quem || p.quem === (edita ? "edita" : "consulta")));
  const [i, setI] = useState(um ? 0 : -1); // -1 é a abertura
  const [luz, setLuz] = useState<{ x: number; y: number; l: number; a: number } | null>(null);
  const [lugar, setLugar] = useState<{ x: number; y: number } | null>(null);
  const p = passos[i], fim = i === passos.length - 1;
  const sair = () => { if (!um) marcar(); fechar(); };
  const concluir = () => { sair(); location.hash = "painel"; scrollTo(0, 0); };
  const ir = (n: number) => { if (n < 0 || n >= passos.length) return; setI(n); titulo.current?.focus({ preventScroll: true }); };
  /** O lugar iluminado funciona: clicar nele já faz a ação. */
  const clicar = (x: number, y: number) => { if (um && luz && x >= luz.x && x <= luz.x + luz.l && y >= luz.y && y <= luz.y + luz.a) { const alvo = achar(um.onde); fechar(); if (alvo?.matches("button, a")) setTimeout(() => alvo.click()); } };
  // Antes de medir: fechado, o balão não tem tamanho e sairia da tela.
  useLayoutEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  useLayoutEffect(() => {
    let alvo: HTMLElement | undefined, quadro = 0, tentativas = 0;
    const medir = () => {
      if (!cartao.current) return;
      const L = innerWidth, A = innerHeight, m = 6, v = 14, cl = cartao.current.offsetWidth, ca = cartao.current.offsetHeight;
      if (!alvo?.isConnected) { setLuz(null); setLugar({ x: (L - cl) / 2, y: Math.max(12, (A - ca) / 2) }); return; }
      const r = alvo.getBoundingClientRect(), x = Math.max(4, r.left - m), y = Math.max(4, r.top - m), l = Math.min(L - 4, r.right + m) - x, a = Math.min(A - 4, r.bottom + m) - y;
      const meioX = Math.min(L - cl - 12, Math.max(12, x)), meioY = Math.min(A - ca - 12, Math.max(12, y));
      setLuz({ x, y, l, a });
      // Do lado, embaixo ou em cima: onde couber sem cobrir o que está iluminado.
      setLugar(x + l + v + cl + 12 <= L ? { x: x + l + v, y: meioY } : y + a + v + ca + 12 <= A ? { x: meioX, y: y + a + v } : y - v - ca >= 12 ? { x: meioX, y: y - v - ca } : x - v - cl >= 12 ? { x: x - v - cl, y: meioY } : { x: meioX, y: Math.max(12, A - ca - 12) });
    };
    const chegar = () => {
      alvo = p?.onde.map(achar).find(Boolean);
      if (p && !alvo && tentativas++ < 60) { quadro = requestAnimationFrame(chegar); return; } // a tela ainda está abrindo
      if (alvo && !alvo.closest("header, nav")) {
        const r = alvo.getBoundingClientRect(), junto = r.height + 28 + cartao.current!.offsetHeight;
        scrollTo(0, scrollY + r.top - Math.max(80, (innerHeight - junto) / 2));
      } else if (alvo) { const q = alvo.getBoundingClientRect(); if (q.top < 0 || q.bottom > innerHeight) alvo.scrollIntoView({ block: "nearest" }); }
      medir();
    };
    // Ao trocar de tela, a página volta ao topo; o tutorial procura o lugar de novo, depois disso.
    const trocou = () => { cancelAnimationFrame(quadro); tentativas = 0; quadro = requestAnimationFrame(() => { quadro = requestAnimationFrame(chegar); }); };
    addEventListener("hashchange", trocou);
    p?.antes?.();
    if (p?.tela && location.hash !== `#${p.tela}`) location.replace(`#${p.tela}`); else chegar();
    const o = new ResizeObserver(medir); o.observe(document.body); o.observe(cartao.current!);
    addEventListener("resize", medir); addEventListener("scroll", medir, true);
    return () => { cancelAnimationFrame(quadro); o.disconnect(); removeEventListener("hashchange", trocou); removeEventListener("resize", medir); removeEventListener("scroll", medir, true); };
  }, [i]);
  const SIMPLES = "min-h-11 rounded-lg px-3 font-semibold hover:bg-plano", MOVE = "motion-safe:transition-[left,top,width,height] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(.3,.9,.4,1)]";
  return (
    <dialog ref={ref} onClick={(e) => clicar(e.clientX, e.clientY)} aria-labelledby="guia-t" aria-describedby="guia-d" onCancel={(e) => { e.preventDefault(); sair(); }}
      onKeyDown={(e) => { if (um || i < 0) return; if (e.key === "ArrowRight") ir(i + 1); if (e.key === "ArrowLeft") ir(i - 1); }} className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent">
      {luz ? <div aria-hidden className={`absolute rounded-xl ${um ? "cursor-pointer" : ""} ${MOVE}`} style={{ left: luz.x, top: luz.y, width: luz.l, height: luz.a, boxShadow: "0 0 0 3px var(--manha), 0 0 0 200vmax rgb(10 12 25 / 0.62)" }} /> : <div aria-hidden className="absolute inset-0 bg-[rgb(10_12_25/0.62)]" />}
      <div ref={cartao} className={`absolute max-h-[calc(100dvh-24px)] overflow-y-auto rounded-2xl border border-fundo bg-fundo p-5 dark:border-suave ${um ? "w-[min(360px,calc(100vw-24px))]" : "w-[min(400px,calc(100vw-24px))]"} ${MOVE}`} style={lugar ? { left: lugar.x, top: lugar.y } : { visibility: "hidden" }}>
        {um ? <><h2 id="guia-t" className="text-xl leading-tight font-semibold">{p.titulo}</h2><p id="guia-d" className="mt-2">{p.texto}</p><button type="button" autoFocus className="botao botao-forte mt-5 w-full" onClick={sair}>Entendi</button></>
        : !p ? <><CenaEtapas /><h2 id="guia-t" className="mt-4 text-2xl leading-tight font-semibold">Conheça o CoordenaHub</h2><p id="guia-d" className="mt-2">Um passeio por {passos.length} pontos do sistema, na ordem em que o trabalho acontece. Leva cerca de três minutos e nada será alterado.</p>
            <div className="mt-5 flex flex-wrap items-center gap-2"><button type="button" autoFocus className="botao botao-forte" onClick={() => ir(0)}>Iniciar tutorial</button><button type="button" className={SIMPLES} onClick={sair}>Agora não</button></div>
            <p className="mt-3 text-base text-suave">Para rever depois, abra Como usar e clique em Ver tutorial.</p></>
        : <><div className="-mt-2 -mr-2 mb-1 flex items-center"><span className="text-base text-suave"><strong className="font-semibold text-tinta">{NOMES[p.tela!]}</strong>, passo {i + 1} de {passos.length}</span><button type="button" className="ml-auto grid size-11 place-items-center rounded-lg text-suave hover:bg-plano hover:text-tinta" onClick={sair} aria-label="Encerrar o tutorial"><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
            <div key={i}>{p.cena}</div>
            <div aria-live="polite"><h2 id="guia-t" ref={titulo} tabIndex={-1} className="mt-4 text-xl leading-tight font-semibold outline-none">{p.titulo}</h2><p id="guia-d" className="mt-2">{p.texto}</p></div>
            <div className="mt-4 flex items-center gap-2"><div aria-hidden className="mr-auto flex gap-1">{passos.map((_, n) => <span key={n} className={`h-1.5 rounded-full motion-safe:transition-[width] ${n === i ? "w-5 bg-principal-claro" : n < i ? "w-2 bg-principal dark:bg-suave" : "w-2 bg-linha"}`} />)}</div>
              <button type="button" className={SIMPLES} onClick={() => ir(i - 1)} hidden={i === 0}>Voltar</button>
              <button type="button" className="botao botao-forte" onClick={() => (fim ? concluir() : ir(i + 1))}>{fim ? "Ir para o Painel" : "Próximo"}</button></div></>}
      </div>
    </dialog>
  );
}
