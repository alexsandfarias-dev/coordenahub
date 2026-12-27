import { useState } from "react";
import { useLoja } from "../loja";
import { horas, limiteDe, ocupaDia, semAcento, type Analise, type AulaCheia } from "../regras";
import { DIAS, TURNOS, type Casa } from "../tipos";
import { Barra } from "../ui/pecas";
import { tom } from "../ui/tom";

const POR_VEZ = 12, ORDENS = { nome: "Por nome", mais: "Mais horas primeiro", menos: "Menos horas primeiro" };
/** A semana inteira de cada professor, manhã e noite juntas. */
export function SemanaProfessores({ an, serve, filtra, abrirAula, abrirProfessor }: { an: Analise; serve: (cursoId: string) => boolean; /** Só os professores dos meus cursos. */ filtra: boolean; abrirAula: (id: string) => void; abrirProfessor: (id: string) => void }) {
  const { dados } = useLoja();
  const [busca, setBusca] = useState(""), [ordem, setOrdem] = useState<keyof typeof ORDENS>("nome"), [quantos, setQuantos] = useState(POR_VEZ);
  const lista = dados.professores.map((p) => ({ p, c: an.cargas.get(p.id)! })).filter(({ p, c }) => (!filtra || c.aulas.some((a) => serve(a.turma.cursoId))) && semAcento(p.nome).includes(semAcento(busca)))
    .sort((a, b) => (ordem === "nome" ? 0 : (b.c.horas - a.c.horas) * (ordem === "mais" ? 1 : -1)) || a.p.nome.localeCompare(b.p.nome));
  const sabado = lista.some(({ c }) => c.aulas.some((a) => a.aula.dia === 6 && ocupaDia(a))), dias = DIAS.filter((d) => d.n < 6 || sabado), colunas = "md:grid-cols-[72px_repeat(var(--dias),minmax(0,1fr))]", estilo = { "--dias": dias.length } as React.CSSProperties;
  const cartao = (a: AulaCheia) => <button key={a.aula.id} type="button" data-guia="aula" onClick={() => abrirAula(a.aula.id)} title={a.alertas.length ? a.alertas.join(" ") : `${a.disc.nome}, ${a.codigo}`} style={tom(a.disc.nome)} className={`w-full rounded-lg border px-2 py-1.5 text-left text-[14px] leading-tight hover:border-tinta ${a.alertas.length ? "border-erro bg-erro-claro" : "cor"}`}><span className="line-clamp-2 font-semibold">{a.disc.nome}</span><span className={a.alertas.length ? "text-erro" : "text-suave"}>{a.codigo}{a.alertas.length > 0 && <span className="sr-only">. Conflito: {a.alertas.join(" ")}</span>}</span></button>;
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-3"><input type="search" className="campo sm:w-72" aria-label="Buscar professor" placeholder="Buscar professor" value={busca} onChange={(e) => { setBusca(e.target.value); setQuantos(POR_VEZ); }} />
        <select className="campo w-auto" aria-label="Ordem" value={ordem} onChange={(e) => setOrdem(e.target.value as keyof typeof ORDENS)}>{Object.entries(ORDENS).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select></div>
      {!lista.length ? <p className="border-t border-linha py-8 text-suave">{busca ? "Nenhum professor com esse nome." : filtra ? "Nenhum professor tem aula nos meus cursos ainda." : "Cadastre os professores para ver a semana deles."}</p> : <div style={estilo}>
        <div aria-hidden className="sticky top-[var(--faixa,0px)] z-10 hidden gap-x-4 bg-fundo py-2 font-semibold text-suave md:grid md:grid-cols-[180px_minmax(0,1fr)]"><span /><div className={`grid gap-1.5 ${colunas}`}><span />{dias.map((d) => <span key={d.n} className="px-2">{d.curto}</span>)}</div></div>
        {lista.slice(0, quantos).map(({ p, c }) => { const ead = c.aulas.filter((a) => !ocupaDia(a)); return (
          <section key={p.id} aria-label={p.nome} className="grid gap-x-4 gap-y-3 border-t border-linha py-3 md:grid-cols-[180px_minmax(0,1fr)]">
            <div><h2><button type="button" className="min-h-8 text-left text-lg leading-tight font-bold hover:underline" onClick={() => abrirProfessor(p.id)}>{p.nome}</button></h2><p className={`mt-1 mb-1.5 ${c.alerta ? "text-erro" : "text-suave"}`}>{horas(c.horas)} de {limiteDe(p)}</p><div className="max-w-40"><Barra valor={c.horas} total={limiteDe(p)} alem={!!c.alerta} /></div>{c.alerta && <p className="mt-1.5 text-[15px] text-erro">{c.alerta}</p>}</div>
            {!c.aulas.length ? <p className="content-center text-suave">Sem aulas.</p> : <div className="grid content-start gap-1.5">
              {TURNOS.map((t) => { const doTurno = c.aulas.filter((a) => a.turma.turno === t.id && ocupaDia(a)); return (
                <div key={t.id} className={`grid gap-1.5 ${colunas} ${doTurno.length ? "" : "hidden md:grid"}`}><span className="content-center text-[15px] text-suave">{t.nome}</span>{dias.map((d) => {
                  const aqui = doTurno.filter((a) => a.aula.dia === d.n), nao = p.disponibilidade.length > 0 && !p.disponibilidade.includes(`${t.id}${d.n}` as Casa);
                  return <div key={d.n} className={`grid content-start gap-1 rounded-lg md:min-h-9 ${aqui.length ? "grid-cols-[44px_minmax(0,1fr)] md:grid-cols-1" : `hidden place-items-center md:grid ${nao ? "" : "bg-plano"}`}`}>{aqui.length ? <><span className="pt-1.5 font-semibold text-suave md:hidden">{d.curto}</span><div className="grid gap-1">{aqui.map(cartao)}</div></> : nao && <span className="self-center text-[14px] text-suave">não pode</span>}</div>; })}</div>); })}
              {ead.length > 0 && <SemDia aulas={ead} texto={(a) => a.codigo} abrir={abrirAula} />}</div>}
          </section>); })}
        {lista.length > quantos && <div className="flex flex-wrap items-center gap-4 border-t border-linha pt-5"><button type="button" className="botao" onClick={() => setQuantos(lista.length)}>Mostrar todos</button><p className="text-suave">{quantos} de {lista.length} professores.</p></div>}</div>}
    </>
  );
}

/** Aulas que não estão em um dia, em uma linha só. */
export function SemDia({ aulas, texto, abrir }: { aulas: AulaCheia[]; texto: (a: AulaCheia) => string; abrir: (id: string) => void }) {
  const ead = aulas.every((a) => a.disc.modalidade === "EAD");
  return <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1"><span className="text-[15px] text-suave md:w-[72px]">{ead ? "EAD" : "Sem dia"}</span>{aulas.map((a) => <button key={a.aula.id} type="button" data-guia="aula" onClick={() => abrir(a.aula.id)} className={`min-h-9 rounded-lg border px-2.5 py-1 text-left text-[15px] leading-snug hover:border-tinta ${a.prof ? "border-linha" : "border-dashed border-suave"}`}><span className="font-semibold">{a.disc.nome}</span> <span className="text-suave">{texto(a)}</span></button>)}</div>;
}
