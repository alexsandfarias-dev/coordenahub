import "@fontsource-variable/figtree";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./estilo.css";
import { iniciar } from "./loja";

const raiz = createRoot(document.getElementById("app")!);
iniciar().then(
  () => raiz.render(<StrictMode><App /></StrictMode>),
  () => raiz.render(<main className="mx-auto max-w-lg px-4 py-16"><h1 className="text-3xl font-bold">Não foi possível falar com o servidor</h1><p className="mt-2 mb-5">Confira a sua conexão. Se continuar, avise quem cuida do sistema.</p><button type="button" className="botao botao-forte" onClick={() => location.reload()}>Tentar de novo</button></main>),
);
