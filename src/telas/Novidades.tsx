import { useLoja } from "../loja";
import { NOVIDADES } from "../novidades";
import { Gaveta } from "../ui/pecas";

declare const __VERSAO__: string;

export function Novidades({ fechar }: { fechar: () => void }) {
  const { pessoa } = useLoja(), edita = !pessoa || pessoa.edita;
  const versoes = NOVIDADES.map((v) => ({ ...v, itens: v.itens.filter((i) => edita || !i.edita) })).filter((v) => v.itens.length);
  return (
    <Gaveta titulo="Novidades" sub={`Você está usando a versão ${__VERSAO__}.`} fechar={fechar}>
      <ul className="divide-y divide-linha">{versoes.flatMap((v) => v.itens.map((i) => (
        <li key={i.titulo} className="py-4 first:pt-1"><div className="flex items-baseline justify-between gap-4"><h3 className="text-lg leading-snug font-bold">{i.titulo}</h3><span className="shrink-0 text-[15px] text-suave"><span className="sr-only">Versão </span>{v.versao}</span></div>
          <p className="mt-1 text-suave">{i.texto}</p>
          {i.tela && <a className="elo mt-1 inline-flex min-h-11 items-center font-semibold" href={`#${i.tela}`} onClick={fechar} aria-label={`Abrir a tela: ${i.titulo}`}>Abrir a tela</a>}</li>)))}</ul>
    </Gaveta>
  );
}
