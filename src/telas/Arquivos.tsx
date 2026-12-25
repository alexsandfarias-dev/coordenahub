import { useRef, useState } from "react";
import { csvDisciplinas, csvProfessores, csvQuadro, importarDisciplinas, importarProfessores, lerBackup } from "../arquivos";
import { exemplo, inicial, vazio } from "../exemplo";
import { avisar, mudar, useLoja } from "../loja";
declare const __VERSAO__: string;
import type { Dados } from "../tipos";
import { Gaveta } from "../ui/pecas";

// A prévia publicada no Claude não permite baixar arquivos; nela o botão copia o conteúdo.
const PREVIA = import.meta.env.MODE === "previa";
async function entregar(nome: string, conteudo: string, tipo: string) {
  if (PREVIA) {
    try { await navigator.clipboard.writeText(conteudo.replace(/^\ufeff/, "")); avisar("Conteúdo copiado."); } catch { avisar("O navegador não permitiu copiar."); }
    return;
  }
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.href = url; a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const decodificar = async (f: File) => { const b = await f.arrayBuffer(); try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return new TextDecoder("windows-1252").decode(b); } };

export function Arquivos({ fechar }: { fechar: () => void }) {
  const { dados } = useLoja();
  const [erro, setErro] = useState("");
  const importar = (ler: (t: string) => { dados: Dados; texto: string }) => async (f: File) => {
    setErro("");
    try {
      if (f.size > 5 * 1024 * 1024) throw new Error("O arquivo passa de 5 MB.");
      if (/\.xlsx?$/i.test(f.name)) throw new Error("No Excel, use Salvar como e escolha CSV. Depois importe o arquivo .csv.");
      const r = ler(await decodificar(f)); mudar(r.texto, r.dados); fechar();
    } catch (e) { setErro((e as Error).message); }
  };
  const hoje = new Date().toLocaleDateString("sv-SE");
  const itens = [
    { nome: "Quadro de aulas", texto: "Planilha com turma, disciplina, dia e professor.", baixar: () => entregar(`quadro-${dados.semestre}.csv`, csvQuadro(dados), "text/csv") },
    { nome: "Professores", texto: "Nome, limite, disponibilidade e disciplinas. Quem já existe é atualizado.", baixar: () => entregar("professores.csv", csvProfessores(dados), "text/csv"), aceita: ".csv",
      importar: importar((t) => { const r = importarProfessores(dados, t); return { dados: r.dados, texto: `${r.n} professores importados.` }; }) },
    { nome: "Disciplinas", texto: "Curso, período, disciplina, carga horária e modalidade.", baixar: () => entregar("disciplinas.csv", csvDisciplinas(dados), "text/csv"), aceita: ".csv",
      importar: importar((t) => { const r = importarDisciplinas(dados, t); return { dados: r.dados, texto: `${r.n} disciplinas importadas.` }; }) },
    { nome: "Backup completo", texto: "Tudo em um arquivo. Importar substitui o que está na tela.", baixar: () => entregar(`coordenahub-${hoje}.json`, JSON.stringify(dados, null, 1), "application/json"), aceita: ".json",
      importar: importar((t) => ({ dados: lerBackup(t), texto: "Backup restaurado." })) },
  ];
  return (
    <Gaveta titulo="Arquivos" fechar={fechar}>
      <p className="mb-4">Os dados ficam só neste navegador. Para levar a outro computador ou enviar a um colega, use o backup.</p>
      {erro && <p role="alert" className="mb-4 rounded-lg bg-erro-claro px-4 py-3 whitespace-pre-line text-erro">{erro}</p>}
      <ul className="divide-y divide-linha border-y border-linha">{itens.map((i) => (
        <li key={i.nome} className="py-4"><h3 className="font-bold">{i.nome}</h3><p className="mb-3 text-suave">{i.texto}</p><div className="flex flex-wrap gap-2"><button type="button" className="botao" onClick={i.baixar}>{PREVIA ? "Copiar" : "Baixar"}</button>{i.importar && <Escolher nome={i.nome} aceita={i.aceita!} ao={i.importar} />}</div></li>))}</ul>
      <div className="mt-6 flex flex-wrap gap-x-6"><button type="button" className="elo min-h-11" onClick={() => { mudar("Professores e turmas de 2027.1 carregados.", inicial()); fechar(); }}>Recomeçar com professores e turmas</button><button type="button" className="elo min-h-11" onClick={() => { mudar("Dados de exemplo carregados.", exemplo()); fechar(); }}>Ver demonstração</button><button type="button" className="elo min-h-11" onClick={() => { mudar("Tudo foi apagado.", vazio()); fechar(); }}>Começar do zero</button></div>
      <p className="mt-2 text-suave">Os três substituem o que está na tela. A demonstração usa professores fictícios.</p>
      <p className="mt-6 text-suave">CoordenaHub {__VERSAO__}</p>
    </Gaveta>
  );
}

function Escolher({ nome, aceita, ao }: { nome: string; aceita: string; ao: (f: File) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return <><button type="button" className="botao" onClick={() => ref.current!.click()}>Importar</button><input ref={ref} type="file" accept={aceita} className="hidden" aria-label={`Importar ${nome}`} onChange={(e) => { const f = e.target.files?.[0]; if (f) ao(f); e.target.value = ""; }} /></>;
}
