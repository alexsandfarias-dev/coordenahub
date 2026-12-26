import { useEffect, useState } from "react";
import { desfazer, fecharAviso, useLoja } from "./loja";
import { SERVIDOR } from "./servidor";
import { Arquivos } from "./telas/Arquivos";
import { Conta } from "./telas/Conta";
import { Cursos } from "./telas/Cursos";
import { Distribuicao } from "./telas/Distribuicao";
import { Painel } from "./telas/Painel";
import { Professores } from "./telas/Professores";
import { Relatorios } from "./telas/Relatorios";
import { Duvidas, Rodape } from "./telas/Rodape";
import { useTema } from "./ui/tema";

const TELAS = [
  { id: "painel", nome: "Painel", icone: "M4 13h6V4H4zM14 20h6V11h-6zM4 20h6v-3H4zM14 7h6V4h-6z" },
  { id: "distribuicao", nome: "Distribuição", icone: "M4 5h16v15H4zM4 10h16M9 10v10M15 10v10" },
  { id: "relatorios", nome: "Relatórios", icone: "M6 3h9l4 4v14H6zM9.5 17v-4M12.5 17V9M15.5 17v-2" },
  { id: "professores", nome: "Professores", icone: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-6 8-6s8 2 8 6" },
  { id: "cursos", nome: "Cursos", icone: "M12 5 2 10l10 5 10-5zM6 12.5V17c2 2 10 2 12 0v-4.5" },
] as const;
type Tela = (typeof TELAS)[number]["id"];
const daUrl = (): Tela => TELAS.find((t) => t.id === location.hash.slice(1))?.id ?? "painel";

export function App() {
  const { dados, aviso, salva, pessoa, espera } = useLoja();
  const [tela, setTela] = useState<Tela>(daUrl);
  const [arquivos, setArquivos] = useState(false);
  const [conta, setConta] = useState(false);
  const [escuro, trocarTema] = useTema();
  useEffect(() => { const f = () => { setTela(daUrl()); if (location.hash === "#duvidas") setTimeout(() => document.getElementById("duvidas")?.scrollIntoView()); else scrollTo(0, 0); }; if (location.hash === "#duvidas") f(); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => { document.title = `${TELAS.find((t) => t.id === tela)!.nome} | CoordenaHub`; }, [tela]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== "z" || (e.target as HTMLElement).closest("input,textarea")) return;
      e.preventDefault(); desfazer();
    };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, []);
  return (
    <div className="flex min-h-dvh flex-col pb-16 md:pb-0">
      <header className="mx-auto print:hidden flex w-full max-w-[1360px] flex-wrap items-center gap-x-8 px-4 py-3 md:px-8">
        <a href="#painel" className="text-xl font-extrabold tracking-tight">CoordenaHub</a>
        <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-linha bg-fundo pb-[env(safe-area-inset-bottom)] md:static md:flex md:gap-1 md:border-0 md:pb-0 print:hidden">
          {TELAS.map((t) => (
            <a key={t.id} href={`#${t.id}`} aria-current={tela === t.id ? "page" : undefined} className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[12px] font-semibold text-suave hover:text-tinta aria-[current]:text-tinta md:min-h-11 md:rounded-lg md:px-4 md:text-base md:aria-[current]:bg-plano">
              <svg viewBox="0 0 24 24" className="size-6 md:hidden" fill="none" stroke="currentColor" strokeWidth={tela === t.id ? 2.4 : 1.7} strokeLinejoin="round" strokeLinecap="round" aria-hidden><path d={t.icone} /></svg>{t.nome}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <span className="mr-2 hidden text-suave sm:inline">Semestre {dados.semestre}</span>
          <button type="button" className="botao" onClick={() => setArquivos(true)}>Arquivos</button>
          <button type="button" className="botao px-3" onClick={trocarTema} aria-label={escuro ? "Usar modo claro" : "Usar modo escuro"} title={escuro ? "Modo claro" : "Modo escuro"}>
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={escuro ? "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v2M12 21v2M1 12h2M21 12h2M4 4l1.5 1.5M18.5 18.5 20 20M4 20l1.5-1.5M18.5 5.5 20 4" : "M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z"} /></svg>
          </button>
          {pessoa && <button type="button" className="botao px-3" onClick={() => setConta(true)} aria-label={`Conta de ${pessoa.nome}`}><span className="sm:hidden">{pessoa.nome[0].toUpperCase()}</span><span className="hidden max-w-32 truncate sm:inline">{pessoa.nome}</span></button>}
        </div>
      </header>
      {!salva && <p role="alert" className="bg-erro-claro px-4 py-3 text-center text-erro">Este navegador não está guardando os dados. Baixe um backup em Arquivos antes de fechar a página.</p>}
      {!!espera && <p role="alert" className="bg-manha px-4 py-3 text-center font-semibold text-na-manha">Sem conexão com o servidor. {espera === 1 ? "1 alteração será enviada" : `${espera} alterações serão enviadas`} quando ela voltar; não feche a página.</p>}
      <main className="flex-1">{tela === "painel" ? <><Painel /><Duvidas /></> : tela === "distribuicao" ? <Distribuicao /> : tela === "relatorios" ? <Relatorios /> : tela === "professores" ? <Professores /> : <Cursos />}</main>
      <Rodape abrirArquivos={() => setArquivos(true)} />
      {arquivos && <Arquivos fechar={() => setArquivos(false)} />}
      {SERVIDOR && conta && <Conta fechar={() => setConta(false)} />}
      <div aria-live="polite">
        {aviso && <Aviso key={aviso.id} texto={aviso.texto} desfaz={aviso.desfaz} />}
      </div>
    </div>
  );
}

/** Popover nativo: fica acima da gaveta aberta. */
function Aviso({ texto, desfaz }: { texto: string; desfaz: boolean }) {
  return (
    <div popover="manual" ref={(e) => { if (e && !e.matches(":popover-open")) e.showPopover(); }} className="fixed inset-x-4 top-auto bottom-44 mx-auto my-0 w-fit max-w-[calc(100vw-32px)] rounded-xl bg-tinta text-fundo md:bottom-24">
      <div className="flex items-center gap-4 py-2 pr-2 pl-5"><span className="py-2">{texto}</span>
        {desfaz && <button type="button" className="min-h-11 rounded-lg px-3 font-bold underline underline-offset-4" onClick={desfazer}>Desfazer</button>}
        <button type="button" className="min-h-11 min-w-11 rounded-lg" aria-label="Dispensar aviso" onClick={fecharAviso}>✕</button></div>
    </div>
  );
}
