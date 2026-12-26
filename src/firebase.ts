/**
 * Projeto do Firebase. Estes valores são públicos por natureza: quem protege os dados é `firestore.rules`.
 * Nunca coloque aqui chave de conta de serviço. Com `null`, os dados ficam só no navegador.
 */
export const CONFIG: { apiKey: string; authDomain: string; projectId: string; appId: string } | null = {
  apiKey: "AIzaSyBDwKX_ZMr9xTVFZSHiGtQRauyL3azHido",
  authDomain: "coordenahub-695e3.firebaseapp.com",
  projectId: "coordenahub-695e3",
  appId: "1:314360886273:web:4d146491c78184e9a23c00",
};
/** Só contas deste domínio entram. O mesmo domínio está em `firestore.rules`. */
export const DOMINIO = "fametro.edu.br";
