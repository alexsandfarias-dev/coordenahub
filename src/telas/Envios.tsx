import { useState } from "react";
import { useCorreio } from "../correio";
import { comoData, dataCurta, fimDoDia, mensagem, novoConvite, situacoes, type Convite, type Envio, type Situacao } from "../formulario";
import { avisar, useLoja } from "../loja";
import { semAcento } from "../regras";
import { Gaveta, Pergunta } from "../ui/pecas";

const DIA = 864e5;
const nuvem = () => import("../nuvem");
/** Links individuais do formulário: criar, enviar e ver quem respondeu. */
export function Envios({ abrirProfessor, fechar }: { abrirProfessor: (id: string) => void; fechar: () => void }) {
  const { dados } = useLoja(), { pronto, negado, convites, respostas } = useCorreio();
  const l = situacoes(dados, convites, respostas), n = (...s: Situacao[]) => l.filter((x) => s.includes(x.situacao)).length;
  const ativos = l.flatMap((x) => (x.convite ? [x.convite] : [])), maior = Math.max(0, ...ativos.map((c) => c.prazo));
  const [data, setData] = useState("");
  const [aba, setAba] = useState<"" | Situacao>("");
  const [busca, setBusca] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [cancelar, setCancelar] = useState<Envio | null>(null);
  const escolhida = data || comoData(maior > Date.now() ? maior : Date.now() + 14 * DIA), prazo = fimDoDia(escolhida), vale = prazo > Date.now();
  const sem = n("sem"), mudou = ativos.some((c) => c.prazo !== prazo);
  const fazer = async (f: () => Promise<void>, texto: string) => { setOcupado(true); try { await f(); if (texto) avisar(texto); } catch { avisar("Não foi possível salvar. Confira a sua conexão e tente de novo."); } finally { setOcupado(false); } };
  const criar = (q: Envio[]) => fazer(async () => (await nuvem()).salvarConvites(q.map((x) => (x.convite ? { ...x.convite, prazo } : novoConvite(dados, x.prof, prazo)))), q.length === 1 ? "Link criado." : sem ? "Links criados. Agora envie a cada professor." : "Prazo atualizado.");
  const enviado = (c: Convite) => { void nuvem().then((m) => m.salvarConvites([{ ...c, enviado: Date.now() }])).catch(() => avisar("Não foi possível marcar como enviado.")); };
  const copiar = async (c: Convite) => { try { await navigator.clipboard.writeText(mensagem(c)); avisar(`Mensagem para ${c.nome} copiada.`); enviado(c); } catch { avisar("O navegador não permitiu copiar."); } };
  const abas: ["" | Situacao, string, number][] = [["", "Todos", l.length], ["enviar", "A enviar", n("enviar")], ["aguarda", "Sem resposta", n("aguarda")], ["vencido", "Prazo encerrado", n("vencido")], ["respondeu", "Responderam", n("respondeu")]];
  const texto = ({ situacao: s, convite: c, resposta: r }: Envio) => s === "respondeu" ? `Respondeu em ${dataCurta(r!.quando)}` : s === "aguarda" ? `Enviado em ${dataCurta(c!.enviado!)}, sem resposta` : s === "vencido" ? `Prazo encerrado em ${dataCurta(c!.prazo)}` : s === "enviar" ? "Ainda não enviado" : "Sem link";
  const vistos = l.filter((x) => (!aba || x.situacao === aba) && semAcento(x.prof.nome).includes(semAcento(busca))).sort((a, b) => a.prof.nome.localeCompare(b.prof.nome));
  return (
    <Gaveta titulo="Formulário de disponibilidade" sub="Cada professor recebe um link só dele, responde pelo celular e a resposta entra no cadastro." fechar={fechar}>
      {negado ? <p role="alert" className="rounded-lg bg-erro-claro px-4 py-3 text-erro">Os formulários ainda não foram liberados no Firebase. Publique as regras de segurança desta versão e abra o sistema de novo.</p> : !pronto ? <p role="status" className="text-sm text-suave">Lendo…</p> : <>
        <form className="rounded-xl bg-plano p-4" onSubmit={(e) => { e.preventDefault(); if (vale) void criar(l); }}>
          {ativos.length > 0 && <p className="mb-3 text-lg"><strong className="text-2xl">{n("respondeu")}</strong> de {l.length} responderam</p>}
          <label className="rotulo" htmlFor="en-p">Responder até</label><div className="flex flex-wrap gap-3"><input id="en-p" type="date" required className="campo w-auto" min={comoData(Date.now())} value={escolhida} onChange={(e) => setData(e.target.value)} />
            {(sem > 0 || mudou) && <button className="botao botao-forte" disabled={ocupado || !vale}>{sem ? (sem === 1 ? "Criar 1 link" : `Criar ${sem} links`) : "Atualizar o prazo"}</button>}</div></form>
        {ativos.length > 0 && <>
          <div role="group" aria-label="Mostrar" className="-mx-5 mt-5 flex gap-1 overflow-x-auto px-5">{abas.map(([id, nome, q]) => (!id || q > 0 || id === aba) && <button key={id} type="button" aria-pressed={aba === id} onClick={() => setAba(id)} className="min-h-11 shrink-0 rounded-lg px-3 font-medium hover:bg-plano aria-pressed:bg-principal-claro aria-pressed:text-na-principal-claro">{nome} <span className="font-normal opacity-80">{q}</span></button>)}</div>
          <input type="search" className="campo mt-3" placeholder="Buscar professor" aria-label="Buscar professor" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <ul className="mt-3 divide-y divide-linha border-y border-linha">{vistos.map((x) => { const c = x.convite, s = x.situacao; return (
            <li key={x.prof.id} className="py-3"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><button type="button" className="elo text-left font-medium" onClick={() => abrirProfessor(x.prof.id)}>{x.prof.nome}</button><p className={s === "respondeu" ? "text-certo" : "text-suave"}>{texto(x)}</p></div>
                {c && <button type="button" className="elo min-h-10 shrink-0 text-suave" aria-label={`Cancelar o link de ${x.prof.nome}`} onClick={() => setCancelar(x)}>Cancelar</button>}</div>
              {c && (s === "enviar" || s === "aguarda") ? <div className="mt-2 flex flex-wrap gap-2"><a className={`botao ${s === "enviar" ? "botao-forte" : ""}`} href={`https://wa.me/?text=${encodeURIComponent(mensagem(c))}`} target="_blank" rel="noopener noreferrer" onClick={() => enviado(c)}>{s === "enviar" ? "Abrir no WhatsApp" : "Reenviar no WhatsApp"}</a><button type="button" className="botao" onClick={() => void copiar(c)}>Copiar mensagem</button></div>
                : (s === "sem" || s === "vencido") && <button type="button" className="botao mt-2" disabled={ocupado || !vale} onClick={() => void criar([x])}>{c ? `Reabrir até ${dataCurta(prazo)}` : "Criar link"}</button>}</li>); })}</ul>
          {!vistos.length && <p className="py-4 text-sm text-suave">Nenhum professor encontrado.</p>}</>}
      </>}
      {cancelar && <Pergunta titulo={`Cancelar o link de ${cancelar.prof.nome}?`} texto={cancelar.resposta ? "O link deixa de funcionar e a observação enviada é apagada. Os dias e as disciplinas continuam no cadastro." : "O link deixa de funcionar. Você pode criar outro quando quiser."} acao="Cancelar link" fechar={() => setCancelar(null)} confirmar={() => { const ids = convites.filter((c) => c.professorId === cancelar.prof.id).map((c) => c.id); void fazer(async () => (await nuvem()).excluirConvites(ids), "Link cancelado."); }} />}
    </Gaveta>
  );
}
