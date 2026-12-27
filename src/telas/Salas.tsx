import { useMemo, useState } from "react";
import { criarSalas, excluirSala, salasDasTurmas } from "../acoes";
import { mudar, useLoja } from "../loja";
import { useMeus } from "../meus";
import { codigoTurma, nomeSala } from "../regras";
import { TURNOS, type Turno } from "../tipos";
import { Gaveta, Opcoes, Pergunta } from "../ui/pecas";

export function CadastrarSalas({ fechar }: { fechar: () => void }) {
  const { dados } = useLoja();
  const [texto, setTexto] = useState("");
  const [sai, setSai] = useState<string | null>(null);
  const depois = useMemo(() => criarSalas(dados, texto), [dados, texto]), n = depois.salas.length - dados.salas.length;
  const sala = dados.salas.find((s) => s.id === sai);
  const usos = sala ? dados.turmas.filter((t) => t.salaId === sala.id).length + dados.aulas.filter((a) => a.salaId === sala.id).length : 0;
  return (
    <Gaveta titulo="Salas" sub="Cada sala comporta uma turma por dia e turno." fechar={fechar}>
      <form onSubmit={(e) => { e.preventDefault(); if (!n) return; mudar(n === 1 ? "1 sala cadastrada." : `${n} salas cadastradas.`, depois); setTexto(""); }}>
        <label className="rotulo" htmlFor="sl-n">Novas salas, uma por linha</label>
        <textarea id="sl-n" className="campo py-2" rows={5} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={"101\n102\nLaboratório 1"} />
        <button className="botao botao-forte mt-3" disabled={!n}>{n > 1 ? `Cadastrar ${n} salas` : "Cadastrar sala"}</button></form>
      {dados.salas.length > 0 && <ul className="mt-6 lista divide-y divide-linha border-y border-linha">{dados.salas.map((s) => <li key={s.id} className="flex items-center justify-between gap-3 py-1"><span className="font-medium">{nomeSala(s)}</span><button type="button" className="elo min-h-11 text-suave" aria-label={`Excluir ${nomeSala(s)}`} onClick={() => setSai(s.id)}>Excluir</button></li>)}</ul>}
      {sala && <Pergunta titulo={`Excluir ${nomeSala(sala)}?`} texto={usos ? `${usos === 1 ? "1 turma ou aula fica" : `${usos} turmas ou aulas ficam`} sem sala.` : "Nenhuma turma usa esta sala."} acao="Excluir sala" fechar={() => setSai(null)} confirmar={() => mudar(`${nomeSala(sala)} excluída.`, excluirSala(dados, sala.id))} />}
    </Gaveta>
  );
}

/** Uma sala por turma, de uma vez. Uma aula em outro lugar se resolve na ficha da aula. */
export function SalasDasTurmas({ turno, fechar }: { turno: Turno; fechar: () => void }) {
  const { dados } = useLoja();
  const meus = useMeus(dados.cursos);
  const [t, setT] = useState(turno);
  const [escolhas, setEscolhas] = useState<Record<string, string>>({});
  const de = (id: string) => escolhas[id] ?? dados.turmas.find((x) => x.id === id)!.salaId ?? "";
  const mudadas = dados.turmas.filter((x) => de(x.id) !== (x.salaId ?? ""));
  return (
    <Gaveta titulo="Salas das turmas" sub="A sala escolhida vale para todas as aulas da turma." fechar={fechar}>
      <Opcoes<Turno> rotulo="Turno" valor={t} opcoes={TURNOS} mudar={setT} />
      {meus.cursos.map((c) => { const l = dados.turmas.filter((x) => x.cursoId === c.id && x.turno === t).sort((a, b) => a.periodo - b.periodo || a.numero - b.numero); return l.length > 0 && (
        <section key={c.id} className="mt-6"><h3 className="titulo-cartao">{c.nome}</h3><ul className="mt-1 lista divide-y divide-linha border-y border-linha">{l.map((x) => {
          const junto = de(x.id) ? dados.turmas.filter((y) => y.id !== x.id && y.turno === t && de(y.id) === de(x.id)) : [];
          return <li key={x.id} className="py-2"><label className="flex items-center justify-between gap-4"><span><strong className="font-medium">{codigoTurma(dados, x)}</strong><span className="block text-sm text-suave">{x.periodo}º período</span></span>
            <select className="campo w-44" value={de(x.id)} onChange={(e) => setEscolhas({ ...escolhas, [x.id]: e.target.value })}><option value="">Sem sala</option>{dados.salas.map((s) => <option key={s.id} value={s.id}>{nomeSala(s)}</option>)}</select></label>
            {junto.length > 0 && <p className="mt-1 text-base text-erro">Mesma sala de {junto.map((y) => codigoTurma(dados, y)).join(", ")}. Só funciona em dias diferentes.</p>}</li>; })}</ul></section>); })}
      <button type="button" className="botao botao-forte sticky bottom-4 mt-6 w-full disabled:border-linha disabled:bg-plano disabled:text-suave disabled:opacity-100" disabled={!mudadas.length} onClick={() => { mudar(mudadas.length === 1 ? "Sala de 1 turma definida." : `Salas de ${mudadas.length} turmas definidas.`, salasDasTurmas(dados, Object.fromEntries(mudadas.map((x) => [x.id, de(x.id) || null])))); fechar(); }}>{mudadas.length ? `Salvar ${mudadas.length === 1 ? "1 turma" : `${mudadas.length} turmas`}` : "Nada mudou"}</button>
    </Gaveta>
  );
}
