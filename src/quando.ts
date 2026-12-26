/** "agora", "há 10 minutos", "há 3 horas", "ontem" ou a data. */
export function haQuanto(quando: string, agora = new Date()): string {
  const q = new Date(quando), min = Math.floor((agora.getTime() - q.getTime()) / 60000), h = Math.floor(min / 60);
  const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), dias = Math.round((dia(agora) - dia(q)) / 864e5);
  if (min < 1) return "agora";
  if (min < 60) return min === 1 ? "há 1 minuto" : `há ${min} minutos`;
  if (dias === 0) return h === 1 ? "há 1 hora" : `há ${h} horas`;
  if (dias === 1) return "ontem";
  return dias < 7 ? `há ${dias} dias` : `em ${q.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`;
}
