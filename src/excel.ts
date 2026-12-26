/** Lê os valores de um .xlsx no próprio navegador: um zip com um XML por aba. Fórmulas entram com o último valor calculado. */
async function descompactar(b: ArrayBuffer): Promise<(nome: string) => Promise<Document | null>> {
  const v = new DataView(b), nomes = new Map<string, { inicio: number; tam: number; modo: number }>(), dec = new TextDecoder();
  let fim = b.byteLength - 22;
  while (fim >= 0 && v.getUint32(fim, true) !== 0x06054b50) fim--;
  if (fim < 0) throw new Error("O arquivo não é uma planilha do Excel ou está protegido por senha.");
  let p = v.getUint32(fim + 16, true);
  for (let i = v.getUint16(fim + 10, true); i > 0; i--) {
    const n = v.getUint16(p + 28, true);
    nomes.set(dec.decode(new Uint8Array(b, p + 46, n)), { modo: v.getUint16(p + 10, true), tam: v.getUint32(p + 20, true), inicio: v.getUint32(p + 42, true) });
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return async (nome) => {
    const e = nomes.get(nome);
    if (!e) return null;
    const bruto = new Blob([new Uint8Array(b, e.inicio + 30 + v.getUint16(e.inicio + 26, true) + v.getUint16(e.inicio + 28, true), e.tam)]);
    const texto = await (e.modo ? new Response(bruto.stream().pipeThrough(new DecompressionStream("deflate-raw"))) : new Response(bruto)).text();
    return new DOMParser().parseFromString(texto, "application/xml");
  };
}
const todos = (d: Document | Element | null, nome: string) => (d ? [...d.getElementsByTagNameNS("*", nome)] : []);
const texto = (e: Element) => todos(e, "t").filter((t) => t.parentElement?.localName !== "rPh").map((t) => t.textContent ?? "").join("");
const coluna = (ref: string) => [...ref.replace(/\d+/g, "")].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1;

/** Uma tabela de textos por aba, na ordem do arquivo. */
export async function abasDoExcel(b: ArrayBuffer): Promise<string[][][]> {
  const abrir = await descompactar(b);
  const comuns = todos(await abrir("xl/sharedStrings.xml"), "si").map(texto);
  const caminhos = new Map(todos(await abrir("xl/_rels/workbook.xml.rels"), "Relationship").map((r) => [r.getAttribute("Id"), r.getAttribute("Target")!.replace(/^\/?(xl\/)?/, "xl/")]));
  const abas: string[][][] = [];
  for (const s of todos(await abrir("xl/workbook.xml"), "sheet")) {
    const linhas: string[][] = [];
    for (const l of todos(await abrir(caminhos.get([...s.attributes].find((a) => a.localName === "id")?.value ?? "") ?? ""), "row")) {
      const linha: string[] = [];
      for (const c of todos(l, "c")) {
        const tipo = c.getAttribute("t"), v = todos(c, "v")[0]?.textContent ?? "", i = c.hasAttribute("r") ? coluna(c.getAttribute("r")!) : linha.length;
        while (linha.length < i) linha.push("");
        linha[i] = tipo === "s" ? comuns[Number(v)] ?? "" : tipo === "inlineStr" ? texto(c) : tipo === "e" ? "" : v;
      }
      if (linha.some((x) => x.trim())) linhas.push(linha);
    }
    abas.push(linhas);
  }
  return abas;
}
