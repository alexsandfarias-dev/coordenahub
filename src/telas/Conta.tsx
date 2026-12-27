import { useEffect, useState } from "react";
import { apagarDesteComputador, pausarCopias } from "../copias";
import { avisar, useLoja } from "../loja";
import { cookie } from "../django";
import { NUVEM, historico, type Alteracao } from "../servidor";
import { Gaveta } from "../ui/pecas";

export function Conta({ fechar }: { fechar: () => void }) {
  const { pessoa, espera } = useLoja();
  const sair = async (apagar: boolean) => {
    if (apagar) { pausarCopias(true); try { await apagarDesteComputador(); } catch { pausarCopias(false); fechar(); return avisar("Não foi possível apagar os dados deste computador. Tente de novo."); } }
    await (await import("../nuvem")).sair();
  };
  const [itens, setItens] = useState<Alteracao[]>([]);
  const [mais, setMais] = useState(false);
  const [estado, setEstado] = useState<"lendo" | "pronto" | "erro">("lendo");
  const ler = (antes?: string) => { setEstado("lendo"); historico(antes).then((h) => { setItens((i) => (antes ? [...i, ...h.itens] : h.itens)); setMais(h.mais); setEstado("pronto"); }).catch(() => setEstado("erro")); };
  useEffect(() => ler(), []);
  if (!pessoa) return null;
  return (
    <Gaveta titulo={pessoa.nome} sub={pessoa.administra ? "Administrador" : pessoa.edita ? "Coordenador" : "Somente leitura"} fechar={fechar}>
      {NUVEM ? <><p className="mb-3 break-all text-sm text-suave">{pessoa.login}</p><div className="flex flex-wrap gap-3"><button type="button" className="botao" onClick={() => void sair(false)}>Sair</button><button type="button" className="botao" disabled={!!espera} onClick={() => void sair(true)}>Sair e apagar deste computador</button></div><p className="mt-2 mb-8 text-sm text-suave">{espera ? "Há alterações esperando conexão. Aguarde antes de apagar." : "Em computador compartilhado, use a segunda opção. Ela tira daqui as cópias automáticas e as simulações. A distribuição na nuvem continua."}</p></>
      : <div className="mb-8 flex flex-wrap gap-3"><a className="botao" href="/senha/">Trocar senha</a>{pessoa.administra && <a className="botao" href="/admin/contas/usuario/">Usuários</a>}
        <form method="post" action="/sair/"><input type="hidden" name="csrfmiddlewaretoken" value={cookie("csrftoken")} /><button className="botao">Sair</button></form></div>}
      <h3 className="titulo-cartao">Últimas alterações</h3>
      <ul className="lista divide-y divide-linha">{itens.map((a) => <li key={a.id} className="py-2"><p>{a.texto}</p><p className="text-sm text-suave">{a.quem || "Alguém"}, {new Date(a.quando).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</p></li>)}</ul>
      {estado === "erro" ? <p className="py-3">Não foi possível ler as alterações. <button type="button" className="elo" onClick={() => ler()}>Tentar de novo</button></p> : estado === "lendo" ? <p className="py-3 text-sm text-suave">Lendo…</p> : !itens.length ? <p className="py-3 text-sm text-suave">Ninguém alterou nada ainda.</p> : mais && <button type="button" className="botao mt-3" onClick={() => ler(String(itens.at(-1)!.id))}>Ver mais antigas</button>}
    </Gaveta>
  );
}
