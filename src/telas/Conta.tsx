import { useEffect, useState } from "react";
import { useLoja } from "../loja";
import { cookie } from "../django";
import { NUVEM, historico, type Alteracao } from "../servidor";
import { Pessoas } from "./Pessoas";
import { Gaveta } from "../ui/pecas";

export function Conta({ fechar }: { fechar: () => void }) {
  const { pessoa } = useLoja();
  const [itens, setItens] = useState<Alteracao[]>([]);
  const [mais, setMais] = useState(false);
  const [estado, setEstado] = useState<"lendo" | "pronto" | "erro">("lendo");
  const ler = (antes?: string) => { setEstado("lendo"); historico(antes).then((h) => { setItens((i) => (antes ? [...i, ...h.itens] : h.itens)); setMais(h.mais); setEstado("pronto"); }).catch(() => setEstado("erro")); };
  useEffect(() => ler(), []);
  if (!pessoa) return null;
  return (
    <Gaveta titulo={pessoa.nome} sub={pessoa.administra ? "Administrador" : pessoa.edita ? "Coordenador" : "Somente leitura"} fechar={fechar}>
      {NUVEM ? <><p className="mb-3 break-all text-suave">{pessoa.login}</p><button type="button" className="botao mb-8" onClick={() => void import("../nuvem").then((n) => n.sair())}>Sair</button>{pessoa.administra && <Pessoas />}</>
      : <div className="mb-8 flex flex-wrap gap-3"><a className="botao" href="/senha/">Trocar senha</a>{pessoa.administra && <a className="botao" href="/admin/contas/usuario/">Pessoas</a>}
        <form method="post" action="/sair/"><input type="hidden" name="csrfmiddlewaretoken" value={cookie("csrftoken")} /><button className="botao">Sair</button></form></div>}
      <h3 className="text-lg font-bold">Últimas alterações</h3>
      <ul className="divide-y divide-linha">{itens.map((a) => <li key={a.id} className="py-2.5"><p>{a.texto}</p><p className="text-suave">{a.quem || "Alguém"}, {new Date(a.quando).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</p></li>)}</ul>
      {estado === "erro" ? <p className="py-3">Não foi possível ler as alterações. <button type="button" className="elo" onClick={() => ler()}>Tentar de novo</button></p> : estado === "lendo" ? <p className="py-3 text-suave">Lendo…</p> : !itens.length ? <p className="py-3 text-suave">Ninguém alterou nada ainda.</p> : mais && <button type="button" className="botao mt-3" onClick={() => ler(String(itens.at(-1)!.id))}>Ver mais antigas</button>}
    </Gaveta>
  );
}
