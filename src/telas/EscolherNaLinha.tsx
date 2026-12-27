import { mudarAula } from "../acoes";
import { mudar, useLoja } from "../loja";
import { candidatos, diaPara, limiteDe, type Analise, type AulaCheia, type Candidato } from "../regras";
import { DIAS, nomeDia } from "../tipos";

/** Escolhe o professor sem abrir a ficha. Só aparece quem cabe na carga e tem o dia livre; o dia entra junto. */
export function EscolherNaLinha({ a, an, abrir }: { a: AulaCheia; an: Analise; abrir: (id: string) => void }) {
  const { dados } = useLoja();
  const cabem = candidatos(dados, an, a).filter((c) => !c.excesso).map((c) => ({ c, dia: diaPara(a, c) })).filter((x) => x.dia !== undefined);
  const grupos: [string, (c: Candidato) => boolean][] = [["Já lecionam esta disciplina", (c) => c.leciona], ["Lecionam disciplina parecida", (c) => !c.leciona && !!c.parecida], ["Têm horário livre", (c) => !c.leciona && !c.parecida]];
  const escolher = (id: string) => {
    if (id === "ficha") return abrir(a.aula.id);
    const x = cabem.find((y) => y.c.prof.id === id);
    if (x) mudar(`${a.disc.nome}: ${x.c.prof.nome}${x.dia ? `, ${nomeDia(x.dia)}` : ""}.`, mudarAula(dados, a.aula.id, { professorId: id, dia: x.dia ?? null }));
  };
  return (
    <><select className="campo min-h-10 max-w-72 border-dashed border-suave font-medium print:hidden" aria-label={`Professor de ${a.disc.nome}, ${a.codigo}`} value="" onChange={(e) => escolher(e.target.value)}>
      <option value="">Escolher professor</option>
      {grupos.map(([nome, eh]) => { const l = cabem.filter((x) => eh(x.c)); return l.length > 0 && <optgroup key={nome} label={nome}>{l.map(({ c, dia }) => <option key={c.prof.id} value={c.prof.id}>{c.prof.nome} ({dia ? `${DIAS[dia - 1].curto}, ` : ""}{c.horas} de {limiteDe(c.prof)} h)</option>)}</optgroup>; })}
      <option value="ficha">Ver todos e escolher o dia</option></select><span className="hidden text-sm text-suave print:inline">Sem professor</span></>
  );
}
