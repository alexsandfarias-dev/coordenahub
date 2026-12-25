import { useEffect, useState } from "react";

const CHAVE = "coordenahub:tema";
const ler = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
const doSistema = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
};
/** Segue o sistema até a pessoa escolher. */
export function useTema(): [boolean, () => void] {
  const [escuro, setEscuro] = useState(() => (ler() ? ler() === "escuro" : doSistema()));
  useEffect(() => { document.documentElement.classList.toggle("escuro", escuro); }, [escuro]);
  useEffect(() => {
    const m = matchMedia("(prefers-color-scheme: dark)"), seguir = () => { if (!ler()) setEscuro(doSistema()); };
    m.addEventListener("change", seguir);
    const o = new MutationObserver(seguir);
    o.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    return () => { m.removeEventListener("change", seguir); o.disconnect(); };
  }, []);
  return [escuro, () => setEscuro((e) => { try { localStorage.setItem(CHAVE, e ? "claro" : "escuro"); } catch { /* sem armazenamento */ } return !e; })];
}
