import { useRef, useState } from "react";
import { comColunas, csvDisciplinas, csvProfessores, csvQuadro, importarDisciplinas, importarProfessores } from "../arquivos";
import { ehExemplo, exemplo, inicial, vazio } from "../exemplo";
import { mudar, useLoja } from "../loja";
declare const __VERSAO__: string;
import { NUVEM, SERVIDOR } from "../servidor";
import { abasDoExcel } from "../excel";
import type { Dados } from "../tipos";
import { guardarCopia } from "../copias";
import { PREVIA, entregar } from "../ui/entregar";
import { Backup } from "./Backup";
import { Gaveta, Pergunta } from "../ui/pecas";

const decodificar = async (f: File) => { const b = await f.arrayBuffer(); try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return new TextDecoder("windows-1252").decode(b); } };

export function Arquivos({ fechar }: { fechar: () => void }) {
  const { dados, semBackup, pessoa, simulacao } = useLoja();
  const substitui = !SERVIDOR || !!pessoa?.administra; // com servidor, trocar tudo afeta todo mundo
  const [trocar, setTrocar] = useState<{ titulo: string; aviso: string; novo: () => Dados } | null>(null);
  const [erro, setErro] = useState("");
  const importar = (ler: (t: string) => { dados: Dados; texto: string }, colunas: string[] = []) => async (f: File) => {
    setErro("");
    try {
      if (f.size > 5 * 1024 * 1024) throw new Error("O arquivo passa de 5 MB.");
      if (/\.xls$/i.test(f.name)) throw new Error("Este é o formato antigo do Excel. Salve como .xlsx e importe de novo.");
      const r = ler(/\.xlsx$/i.test(f.name) && colunas.length ? comColunas(await abasDoExcel(await f.arrayBuffer()), colunas) : await decodificar(f)); await guardarCopia(dados, "antes").catch(() => {}); mudar(r.texto, r.dados); fechar();
    } catch (e) { setErro((e as Error).message); }
  };
  const itens = [
    { nome: "Quadro de aulas", texto: "Planilha com turma, disciplina, dia e professor.", baixar: () => entregar(`quadro-${dados.semestre}.csv`, csvQuadro(dados), "text/csv") },
    { nome: "Professores", texto: "Nome, limite, disponibilidade, regras e disciplinas. Aceita Excel (.xlsx) e CSV. Quem já existe é atualizado; o que estiver em branco não muda.", baixar: () => entregar("professores.csv", csvProfessores(dados), "text/csv"), aceita: ".xlsx,.csv",
      importar: importar((t) => { const r = importarProfessores(dados, t); return { dados: r.dados, texto: `${r.n} professores importados.` }; }, ["nome"]) },
    { nome: "Disciplinas", texto: "Curso, período, disciplina, carga horária e modalidade. Aceita Excel (.xlsx) e CSV.", baixar: () => entregar("disciplinas.csv", csvDisciplinas(dados), "text/csv"), aceita: ".xlsx,.csv",
      importar: importar((t) => { const r = importarDisciplinas(dados, t); return { dados: r.dados, texto: `${r.n} disciplinas importadas.` }; }, ["curso", "periodo", "disciplina", "ch"]) },
  ];
  return (
    <Gaveta titulo="Arquivos" fechar={fechar}>
      <p className="text-sm mb-4">{SERVIDOR ? `Os dados ficam ${NUVEM ? "na nuvem" : "no servidor"} e são os mesmos para todos os coordenadores.` : "Os dados ficam só neste navegador. Para levar a outro computador ou enviar a um colega, use o backup."}</p>
      <Backup restaura={!SERVIDOR || !!pessoa?.edita} fechar={fechar} />
      <h3 className="titulo-cartao mb-2">Planilhas</h3>
      {erro && <p role="alert" className="mb-4 rounded-lg bg-erro-claro px-4 py-3 whitespace-pre-line text-erro">{erro}</p>}
      <ul className="lista divide-y divide-linha border-y border-linha">{itens.map((i) => (
        <li key={i.nome} className="py-2"><h4 className="titulo-cartao">{i.nome}</h4><p className="mb-3 text-sm text-suave">{i.texto}</p><div className="flex flex-wrap gap-2"><button type="button" className="botao" onClick={i.baixar}>{PREVIA ? "Copiar" : "Baixar"}</button>{i.importar && <Escolher nome={i.nome} aceita={i.aceita!} ao={i.importar} />}</div></li>))}</ul>
      {substitui && <><div className="mt-6 flex flex-wrap gap-x-6"><button type="button" className="elo min-h-11" onClick={() => setTrocar({ titulo: "Recomeçar com cursos e turmas de 2027.1?", aviso: "Cursos e turmas de 2027.1 carregados.", novo: () => ({ ...inicial(), professores: ehExemplo(dados) ? [] : dados.professores }) })}>Recomeçar com cursos e turmas</button><button type="button" className="elo min-h-11" onClick={() => setTrocar({ titulo: "Abrir a demonstração?", aviso: "Demonstração carregada.", novo: exemplo })}>Ver demonstração</button><button type="button" className="elo min-h-11" onClick={() => setTrocar({ titulo: "Começar do zero?", aviso: "Tudo foi apagado.", novo: vazio })}>Começar do zero</button></div>
      <p className="mt-2 text-sm text-suave">Os três substituem o que está na tela. Recomeçar mantém os professores do cadastro. A demonstração usa professores fictícios.</p></>}
      <p className="mt-6 text-sm text-suave">CoordenaHub {__VERSAO__}</p>
      {trocar && <Pergunta titulo={trocar.titulo} texto={`Isso substitui tudo o que está na tela${simulacao ? ", só na simulação" : SERVIDOR ? " para todos os coordenadores" : ""}${semBackup && !simulacao ? `, inclusive ${semBackup === 1 ? "1 alteração" : `${semBackup} alterações`} sem backup` : ""}.`} acao="Substituir" fechar={() => setTrocar(null)} confirmar={() => { void guardarCopia(dados, "antes").catch(() => {}).then(() => { mudar(trocar.aviso, trocar.novo()); fechar(); }); }} />}
    </Gaveta>
  );
}

function Escolher({ nome, aceita, ao }: { nome: string; aceita: string; ao: (f: File) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return <><button type="button" className="botao" onClick={() => ref.current!.click()}>Importar</button><input ref={ref} type="file" accept={aceita} className="hidden" aria-label={`Importar ${nome}`} onChange={(e) => { const f = e.target.files?.[0]; if (f) ao(f); e.target.value = ""; }} /></>;
}
