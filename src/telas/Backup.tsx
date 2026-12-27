import { useEffect, useRef, useState } from "react";
import { lerBackup } from "../arquivos";
import { diasSemBaixar, guardarCopia, lerCopia, listarCopias, type Copia } from "../copias";
import { avisar, mudar, useLoja } from "../loja";
import { SERVIDOR } from "../servidor";
import type { Dados } from "../tipos";
import { PREVIA, baixarBackup, entregar } from "../ui/entregar";
import { Pergunta } from "../ui/pecas";

const quando = (id: string) => new Date(id).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const resumo = (com: number, aulas: number) => `${com} de ${aulas} aulas com professor`;
const contar = (d: Dados) => resumo(d.aulas.filter((a) => a.professorId).length, d.aulas.length);

/** O arquivo no computador e as cópias que o navegador guarda sozinho. */
export function Backup({ restaura: pode, fechar }: { /** Pode substituir os dados de todos. */ restaura: boolean; fechar: () => void }) {
  const { dados: naTela, simulacao } = useLoja(), dados = simulacao?.real ?? naTela;
  const restaura = pode && !simulacao;
  const ref = useRef<HTMLInputElement>(null);
  const [copias, setCopias] = useState<Copia[]>([]);
  const [volta, setVolta] = useState<{ de: string; novo: Dados } | null>(null);
  const [erro, setErro] = useState("");
  const [dias, setDias] = useState(diasSemBaixar);
  useEffect(() => { listarCopias().then(setCopias, () => {}); }, []);
  const propor = async (de: string, ler: () => Promise<string>) => { setErro(""); try { setVolta({ de, novo: lerBackup(await ler()) }); } catch (e) { setErro((e as Error).message); } };
  const baixar = async () => { await baixarBackup(dados); setDias(diasSemBaixar()); };
  const restaurar = async () => { const v = volta!; try { await guardarCopia(dados, "antes"); } catch { /* o Desfazer continua valendo */ } mudar("Backup restaurado.", v.novo); fechar(); };
  return (
    <section className="mb-6 rounded-xl bg-plano p-4"><h3 className="titulo-cartao">Backup</h3>
      <p className="mt-1 mb-3 text-sm text-suave">{dias === null ? "Você ainda não baixou um backup neste navegador." : dias === 0 ? "Último backup baixado hoje." : `Último backup baixado há ${dias === 1 ? "1 dia" : `${dias} dias`}.`} Guarde o arquivo no computador ou em um pen drive.{simulacao && " O backup leva os dados reais, não a simulação. Para restaurar, encerre a simulação."}</p>
      <div className="flex flex-wrap gap-2"><button type="button" className="botao botao-forte" onClick={() => void baixar()}>{PREVIA ? "Copiar backup" : "Baixar backup"}</button>{restaura && <button type="button" className="botao" onClick={() => ref.current!.click()}>Restaurar de um arquivo</button>}
        <input ref={ref} type="file" accept=".json" className="hidden" aria-label="Restaurar backup" onChange={(e) => { const f = e.target.files?.[0]; if (f) void propor(f.name, () => { if (f.size > 5 * 1024 * 1024) throw new Error("O arquivo passa de 5 MB."); return f.text(); }); e.target.value = ""; }} /></div>
      {erro && <p role="alert" className="mt-3 text-erro">{erro}</p>}
      {copias.length > 0 && <details className="mt-3"><summary className="min-h-11 content-center font-medium">Cópias automáticas neste navegador ({copias.length})</summary>
        <p className="mb-1 text-sm text-suave">O sistema guarda uma por dia, antes da primeira alteração, e outra antes de cada importação ou substituição.</p>
        <ul className="lista divide-y divide-linha">{copias.map((c) => <li key={c.id} className="py-2"><p><strong className="font-medium">{quando(c.id)}</strong>{c.motivo === "antes" && <span className="text-sm text-suave">, antes de substituir</span>}</p><p className="text-sm text-suave">{resumo(c.com, c.aulas)}</p>
          <div className="mt-1 flex gap-5"><button type="button" className="elo min-h-10" aria-label={`Baixar a cópia de ${quando(c.id)}`} onClick={() => void lerCopia(c.id).then((t) => entregar(`coordenahub-${c.id.slice(0, 16).replace(/[:T]/g, "-")}.json`, t, "application/json"), () => avisar("Esta cópia não existe mais."))}>Baixar</button>{restaura && <button type="button" className="elo min-h-10" aria-label={`Restaurar a cópia de ${quando(c.id)}`} onClick={() => void propor(quando(c.id), () => lerCopia(c.id))}>Restaurar</button>}</div></li>)}</ul></details>}
      {volta && <Pergunta titulo="Restaurar este backup?" texto={`${volta.de}: ${contar(volta.novo)}. Agora: ${contar(dados)}. Os dados atuais são substituídos${SERVIDOR ? " para todos os coordenadores" : ""}, e uma cópia deles fica guardada neste navegador.`} acao="Restaurar" fechar={() => setVolta(null)} confirmar={() => void restaurar()} />}
    </section>
  );
}
