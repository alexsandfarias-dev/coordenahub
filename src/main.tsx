import "@fontsource-variable/figtree";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./estilo.css";
import { codigoDaUrl } from "./formulario";
import { iniciar } from "./loja";
import { NUVEM } from "./servidor";
import { Entrada } from "./telas/Entrada";
import { Formulario } from "./telas/Formulario";
import { Legal, legalDaUrl } from "./telas/Legal";

const raiz = createRoot(document.getElementById("app")!);
const abrir = () => iniciar().then(
  () => raiz.render(<StrictMode><App /></StrictMode>),
  () => raiz.render(<main className="mx-auto max-w-lg px-4 py-16"><h1 className="text-3xl font-semibold">Não foi possível falar com o servidor</h1><p className="mt-2 mb-5">Confira a sua conexão. Se continuar, avise quem cuida do sistema.</p><button type="button" className="botao botao-forte" onClick={() => location.reload()}>Tentar de novo</button></main>),
);
const legal = legalDaUrl(location.hash), formulario = NUVEM && location.hash.startsWith("#responder=");
// Colar um link com o sistema já aberto só muda o fim do endereço: recarrega para trocar de página.
addEventListener("hashchange", () => { if (legal || legalDaUrl(location.hash) || (NUVEM && (formulario || location.hash.startsWith("#responder=")))) location.reload(); });
// Dentro da página de outro site, um clique poderia ser desviado: o sistema não abre.
if (NUVEM && window.top !== window.self) raiz.render(<main className="px-4 py-16 text-center"><a className="botao" href={location.href} target="_blank" rel="noopener noreferrer">Abrir o CoordenaHub</a></main>);
else if (legal) raiz.render(<StrictMode><Legal qual={legal} /></StrictMode>);
else if (formulario) raiz.render(<StrictMode><Formulario codigo={codigoDaUrl(location.hash)} /></StrictMode>); else if (NUVEM) raiz.render(<Entrada dentro={() => void abrir()} />); else void abrir();
