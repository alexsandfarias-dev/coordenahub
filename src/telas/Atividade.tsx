import { useEffect, useState } from "react";
import { useLoja } from "../loja";
import { haQuanto } from "../quando";
import { historico, type Alteracao } from "../servidor";

const QUANTAS = 6;
/** As últimas alterações de todos. Lê poucas por vez: cada leitura conta na cota gratuita do banco. */
export function Atividade({ verTudo }: { verTudo: () => void }) {
  const { dados } = useLoja();
  const [itens, setItens] = useState<Alteracao[] | null>(null);
  const [erro, setErro] = useState(false);
  const [, passar] = useState(0);
  useEffect(() => {
    let vale = true;
    // Espera as alterações em sequência terminarem.
    const t = setTimeout(() => { historico(undefined, QUANTAS).then((h) => { if (vale) { setItens(h.itens.slice(0, QUANTAS)); setErro(false); } }, () => { if (vale) setErro(true); }); }, itens ? 2500 : 0);
    return () => { vale = false; clearTimeout(t); };
  }, [dados]);
  useEffect(() => { const t = setInterval(() => passar((n) => n + 1), 60000); return () => clearInterval(t); }, []);
  return (
    <section data-guia="atividade" className="folha"><h2 className="titulo-cartao">Atividade recente</h2>
      {erro && !itens ? <p className="mt-2 text-sm text-suave">Não foi possível ler as alterações agora.</p> : !itens ? <p role="status" className="mt-2 text-sm text-suave">Lendo…</p> : !itens.length ? <p className="mt-2 text-sm text-suave">Ninguém alterou nada ainda.</p> : <>
        <ul className="mt-2 lista divide-y divide-linha">{itens.map((a) => <li key={a.id} className="py-2"><p className="leading-snug">{a.texto}</p><p className="text-sm text-suave">{a.quem || "Alguém"}, <time dateTime={a.quando} title={new Date(a.quando).toLocaleString("pt-BR")}>{haQuanto(a.quando)}</time></p></li>)}</ul>
        <button type="button" className="elo mt-1 min-h-11" onClick={verTudo}>Ver todas</button></>}
    </section>
  );
}
