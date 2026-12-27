import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { desfazer, fecharAviso, useLoja } from "./loja";
import { useMeus } from "./meus";
import { NUVEM, SERVIDOR } from "./servidor";
import { Arquivos } from "./telas/Arquivos";
import { Busca } from "./telas/Busca";
import { ComoUsar } from "./telas/ComoUsar";
import { Conta } from "./telas/Conta";
import { Cursos } from "./telas/Cursos";
import { Distribuicao } from "./telas/Distribuicao";
import { Guia, guiaVisto } from "./telas/Guia";
import { MenuCelular, type ItemMenu } from "./telas/MenuCelular";
import { Painel } from "./telas/Painel";
import { Pessoas } from "./telas/Pessoas";
import { FichaProfessor, Professores } from "./telas/Professores";
import { Relatorios } from "./telas/Relatorios";
import { FaixaSimulacao } from "./telas/FaixaSimulacao";
import { Rodape } from "./telas/Rodape";
import { pedirAjuda, useAjuda } from "./telas/filtro";
import { Gaveta, Marca } from "./ui/pecas";
import { useTema } from "./ui/tema";

const TELAS = [
  { id: "painel", nome: "Painel", icone: "M4 13h6V4H4zM14 20h6V11h-6zM4 20h6v-3H4zM14 7h6V4h-6z" },
  { id: "distribuicao", nome: "Distribuição", icone: "M4 5h16v15H4zM4 10h16M9 10v10M15 10v10" },
  { id: "relatorios", nome: "Relatórios", icone: "M6 3h9l4 4v14H6zM9.5 17v-4M12.5 17V9M15.5 17v-2" },
  { id: "professores", nome: "Professores", icone: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-6 8-6s8 2 8 6" },
  { id: "cursos", nome: "Cursos", icone: "M12 5 2 10l10 5 10-5zM6 12.5V17c2 2 10 2 12 0v-4.5" },
] as const;
type Tela = (typeof TELAS)[number]["id"] | "como-usar";
const daUrl = (): Tela => location.hash === "#como-usar" || location.hash === "#duvidas" ? "como-usar" : TELAS.find((t) => t.id === location.hash.slice(1).split("/")[0])?.id ?? "painel";

const AJUDA = "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1 1-1.1 1.8M12 16.8v.1", PASTA = "M4 6h6l2 2h8v11H4z", SOL = "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v2M12 21v2M1 12h2M21 12h2M4 4l1.5 1.5M18.5 18.5 20 20M4 20l1.5-1.5M18.5 5.5 20 4", LUA = "M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z", PESSOAS = "M16 11a3.5 3.5 0 1 0 0-7M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.5 2.8-5.5 6.5-5.5s6.5 2 6.5 5.5M17.5 14.7c2.4.6 4 2.4 4 5.3";
/** Só o ícone no celular; ícone e nome no menu lateral. */
const ACAO = "botao px-3 lg:min-h-11 lg:justify-start lg:gap-3 lg:border-transparent lg:bg-transparent lg:font-normal lg:text-menu lg:hover:bg-plano curto:justify-center";
const MENU = "coordenahub:menu";
const menuCurto = () => { try { return localStorage.getItem(MENU) === "curto"; } catch { return false; } };
const Icone = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" className="size-6 shrink-0 text-icone lg:size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden><path d={d} /></svg>;

export function App() {
  const { dados, aviso, salva, pessoa, espera, simulacao } = useLoja();
  const [tela, setTela] = useState<Tela>(daUrl);
  const [arquivos, setArquivos] = useState(false);
  const [conta, setConta] = useState(false);
  const [pessoas, setPessoas] = useState(false);
  const [menu, setMenu] = useState(false);
  const destaque = useAjuda();
  const [guia, setGuia] = useState(false);
  // Só depois de a tela existir: o guia ilumina partes dela.
  useEffect(() => { if (daUrl() === "painel" && !guiaVisto()) setGuia(true); }, []);
  const verGuia = () => { location.hash = "painel"; setTimeout(() => setGuia(true), 60); };
  const [buscando, setBuscando] = useState(false);
  const [prof, setProf] = useState<string | null>(null);
  const [escuro, trocarTema] = useTema();
  const [curto, setCurto] = useState(menuCurto);
  const recolher = () => { setCurto(!curto); try { localStorage.setItem(MENU, curto ? "largo" : "curto"); } catch { /* vale só até fechar a página */ } };
  /** Sem o texto ao lado, o nome aparece ao passar o mouse. */
  const dica = (nome: string) => (curto ? nome : undefined);
  useEffect(() => { const f = () => { setTela(daUrl()); if (location.hash === "#duvidas") setTimeout(() => document.getElementById("duvidas")?.scrollIntoView()); else scrollTo(0, 0); }; if (location.hash === "#duvidas") f(); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => { document.title = `${TELAS.find((t) => t.id === tela)?.nome ?? "Como usar"} | CoordenaHub`; }, [tela]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (!document.querySelector("dialog[open]")) setBuscando(true); return; }
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== "z" || (e.target as HTMLElement).closest("input,textarea")) return;
      e.preventDefault(); desfazer();
    };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, []);
  const administra = NUVEM && !!pessoa?.administra && !simulacao;
  const itensMenu: ItemMenu[] = [
    { nome: "Como usar", sub: "Passo a passo e dúvidas comuns", icone: <Icone d={AJUDA} />, ir: () => { location.hash = "como-usar"; } },
    { nome: "Arquivos", sub: "Importar planilhas e baixar backup", icone: <Icone d={PASTA} />, ir: () => setArquivos(true) },
    ...(administra ? [{ nome: "Usuários", sub: "Quem pode entrar no sistema", icone: <Icone d={PESSOAS} />, ir: () => setPessoas(true) }] : []),
    { nome: escuro ? "Modo claro" : "Modo escuro", sub: "Muda as cores neste aparelho", icone: <Icone d={escuro ? SOL : LUA} />, ir: trocarTema },
    ...(pessoa ? [{ nome: pessoa.nome, sub: "Sua conta, últimas alterações e sair", icone: <Icone d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-6 8-6s8 2 8 6" />, ir: () => setConta(true) }] : []),
  ];
  return (
    <div style={simulacao && { "--faixa": "60px" } as CSSProperties} data-menu={curto ? "curto" : "largo"} className={`flex min-h-dvh flex-col pb-16 motion-safe:transition-[padding] motion-safe:duration-200 lg:pb-0 print:min-h-0 print:p-0 ${curto ? "lg:pl-19" : "lg:pl-60"}`}>
      <header className={`flex items-center gap-2 bg-fundo px-4 py-3 lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 motion-safe:transition-[width] motion-safe:duration-200 lg:overflow-x-hidden ${curto ? "lg:w-19" : "lg:w-60"} lg:flex-col lg:items-stretch lg:gap-1 lg:overflow-y-auto lg:border-r lg:border-linha lg:bg-fundo lg:px-3 lg:py-5 print:hidden`}>
        <a href="#painel" aria-label="CoordenaHub" className="mr-auto flex items-center gap-2.5 text-xl font-medium tracking-tight lg:mr-0 lg:px-2 lg:pb-4 curto:justify-center curto:px-0"><span className="hidden sm:block"><Marca /></span><span className="leading-tight curto:hidden">CoordenaHub<span className="hidden text-base font-normal tracking-normal text-suave lg:block">Semestre {dados.semestre}</span></span></a>
        <button type="button" data-guia="buscar" onClick={() => setBuscando(true)} aria-label="Buscar professor, turma ou disciplina" title={curto ? "Buscar (Ctrl+K)" : "Ctrl+K"} className="botao px-3 lg:mb-3 lg:justify-start lg:font-normal lg:text-suave curto:justify-center"><Icone d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5" /><span className="hidden lg:inline curto:hidden">Buscar</span><kbd className="ml-auto hidden font-sans text-sm lg:inline curto:hidden">Ctrl K</kbd></button>
        <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-linha bg-fundo pb-[env(safe-area-inset-bottom)] print:hidden lg:static lg:flex lg:flex-col lg:gap-1 lg:border-0 lg:pb-0">
          {TELAS.map((t) => (
            <a key={t.id} data-guia={t.id === "cursos" ? undefined : t.id} href={`#${t.id}`} aria-label={t.nome} title={dica(t.nome)} aria-current={tela === t.id ? "page" : undefined} className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-menu aria-[current]:font-medium aria-[current]:text-principal aria-[current]:[&>svg]:text-current lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-lg lg:px-3 lg:text-base lg:hover:bg-plano lg:aria-[current]:bg-principal-claro lg:aria-[current]:font-medium lg:aria-[current]:text-na-principal-claro lg:aria-[current]:[&>svg]:text-current curto:justify-center"><Icone d={t.icone} /><span className="curto:hidden">{t.nome}</span></a>
          ))}
        </nav>
        <Andamento />
        <button type="button" data-guia="menu" className="botao px-4 lg:hidden" onClick={() => setMenu(true)}><Icone d="M4 7h16M4 12h16M4 17h16" />Menu</button>
        <div className="hidden lg:flex lg:flex-col lg:items-stretch lg:gap-1 lg:pt-3">
          <a href="#como-usar" aria-label="Como usar" title={dica("Como usar")} aria-current={tela === "como-usar" ? "page" : undefined} className={`${ACAO} hidden lg:inline-flex lg:aria-[current]:bg-principal-claro lg:aria-[current]:font-medium lg:aria-[current]:text-na-principal-claro lg:aria-[current]:[&>svg]:text-current`}><Icone d={AJUDA} /><span className="curto:hidden">Como usar</span></a>
          <button type="button" className={ACAO} data-guia="arquivos" onClick={() => setArquivos(true)} aria-label="Arquivos" title={dica("Arquivos")}><Icone d={PASTA} /><span className="hidden lg:inline curto:hidden">Arquivos</span></button>
          {administra && <button type="button" data-guia="pessoas" className={ACAO} onClick={() => setPessoas(true)} aria-label="Usuários" title={dica("Usuários")}><Icone d={PESSOAS} /><span className="curto:hidden">Usuários</span></button>}
          <button type="button" className={ACAO} onClick={trocarTema} aria-label={escuro ? "Usar modo claro" : "Usar modo escuro"} title={dica(escuro ? "Modo claro" : "Modo escuro")}><Icone d={escuro ? SOL : LUA} /><span className="hidden lg:inline curto:hidden">{escuro ? "Modo claro" : "Modo escuro"}</span></button>
          {pessoa && <button type="button" className={ACAO} onClick={() => setConta(true)} aria-label={`Conta de ${pessoa.nome}`} title={dica(pessoa.nome)}><span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-principal-claro text-sm font-medium text-na-principal-claro">{pessoa.nome[0].toUpperCase()}</span><span className="hidden truncate lg:inline curto:hidden">{pessoa.nome}</span></button>}
          <button type="button" className={`${ACAO} hidden lg:inline-flex`} onClick={recolher} aria-expanded={!curto} aria-label={curto ? "Expandir o menu" : "Recolher o menu"} title={dica("Expandir o menu")}><Icone d={curto ? "M6 6l6 6-6 6M13 6l6 6-6 6" : "M18 6l-6 6 6 6M11 6l-6 6 6 6"} /><span className="curto:hidden">Recolher menu</span></button>
        </div>
      </header>
      {simulacao && <FaixaSimulacao s={simulacao} />}
      {!salva && <p role="alert" className="bg-erro-claro px-4 py-3 text-center text-erro">Este navegador não está guardando os dados. Baixe um backup em Arquivos antes de fechar a página.</p>}
      {!!espera && <p role="alert" className="bg-aviso px-4 py-3 text-center text-na-aviso">Sem conexão com o servidor. {espera === 1 ? "1 alteração será enviada" : `${espera} alterações serão enviadas`} quando ela voltar; não feche a página.</p>}
      <main className="flex-1">{tela === "painel" ? <Painel verHistorico={() => setConta(true)} /> : tela === "distribuicao" ? <Distribuicao /> : tela === "relatorios" ? <Relatorios /> : tela === "professores" ? <Professores /> : tela === "como-usar" ? <ComoUsar abrirArquivos={() => setArquivos(true)} verGuia={verGuia} /> : <Cursos />}</main>
      <Rodape abrirArquivos={() => setArquivos(true)} />
      {guia && <Guia edita={!pessoa || pessoa.edita} fechar={() => setGuia(false)} />}
      {destaque && <Guia um={destaque} fechar={() => pedirAjuda(null)} />}
      {buscando && <Busca abrirProfessor={setProf} fechar={() => setBuscando(false)} />}
      {prof && <FichaProfessor key={prof} id={prof} fechar={() => setProf(null)} />}
      {menu && <MenuCelular itens={itensMenu} fechar={() => setMenu(false)} />}
      {pessoas && <Gaveta titulo="Usuários" sub="Quem pode entrar no CoordenaHub e o que cada um pode fazer." fechar={() => setPessoas(false)}><Pessoas /></Gaveta>}
      {arquivos && <Arquivos fechar={() => setArquivos(false)} />}
      {SERVIDOR && conta && <Conta fechar={() => setConta(false)} />}
      <div aria-live="polite">
        {aviso && <Aviso key={aviso.id} texto={aviso.texto} desfaz={aviso.desfaz} />}
      </div>
    </div>
  );
}

/** Quanto já foi distribuído, visível em todas as telas do computador. */
function Andamento() {
  const { dados, espera, simulacao } = useLoja();
  const meus = useMeus(dados.cursos);
  const { com, total } = useMemo(() => {
    const turmas = new Map(dados.turmas.map((t) => [t.id, t.cursoId])), prof = new Map(dados.aulas.map((a) => [a.id, a.professorId]));
    const l = dados.aulas.filter((a) => meus.tem(turmas.get(a.turmaId) ?? ""));
    return { com: l.filter((a) => (a.juntoDe ? prof.get(a.juntoDe) : a.professorId)).length, total: l.length };
  }, [dados, meus.cursos]);
  return <a href="#painel" aria-label={`${com} de ${total} aulas com professor`} title={`${com} de ${total} aulas com professor`} className="mt-auto hidden rounded-lg px-3 py-2 hover:bg-plano lg:block curto:px-1.5" hidden={!total}><span aria-hidden className="hidden text-center text-sm font-semibold curto:block">{Math.floor((com / (total || 1)) * 100)}%</span><span className="text-base text-suave curto:hidden"><strong className="text-tinta">{com}</strong> de {total} com professor</span><span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-linha"><span className="block h-full rounded-full bg-principal" style={{ width: `${(com / (total || 1)) * 100}%` }} /></span>{SERVIDOR && <span className="mt-1.5 block text-sm text-suave curto:hidden">{simulacao ? "Simulação, só você vê" : espera ? "Aguardando conexão" : "Tudo salvo"}</span>}</a>;
}

/** Popover nativo: fica acima da gaveta aberta. */
function Aviso({ texto, desfaz }: { texto: string; desfaz: boolean }) {
  return (
    <div popover="manual" ref={(e) => { if (e && !e.matches(":popover-open")) e.showPopover(); }} className="fixed inset-x-4 top-auto bottom-44 mx-auto my-0 lg:left-64 w-fit max-w-[calc(100vw-32px)] rounded-xl border border-borda-botao bg-cartao text-tinta shadow-lg lg:bottom-24">
      <div className="flex items-center gap-4 py-2 pr-2 pl-5"><span className="py-2">{texto}</span>
        {desfaz && <button type="button" className="min-h-11 rounded-lg px-3 font-medium underline underline-offset-4" onClick={desfazer}>Desfazer</button>}
        <button type="button" className="min-h-11 min-w-11 rounded-lg" aria-label="Dispensar aviso" onClick={fecharAviso}>✕</button></div>
    </div>
  );
}
