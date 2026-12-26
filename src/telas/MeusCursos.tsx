import { useState } from "react";
import { avisar, useLoja } from "../loja";
import { escolherMeus, useMeus } from "../meus";
import { Gaveta } from "../ui/pecas";
import { filtrar } from "./filtro";

export function MeusCursos({ fechar }: { fechar: () => void }) {
  const { dados } = useLoja();
  const meus = useMeus(dados.cursos);
  const [ids, setIds] = useState(meus.filtra ? meus.cursos.map((c) => c.id) : []);
  const usar = (l: string[]) => { escolherMeus(l); filtrar({ curso: "" }); avisar(l.length ? "Seus cursos foram guardados neste navegador." : "Mostrando todos os cursos."); fechar(); };
  return (
    <Gaveta titulo="Quais cursos você coordena?" sub="O Painel, a Distribuição e os Relatórios passam a abrir neles." fechar={fechar}>
      <form onSubmit={(e) => { e.preventDefault(); usar(ids); }}>
        <ul className="mb-5 divide-y divide-linha border-y border-linha">{dados.cursos.map((c) => (
          <li key={c.id}><label className="flex min-h-12 cursor-pointer items-center gap-3 py-2"><input type="checkbox" className="size-5 shrink-0 accent-noite dark:accent-manha" checked={ids.includes(c.id)} onChange={() => setIds(ids.includes(c.id) ? ids.filter((x) => x !== c.id) : [...ids, c.id])} />{c.nome}</label></li>))}</ul>
        <div className="flex flex-wrap gap-3"><button className="botao botao-forte" disabled={!ids.length}>Mostrar estes</button>{meus.filtra && <button type="button" className="botao" onClick={() => usar([])}>Mostrar todos</button>}</div>
      </form>
    </Gaveta>
  );
}
