import { useEffect, useState } from "react";
import type { Acesso, Papel } from "../banco";
import { DOMINIO } from "../firebase";
import { avisar, useLoja } from "../loja";
import { Pergunta } from "../ui/pecas";

const PAPEIS: { id: Papel; nome: string }[] = [{ id: "COORD", nome: "Coordenador" }, { id: "LEITURA", nome: "Somente leitura" }, { id: "ADMIN", nome: "Administrador" }];

/** Quem pode entrar. Só o administrador vê. */
export function Pessoas() {
  const { pessoa } = useLoja();
  const [lista, setLista] = useState<Acesso[] | null>(null);
  const [novo, setNovo] = useState<Acesso>({ email: "", nome: "", papel: "COORD" });
  const [sai, setSai] = useState<Acesso | null>(null);
  const [erro, setErro] = useState("");
  const via = import("../nuvem");
  const ler = async () => setLista(await (await via).acessos());
  useEffect(() => { ler().catch(() => setErro("Não foi possível ler a lista.")); }, []);
  const fazer = async (texto: string, f: (n: Awaited<typeof via>) => Promise<void>) => { setErro(""); try { await f(await via); avisar(texto); await ler(); } catch { setErro("Não foi possível salvar. Confira a conexão e tente de novo."); } };
  const incluir = () => {
    const usuario = novo.email.trim().toLowerCase().replace(new RegExp(`@${DOMINIO.replaceAll(".", "\\.")}$`), ""), nome = novo.nome.trim().slice(0, 80);
    if (!/^[a-z0-9._+-]+$/.test(usuario)) return setErro(`Escreva só a parte antes de @${DOMINIO}.`);
    if (!nome) return setErro("Informe o nome.");
    void fazer(`${nome} pode entrar.`, (n) => n.salvarAcesso({ email: `${usuario}@${DOMINIO}`, nome, papel: novo.papel })).then(() => setNovo({ email: "", nome: "", papel: "COORD" }));
  };
  const papeis = PAPEIS.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>);
  return (
    <section className="mb-8"><h3 className="text-lg font-bold">Pessoas com acesso</h3>
      <ul className="divide-y divide-linha">{lista?.map((a) => { const eu = a.email === pessoa?.login; return (
        <li key={a.email} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5"><span className="mr-auto min-w-0"><strong className="font-semibold">{a.nome}</strong><span className="block break-all text-suave">{a.email}</span></span>
          {eu ? <span className="text-suave">Você</span> : <><select className="campo w-auto" aria-label={`Acesso de ${a.nome}`} value={a.papel} onChange={(e) => void fazer("Acesso atualizado.", (n) => n.salvarAcesso({ ...a, papel: e.target.value as Papel }))}>{papeis}</select><button type="button" className="elo min-h-11 text-suave" aria-label={`Retirar acesso de ${a.nome}`} onClick={() => setSai(a)}>Retirar</button></>}</li>); })}</ul>
      {!lista && !erro && <p className="py-3 text-suave">Lendo…</p>}
      <form className="mt-4 rounded-xl bg-plano p-4" onSubmit={(e) => { e.preventDefault(); incluir(); }}>
        <label className="rotulo" htmlFor="ps-n">Nome</label><input id="ps-n" className="campo mb-3" autoComplete="off" maxLength={80} value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />
        <label className="rotulo" htmlFor="ps-e">E-mail institucional</label><div className="mb-3 flex items-center gap-2"><input id="ps-e" className="campo min-w-0" autoComplete="off" autoCapitalize="none" placeholder="nome.sobrenome" value={novo.email} onChange={(e) => setNovo({ ...novo, email: e.target.value })} /><span className="shrink-0 text-suave">@{DOMINIO}</span></div>
        <div className="flex gap-2"><select className="campo" aria-label="Tipo de acesso" value={novo.papel} onChange={(e) => setNovo({ ...novo, papel: e.target.value as Papel })}>{papeis}</select><button className="botao botao-forte">Dar acesso</button></div></form>
      {erro && <p role="alert" className="mt-3 text-erro">{erro}</p>}
      {sai && <Pergunta titulo={`Retirar o acesso de ${sai.nome}?`} texto="A pessoa deixa de ver e alterar a distribuição. O que ela já fez continua." acao="Retirar acesso" fechar={() => setSai(null)} confirmar={() => void fazer(`${sai.nome} não entra mais.`, (n) => n.retirarAcesso(sai.email))} />}
    </section>
  );
}
