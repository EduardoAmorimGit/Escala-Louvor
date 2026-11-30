const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

export function monthName(month: number) {
  return MONTHS[month - 1]
}

export function monthLabel(year: number, month: number) {
  return `${MONTHS[month - 1]} de ${year}`
}

/** "2027-01-03" -> "03/01" */
export function shortDate(iso: string) {
  const [, m, d] = iso.split('-')
  return `${d}/${m}`
}

/** "2027-01-03" -> "03/01/2027" */
export function fullDate(iso: string) {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

/** "18:00:00" -> "18:00" */
export function time(value: string) {
  return value.slice(0, 5)
}

export function dayNumber(iso: string) {
  return iso.split('-')[2]
}

export function monthShort(iso: string) {
  return MONTHS[Number(iso.split('-')[1]) - 1].slice(0, 3)
}

/** "Domingo, 03/01/2027 às 10:00" */
export function serviceTitle(s: { dayLabel: string; date: string; time: string }) {
  return `${s.dayLabel}, ${fullDate(s.date)} às ${time(s.time)}`
}

export function nextMonth(): { year: number; month: number } {
  const now = new Date()
  const d = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  return { year: d.getFullYear(), month: d.getMonth() + 1 }
}

export function shiftMonth(year: number, month: number, delta: number) {
  const d = new Date(year, month - 1 + delta, 1)
  return { year: d.getFullYear(), month: d.getMonth() + 1 }
}

export function isUrl(value: string) {
  return /^https?:\/\/[^\s]+\.[^\s]+/i.test(value.trim())
}

export function linkLabel(url: string) {
  if (/youtu\.?be/i.test(url)) return 'YouTube'
  if (/spotify/i.test(url)) return 'Spotify'
  if (/deezer/i.test(url)) return 'Deezer'
  if (/cifraclub/i.test(url)) return 'Cifra Club'
  return 'Abrir link'
}

/** 1 música, 2 músicas */
export function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`
}
