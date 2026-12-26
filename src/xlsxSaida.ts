/** Escreve um .xlsx simples, sem biblioteca: textos com estilo, larguras e folha pronta para imprimir. */
export type Estilo = "titulo" | "manha" | "noite" | "forte" | "corpo" | "falta" | "conflito";
export interface Celula { t: string; e: Estilo }
export interface Aba { nome: string; larguras: number[]; /** Linhas que ficam paradas ao rolar. */ fixas: number; /** Linha repetida em cada página impressa. */ repetir: number; linhas: Celula[][] }

const ORDEM: Estilo[] = ["titulo", "manha", "noite", "forte", "corpo", "falta", "conflito"];
// Caracteres de controle tornariam o arquivo inválido.
const x = (t: string) => t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const colunaDe = (n: number): string => (n > 25 ? colunaDe(Math.floor(n / 26) - 1) : "") + String.fromCharCode(65 + (n % 26));
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", PAC = "http://schemas.openxmlformats.org/package/2006";

const fonte = (cor: string, tam = 10, forte = false) => `<font>${forte ? "<b/>" : ""}<sz val="${tam}"/><color rgb="FF${cor}"/><name val="Arial"/></font>`;
const fundo = (cor: string) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${cor}"/></patternFill></fill>`;
const lado = (n: string) => `<${n} style="thin"><color rgb="FFC9CDDB"/></${n}>`;
const xf = (f: number, p: number, b: number, h: string, v: string) => `<xf numFmtId="0" fontId="${f}" fillId="${p}" borderId="${b}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${h}" vertical="${v}" wrapText="${b}"/></xf>`;
const ESTILOS = `${XML}<styleSheet xmlns="${NS}"><fonts count="6">${fonte("171A2B")}${fonte("171A2B", 14, true)}${fonte("2D2100", 10, true)}${fonte("FFFFFF", 10, true)}${fonte("171A2B", 10, true)}${fonte("9A1C15")}</fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fundo("FFCF40")}${fundo("24306B")}${fundo("F0F1F6")}${fundo("FDE8E6")}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${["left", "right", "top", "bottom"].map(lado).join("")}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${xf(1, 0, 0, "left", "center")}${xf(2, 2, 1, "center", "center")}${xf(3, 3, 1, "center", "center")}${xf(4, 0, 1, "center", "center")}${xf(0, 0, 1, "left", "top")}${xf(0, 4, 1, "left", "top")}${xf(5, 5, 1, "left", "top")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

/** Altura que comporta o texto quebrado: o Excel não calcula sozinho em arquivo gerado. */
const altura = (l: Celula[], larguras: number[]) => Math.min(409, Math.max(1, ...l.map((c, i) => c.t.split("\n").reduce((n, p) => n + Math.max(1, Math.ceil(p.length / (larguras[i] * 0.95))), 0))) * 13.5 + 6);
function folha(a: Aba): string {
  const ultima = colunaDe(a.larguras.length - 1);
  return `${XML}<worksheet xmlns="${NS}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="${a.fixas}" topLeftCell="A${a.fixas + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${a.larguras.map((l, i) => `<col min="${i + 1}" max="${i + 1}" width="${l}" customWidth="1"/>`).join("")}</cols><sheetData>${a.linhas.map((l, i) => `<row r="${i + 1}" ht="${l.length === 1 ? 26 : altura(l, a.larguras)}" customHeight="1">${l.map((c, j) => `<c r="${colunaDe(j)}${i + 1}" s="${ORDEM.indexOf(c.e) + 1}" t="inlineStr"><is><t xml:space="preserve">${x(c.t)}</t></is></c>`).join("")}</row>`).join("")}</sheetData><mergeCells count="1"><mergeCell ref="A1:${ultima}1"/></mergeCells><pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}
/** Nome de aba válido e único: até 31 letras, sem []:*?/\ */
function nomes(abas: Aba[]): string[] {
  const tem = new Set<string>();
  return abas.map((a) => { const base = a.nome.replace(/[[\]:*?/\\']/g, " ").trim().slice(0, 28) || "Aba"; let n = base; for (let i = 2; tem.has(n.toLowerCase()); i++) n = `${base} ${i}`; tem.add(n.toLowerCase()); return n; });
}

export function gerarXlsx(abas: Aba[]): Uint8Array<ArrayBuffer> {
  const n = nomes(abas), arq: [string, string][] = [
    ["[Content_Types].xml", `${XML}<Types xmlns="${PAC}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${abas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${XML}<Relationships xmlns="${PAC}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${XML}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${n.map((s, i) => `<sheet name="${x(s)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets><definedNames>${abas.map((a, i) => `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${x(n[i])}'!$${a.repetir}:$${a.repetir}</definedName>`).join("")}</definedNames></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${XML}<Relationships xmlns="${PAC}/relationships">${abas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${abas.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", ESTILOS], ...abas.map((a, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, folha(a)]),
  ];
  return compactar(arq);
}

const TABELA = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (const v of b) c = TABELA[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** Zip sem compressão: basta para o Excel e dispensa biblioteca. */
function compactar(arq: [string, string][]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder(), partes: Uint8Array[] = [], indice: Uint8Array[] = [];
  let pos = 0;
  const cabeca = (assina: number, campos: [2 | 4, number][], nome: Uint8Array) => { const b = new Uint8Array(4 + campos.reduce((s, [t]) => s + t, 0) + nome.length), v = new DataView(b.buffer); v.setUint32(0, assina, true); let p = 4; for (const [t, n] of campos) { if (t === 2) v.setUint16(p, n, true); else v.setUint32(p, n, true); p += t; } b.set(nome, p); return b; };
  for (const [nome, texto] of arq) {
    const nn = enc.encode(nome), c = enc.encode(texto), soma = crc(c), comum: [2 | 4, number][] = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, soma], [4, c.length], [4, c.length], [2, nn.length], [2, 0]];
    const local = cabeca(0x04034b50, comum, nn);
    indice.push(cabeca(0x02014b50, [[2, 20], ...comum, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]], nn));
    partes.push(local, c); pos += local.length + c.length;
  }
  const tam = indice.reduce((s, b) => s + b.length, 0), fim = cabeca(0x06054b50, [[2, 0], [2, 0], [2, arq.length], [2, arq.length], [4, tam], [4, pos], [2, 0]], new Uint8Array());
  const tudo = [...partes, ...indice, fim], sai = new Uint8Array(tudo.reduce((s, b) => s + b.length, 0));
  let p = 0; for (const b of tudo) { sai.set(b, p); p += b.length; }
  return sai;
}
