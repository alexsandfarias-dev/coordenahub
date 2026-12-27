/** Demonstrações do tutorial. Paradas, mostram o resultado; animadas, mostram como se chega a ele. Os tempos (surge, some) estão no estilo.css. */
import type { ReactNode } from "react";

const Cena = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 360 132" className="cena block w-full rounded-xl bg-plano" fontSize="14" fontWeight="500" fill="currentColor" aria-hidden>{children}</svg>;
const Caixa = ({ x, y, l, a, className = "fill-fundo stroke-linha", r = 8 }: { x: number; y: number; l: number; a: number; className?: string; r?: number }) => <rect x={x} y={y} width={l} height={a} rx={r} strokeWidth="1.5" className={className} />;
const Certo = ({ x, y, className = "stroke-na-principal" }: { x: number; y: number; className?: string }) => <path d={`M${x - 5} ${y}l3.5 4 6.5-8`} fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} />;
const Mao = ({ className }: { className: string }) => <g className={className}><path d="M0 0v17l4.5-4 3 7 3.2-1.4-3-6.8H14z" className="fill-tinta stroke-fundo" strokeWidth="1.5" strokeLinejoin="round" /></g>;

export const CenaEtapas = () => <Cena>
  <path d="M55 66h250" className="stroke-linha" strokeWidth="3" />
  {[0, 1, 2, 3].map((n) => { const x = 55 + n * 83.3; return <g key={n}>
    <circle cx={x} cy="66" r="21" className="fill-fundo stroke-linha" strokeWidth="2.5" />
    <g className={n ? `surge${n}` : ""}><circle cx={x} cy="66" r="22" className="fill-principal-claro" /></g>
    {n < 3 && <g className={`surge${n + 1}`}><circle cx={x} cy="66" r="22" className="fill-principal" /><Certo x={x} y={66} /></g>}
    <text x={x} y="71" textAnchor="middle" className={n < 3 ? `some${n + 1}` : "fill-na-principal-claro"}>{n + 1}</text></g>; })}
</Cena>;

export const CenaFormulario = () => <Cena>
  <Caixa x={18} y={12} l={150} a={108} r={14} /><text x="32" y="36">Em quais dias?</text>
  {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d, n) => { const x = 32 + (n % 3) * 42, y = 48 + Math.floor(n / 3) * 32, q = [1, 0, 2, 3, 0, 0][n]; return <g key={d}><Caixa x={x} y={y} l={38} a={26} r={7} />{q > 0 && <g className={`surge${q}`}><Caixa x={x} y={y} l={38} a={26} r={7} className="fill-principal stroke-principal" /></g>}<text x={x + 19} y={y + 18} textAnchor="middle" fontSize="13">{d}</text>{q > 0 && <text x={x + 19} y={y + 18} textAnchor="middle" fontSize="13" className={`surge${q} fill-na-principal`}>{d}</text>}</g>; })}
  <path d="M180 66h22m-7-7l7 7-7 7" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="surge4 stroke-suave" />
  <Caixa x={214} y={30} l={130} a={72} r={12} /><text x="228" y="56">Cadastro</text>
  <text x="228" y="83" fontWeight="400" fontSize="13" className="some4 fill-suave">Sem dias</text><g className="surge4"><circle cx="236" cy="79" r="9" className="fill-certo" /><Certo x={236} y={79} className="stroke-fundo" /><text x="252" y="84" fontSize="13">3 dias</text></g>
</Cena>;

const TONS = [265, 95, 160, 30, 320];
export const CenaMosaico = () => <Cena>
  {Array.from({ length: 48 }, (_, n) => { const c = n % 12, l = Math.floor(n / 12), x = 31 + c * 25, y = 18 + l * 25; return <g key={n}><rect x={x} y={y} width="20" height="20" rx="5" className="fill-linha" />{n !== 34 && n !== 47 && <rect x={x} y={y} width="20" height="20" rx="5" className={`surge${1 + Math.floor((c + l) / 4)}`} style={{ fill: `oklch(0.68 0.13 ${TONS[(n * 7 + l) % 5]})` }} />}</g>; })}
</Cena>;

export const CenaTroca = () => <Cena>
  <Caixa x={18} y={34} l={142} a={64} r={10} className="fill-fundo stroke-suave" /><text x="32" y="60">Banco de Dados</text>
  <text x="32" y="83" fontWeight="400" fontSize="13" className="some3 fill-suave">Sem professor</text><g className="surge3"><rect x="28" y="69" width="78" height="20" rx="6" className="fill-principal-claro" /><text x="36" y="84" fontSize="13" className="fill-na-principal-claro">Prof. Ana</text></g>
  <g className="surge2"><Caixa x={184} y={14} l={158} a={104} r={12} /><text x="198" y="37" fontWeight="400" fontSize="13" className="fill-suave">Sugestões</text><g className="surge3"><Caixa x={192} y={46} l={142} a={28} r={7} className="fill-principal-claro" /></g><text x="202" y="65">Prof. Ana</text><text x="202" y="65" className="surge3 fill-na-principal-claro">Prof. Ana</text><text x="202" y="99">Prof. Caio</text></g>
  <Mao className="mao-troca" />
</Cena>;

export const CenaArraste = () => <Cena>
  {["Segunda", "Terça", "Quarta"].map((d, n) => <g key={d}><text x={68 + n * 112} y="26" textAnchor="middle" fontSize="13" className="fill-suave">{d}</text><Caixa x={18 + n * 112} y={36} l={100} a={82} r={10} className="fill-fundo stroke-linha" /></g>)}
  <Caixa x={24} y={42} l={88} a={32} r={7} className="fill-plano stroke-linha" /><text x="68" y="63" textAnchor="middle" fontSize="13">Redes</text>
  <g className="leva"><Caixa x={248} y={80} l={88} a={32} r={7} className="fill-principal-claro stroke-principal" /><text x="292" y="101" textAnchor="middle" fontSize="13" className="fill-na-principal-claro">Cálculo</text>
    <g className="some3"><Caixa x={248} y={80} l={88} a={32} r={7} className="fill-erro-claro stroke-erro" /><text x="292" y="101" textAnchor="middle" fontSize="13" className="fill-erro">Cálculo</text></g><g transform="translate(318 100)"><Mao className="" /></g></g>
</Cena>;

export const CenaRelatorio = () => <Cena>
  <Caixa x={30} y={12} l={150} a={108} r={6} /><text x="42" y="32" fontSize="13">Mapa de turmas</text>
  {Array.from({ length: 20 }, (_, n) => { const c = n % 5, l = Math.floor(n / 5); return <rect key={n} x={42 + c * 26} y={42 + l * 18} width="22" height="14" rx="3" className={`surge${1 + (c + l) % 2}`} style={{ fill: `oklch(0.78 0.1 ${TONS[(n * 3 + l) % 5]})` }} />; })}
  {["Imprimir ou PDF", "Excel", "WhatsApp"].map((t, n) => <g key={t} className={`surge${n + 2}`}><path d={`M188 66c12 0 6 ${(n - 1) * 36} 18 ${(n - 1) * 36}`} fill="none" strokeWidth="2" className="stroke-suave" /><Caixa x={208} y={16 + n * 36} l={134} a={28} r={8} /><text x="220" y={35 + n * 36} fontSize="13">{t}</text></g>)}
</Cena>;

export const CenaBackup = () => <Cena>
  <path d="M70 84a22 22 0 0 1 3-44 30 30 0 0 1 57 6 19 19 0 0 1 0 38z" className="fill-fundo stroke-suave" strokeWidth="2" /><text x="101" y="69" textAnchor="middle" fontSize="13">Sistema</text>
  <rect x="226" y="34" width="96" height="58" rx="7" className="fill-fundo stroke-suave" strokeWidth="2" /><path d="M214 98h120" strokeWidth="5" strokeLinecap="round" className="stroke-suave" /><text x="274" y="120" textAnchor="middle" fontSize="13">Seu computador</text>
  <g className="copia"><path d="M262 44h16l9 9v29h-25z" className="fill-principal-claro stroke-na-principal-claro dark:stroke-principal" strokeWidth="1.5" strokeLinejoin="round" /></g><g className="surge4"><circle cx="291" cy="80" r="9" className="fill-certo" /><Certo x={291} y={80} className="stroke-fundo" /></g>
</Cena>;

export const CenaAjuda = () => <Cena>
  <Caixa x={24} y={14} l={312} a={36} r={9} className="fill-fundo stroke-suave" /><circle cx="43" cy="31" r="6" fill="none" strokeWidth="2" className="stroke-suave" /><path d="M47.5 35.5l5 5" strokeWidth="2" strokeLinecap="round" className="stroke-suave" />
  <text x="62" y="37"><tspan className="surge1">trocar </tspan><tspan className="surge2">professor</tspan></text>
  <g className="surge3"><Caixa x={24} y={60} l={312} a={58} r={9} /><text x="38" y="94">Trocar o professor</text><rect x="196" y="74" width="128" height="30" rx="8" className="fill-tinta" /><text x="260" y="94" textAnchor="middle" fontSize="13" className="fill-fundo">Mostrar na tela</text></g>
  <Mao className="mao-ajuda" />
</Cena>;

const BARRAS = [[40, 40, 38, 36, 20, 8, 0], [24, 24, 24, 23, 22, 22, 21], [34, 30, 26, 24, 22, 16, 12]];
export const CenaCenarios = () => <Cena>
  {BARRAS.map((l, n) => { const x = 18 + n * 112; return <g key={n}><Caixa x={x} y={16} l={100} a={100} r={10} />{n === 1 && <g className="surge3"><Caixa x={x} y={16} l={100} a={100} r={10} className="fill-fundo stroke-principal dark:stroke-principal" /></g>}
    <circle cx={x + 18} cy={34} r="7" fill="none" strokeWidth="2" className="stroke-suave" />{n === 1 && <circle cx={x + 18} cy={34} r="4" className="surge3 fill-principal dark:fill-principal-claro" />}<rect x={x + 32} y={30} width={[48, 54, 40][n]} height="8" rx="4" className="fill-linha" />
    <g className={n ? `surge${n}` : ""}>{l.map((h, k) => <rect key={k} x={x + 14 + k * 11} y={104 - h * 1.25} width="8" height={h * 1.25} rx="2" className="fill-principal dark:fill-principal-claro" />)}</g></g>; })}
</Cena>;

export const CenaConfirmar = () => <Cena>
  {["Prof. Ana", "Prof. Caio"].map((t, n) => { const y = 14 + n * 54; return <g key={t}><Caixa x={24} y={y} l={312} a={46} r={10} /><text x="38" y={y + 20} fontSize="13">{["Cloud Computing", "Métodos Ágeis"][n]}</text><text x="38" y={y + 37} fontSize="13" fontWeight="400" className="fill-suave">{t}, da mesma área</text>
    <g className={`some${n + 2}`}><rect x="230" y={y + 9} width="94" height="28" rx="8" className="fill-tinta" /><text x="277" y={y + 28} textAnchor="middle" fontSize="13" className="fill-fundo">Confirmar</text></g>
    <g className={`surge${n + 2}`}><circle cx="308" cy={y + 23} r="11" className="fill-certo" /><Certo x={308} y={y + 23} className="stroke-fundo" /></g></g>; })}
</Cena>;

export const CenaSemana = () => <Cena>
  <text x="18" y="30">Prof. Ana</text><rect x="106" y="21" width="150" height="9" rx="4.5" className="fill-linha" /><rect x="106" y="21" width="90" height="9" rx="4.5" className="surge4 fill-principal dark:fill-principal-claro" /><text x="342" y="31" textAnchor="end" fontSize="13" className="surge4">18 h de 30</text>
  {["Manhã", "Noite"].map((t, l) => <g key={t}><text x="18" y={68 + l * 40} fontSize="13" fontWeight="400" className="fill-suave">{t}</text>{[0, 1, 2, 3, 4].map((c) => { const q = [[1, 0, 2, 0, 0], [0, 2, 0, 3, 3]][l][c], x = 72 + c * 55, y = 46 + l * 40; return <g key={c}><rect x={x} y={y} width="50" height="34" rx="7" className="fill-linha" />{q > 0 && <rect x={x} y={y} width="50" height="34" rx="7" className={`surge${q}`} style={{ fill: `oklch(0.72 0.12 ${TONS[(c + l * 2) % 5]})` }} />}</g>; })}</g>)}
</Cena>;

export const CenaSimular = () => <Cena>
  <Caixa x={18} y={22} l={140} a={88} r={10} /><text x="88" y="44" textAnchor="middle" fontSize="13">Real</text>{[0, 1, 2, 3, 4, 5].map((n) => <rect key={n} x={32 + (n % 3) * 39} y={54 + Math.floor(n / 3) * 25} width="34" height="20" rx="5" className="fill-linha" />)}
  <path d="M168 66h22m-7-7l7 7-7 7" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="surge1 stroke-suave" />
  <g className="surge1"><Caixa x={202} y={22} l={140} a={88} r={10} className="fill-fundo stroke-principal" /><path d="M202 32a10 10 0 0 1 10-10h120a10 10 0 0 1 10 10v18H202z" className="fill-principal-claro" /><text x="272" y="42" textAnchor="middle" fontSize="13" className="fill-na-principal-claro">Simulação</text>{[0, 1, 2, 3, 4, 5].map((n) => <g key={n}><rect x={216 + (n % 3) * 39} y={56 + Math.floor(n / 3) * 25} width="34" height="20" rx="5" className="fill-linha" />{n !== 4 && <rect x={216 + (n % 3) * 39} y={56 + Math.floor(n / 3) * 25} width="34" height="20" rx="5" className={`surge${2 + (n % 3)}`} style={{ fill: `oklch(0.72 0.12 ${TONS[n % 5]})` }} />}</g>)}</g>
</Cena>;
