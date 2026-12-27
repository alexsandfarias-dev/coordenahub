import { horas } from "../regras";
import { PROVISORIO, type ItemQuadro, type Quadro } from "../quadro";
import { DIAS } from "../tipos";

const L = 1080, M = 48, DIA = 118, FONTE = '"Figtree Variable", system-ui, sans-serif';
const COR = { M: { topo: "#ffcf40", letra: "#2d2100", fundo: "#fff4cf" }, N: { topo: "#24306b", letra: "#ffffff", fundo: "#e6e9f7" } };

/** Dias nas linhas e turnos nas colunas: legível no celular sem ampliar. */
export async function imagemDoQuadro(q: Quadro, provisorio: boolean): Promise<Blob> {
  await Promise.all([400, 600, 700, 800].map((p) => document.fonts.load(`${p} 30px ${FONTE}`))).catch(() => {});
  const tela = document.createElement("canvas"), c = tela.getContext("2d")!;
  const letra = (peso: number, tam: number) => { c.font = `${peso} ${tam}px ${FONTE}`; };
  const quebrar = (t: string, largura: number) => { const l: string[] = []; let a = ""; for (const p of t.split(" ")) { const n = a ? `${a} ${p}` : p; if (a && c.measureText(n).width > largura) { l.push(a); a = p; } else a = n; } return a ? [...l, a] : l; };
  /** Escreve uma aula e devolve a altura. Sem `y`, só mede. */
  const aula = (i: ItemQuadro, x: number, largura: number, y?: number) => {
    let h = 0;
    letra(700, 28); c.fillStyle = "#171a2b";
    for (const t of quebrar(i.disciplina, largura)) { if (y !== undefined) c.fillText(t, x, y + h + 27); h += 34; }
    letra(400, 25); c.fillStyle = "#4a4f66";
    for (const t of quebrar([i.turmas.join(" e "), i.sala, i.tipo].filter(Boolean).join(", "), largura)) { if (y !== undefined) c.fillText(t, x, y + h + 26); h += 32; }
    return h;
  };
  const n = Math.max(1, q.turnos.length), coluna = (L - 2 * M - DIA) / n, dentro = coluna - 44;
  const ultimo = q.turnos.some((t) => t.dias[5].length) ? 6 : 5;
  const linhas = q.turnos.length ? DIAS.slice(0, ultimo).map((_, d) => Math.max(76, ...q.turnos.map((t) => t.dias[d].reduce((s, i) => s + aula(i, 0, dentro) + 14, 0) + 26))) : [];
  const nome = (letra(800, 54), quebrar(q.nome, L - 2 * M)), topo = 178 + nome.length * 60;
  const alturaSem = q.semDia.length ? 72 + q.semDia.reduce((s, i) => s + aula(i, 0, L - 2 * M - 48) + 16, 0) + 14 : 0;
  const A = topo + 36 + (linhas.length ? 92 + linhas.reduce((a, b) => a + b + 8, 0) : 0) + (alturaSem ? alturaSem + 24 : 0) + 96 + (provisorio ? 40 : 0);
  tela.width = L; tela.height = A;
  const caixa = (x: number, y: number, w: number, h: number, cor: string, r = 14) => { c.fillStyle = cor; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  c.fillStyle = "#ffffff"; c.fillRect(0, 0, L, A);
  c.fillStyle = "#24306b"; c.fillRect(0, 0, L, topo);
  // A marca, no mesmo desenho do sistema.
  caixa(M, 44, 48, 48, "#3b4aa0", 12); for (const [x, y, cor] of [[10.5, 12, "#ffcf40"], [25.5, 12, "#fff"], [10.5, 25.5, "#fff"], [25.5, 25.5, "#ffcf40"]] as const) { c.fillStyle = cor; c.fillRect(M + x, 44 + y, 12, 10.5); }
  c.fillStyle = "#ffffff"; letra(800, 32); c.fillText("CoordenaHub", M + 64, 79);
  letra(800, 54); nome.forEach((t, i) => c.fillText(t, M, 160 + i * 60));
  letra(400, 30); c.fillStyle = "#d8dcf2"; c.fillText(`Quadro de horários, semestre ${q.semestre}`, M, 160 + nome.length * 60 - 8);
  let y = topo + 36;
  if (linhas.length) {
    q.turnos.forEach((t, k) => { const x = M + DIA + k * coluna; caixa(x + 4, y, coluna - 8, 84, COR[t.id].topo, 12); c.fillStyle = COR[t.id].letra; letra(700, 28); c.textAlign = "center"; c.fillText(t.nome, x + coluna / 2, y + 36); letra(400, 25); c.fillText(t.horario, x + coluna / 2, y + 69); c.textAlign = "left"; });
    y += 92;
    linhas.forEach((h, d) => {
      letra(700, 30); c.fillStyle = "#171a2b"; c.fillText(DIAS[d].curto, M, y + 46);
      q.turnos.forEach((t, k) => { const x = M + DIA + k * coluna, l = t.dias[d]; caixa(x + 4, y, coluna - 8, h, l.length ? COR[t.id].fundo : "#f4f5fa"); let yy = y + 18; for (const i of l) yy += aula(i, x + 22, dentro, yy) + 14; });
      y += h + 8;
    });
  }
  if (alturaSem) { y += 12; caixa(M, y, L - 2 * M, alturaSem, "#f0f1f6"); letra(700, 28); c.fillStyle = "#24306b"; c.fillText("Sem dia definido", M + 24, y + 48); let yy = y + 68; for (const i of q.semDia) yy += aula(i, M + 24, L - 2 * M - 48, yy) + 16; y += alturaSem + 12; }
  letra(700, 30); c.fillStyle = "#171a2b"; c.fillText(`Total: ${horas(q.horas)} por semana`, M, y + 50);
  if (provisorio) { letra(400, 26); c.fillStyle = "#5a5f77"; c.fillText(PROVISORIO, M, y + 90); }
  return new Promise((ok, falha) => tela.toBlob((b) => (b ? ok(b) : falha(new Error("imagem"))), "image/png"));
}
