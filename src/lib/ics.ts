import { measurements, overrides, profile, schedules, workouts, type CategoryId, type Day, type DayId } from '../data/plan'
import { addDays, dayIdOf, itemKey, toMin } from './date'

const VTZ = `BEGIN:VTIMEZONE
TZID:America/New_York
BEGIN:DAYLIGHT
TZOFFSETFROM:-0500
TZOFFSETTO:-0400
TZNAME:EDT
DTSTART:19700308T020000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU
END:DAYLIGHT
BEGIN:STANDARD
TZOFFSETFROM:-0400
TZOFFSETTO:-0500
TZNAME:EST
DTSTART:19701101T020000
RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU
END:STANDARD
END:VTIMEZONE`

const BYDAY: Record<string, string> = { seg: 'MO', ter: 'TU', qua: 'WE', qui: 'TH', sex: 'FR', sab: 'SA', dom: 'SU' }
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}00`

const EMOJI: Record<CategoryId, string> = { comida: '🍽️', treino: '🏋️', portugal: '🇵🇹', turno: '💼', prep: '🎒', sono: '🌙' }
/** Texto ICS: escapar vírgulas, pontos e vírgulas e quebras de linha */
const esc = (t: string) => t.replace(/\\/g, '\\\\').replace(/[,;]/g, (c) => '\\' + c).replace(/\n/g, '\\n')

/** Gera o ficheiro .ics com a rotina completa e os lembretes (fuso de Miami).
 *  Cada horário (antigo/novo) vira eventos semanais com início e fim; os dias
 *  especiais (overrides) entram como eventos únicos e são tirados da repetição. */
export function buildIcs(start = profile.startDate) {
  const ev: string[] = []
  /** Primeiro dia `dayId` a partir de `from` */
  const first = (dayId: string, from: string) => {
    let d = from
    while (dayIdOf(d) !== dayId) d = addDays(d, 1)
    return d
  }
  const compact = (d: string) => d.replace(/-/g, '')
  type Rep = { kind: 'weekly'; from: string; until?: string } | { kind: 'once'; date: string }
  const add = (o: { uid: string; dayId: DayId; min: number; dur: number; title: string; desc: string; alarm?: string; rep: Rep }) => {
    let date: string
    const rule: string[] = []
    if (o.rep.kind === 'once') date = o.rep.date
    else {
      date = first(o.dayId, o.rep.from)
      const until = o.rep.until
      if (until && date > until) return
      // UNTIL em UTC: 23:59:59 de Miami (inverno, UTC−5) = 04:59:59Z do dia seguinte
      rule.push(`RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[o.dayId]}${until ? `;UNTIL=${compact(addDays(until, 1))}T045959Z` : ''}`)
      const ex = Object.keys(overrides).filter((x) => dayIdOf(x) === o.dayId && x >= date && (!until || x <= until))
      if (ex.length) rule.push(`EXDATE;TZID=America/New_York:${ex.map((x) => `${compact(x)}T${hhmm(o.min)}`).join(',')}`)
    }
    ev.push([
      'BEGIN:VEVENT',
      `UID:coach-${o.uid}@coach-pedro`,
      'DTSTAMP:20261128T000000Z',
      `DTSTART;TZID=America/New_York:${compact(date)}T${hhmm(o.min)}`,
      `DURATION:PT${Math.max(5, o.dur)}M`,
      ...rule,
      `SUMMARY:${esc(o.title)}`,
      `DESCRIPTION:${esc(o.desc)}`,
      ...(o.alarm ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(o.alarm)}`, 'TRIGGER:PT0M', 'END:VALARM'] : []),
      'END:VEVENT',
    ].join('\r\n'))
  }

  const dayEvents = (d: Day, uidPrefix: string, rep: (evening: boolean) => Rep) => {
    const items = d.timeline
    const prepIdx = items.findIndex((i) => i.cat === 'prep' && i.title.startsWith('Preparar'))
    items.forEach((it, i) => {
      const s = toMin(it.t)
      const next = items.slice(i + 1).find((x) => toMin(x.t) > s)
      let dur = it.end ? toMin(it.end) - s : Math.min(30, (next ? toMin(next.t) : s + 15) - s)
      const isSleep = it.title.startsWith('Dormir')
      if (isSleep) dur = (toMin(d.sleep.wake) - toMin(d.sleep.bed) + 1440) % 1440
      const isHyg = it.title.startsWith('Higiene')
      const isPrep = i === prepIdx
      const desc: string[] = []
      if (it.meal) desc.push(it.meal.desc, `${it.meal.p ? it.meal.p + ' g proteína · ' : ''}≈ ${it.meal.kcal} kcal`)
      if (it.cat === 'treino' && !it.title.startsWith('Cardio') && !it.title.startsWith('Caminhada')) {
        const w = workouts[d.workout]
        desc.push(w.note ?? w.exercises.map((e) => `${e.name}: ${e.sets} × ${e.unit === 'amrap' ? 'até 2 antes da falha' : e.repMin === e.repMax ? e.repMax : `${e.repMin}–${e.repMax}`}${e.unit === 's' ? ' s' : ''}`).join('\n'))
        desc.push('Regista as séries na app.')
      }
      if (isPrep) desc.push(`${d.prepTitle}:`, ...d.prepTomorrow.map((x) => `• ${x}`))
      if (isSleep) desc.push(`${d.sleep.bed} → ${d.sleep.wake}`)
      add({
        uid: `${uidPrefix}-${d.id}-${itemKey(it.t, it.title).replace(/[^a-z0-9-]/g, '')}`,
        dayId: d.id, min: s, dur,
        title: `${EMOJI[it.cat]} ${it.approx ? '~' : ''}${it.title}`,
        desc: desc.join('\n'),
        alarm: isHyg ? 'Hora de ir para a cama' : isPrep ? it.title : undefined,
        rep: rep(prepIdx >= 0 && i >= prepIdx),
      })
    })
    const wake = toMin(items[0].t)
    if (measurements.weighDays.includes(d.id))
      add({ uid: `${uidPrefix}-${d.id}-pesar`, dayId: d.id, min: wake + 5, dur: 5, title: '⚖️ Pesar em jejum', desc: 'Depois da casa de banho, antes de comer. Regista na app.', alarm: 'Pesar em jejum', rep: rep(false) })
    if (d.id === measurements.waistDay)
      add({ uid: `${uidPrefix}-${d.id}-cintura`, dayId: d.id, min: wake + 8, dur: 5, title: '📏 Medir a cintura', desc: 'Ao nível do umbigo. Regista na app.', alarm: 'Medir a cintura', rep: rep(false) })
  }

  schedules.forEach((sc, n) => {
    const from = sc.from > start ? sc.from : start
    for (const d of sc.days)
      // no 1.º horário, a noite da véspera do início também entra (preparar o 1.º dia)
      dayEvents(d, `s${n}`, (evening) => ({ kind: 'weekly', from: n === 0 && evening ? addDays(from, -1) : from, until: sc.until }))
  })
  for (const [date, d] of Object.entries(overrides))
    if (date >= start) dayEvents(d, `o${compact(date)}`, () => ({ kind: 'once', date }))

  // RFC 5545: linhas com mais de 75 bytes são dobradas
  const fold = (line: string) => {
    const out: string[] = []
    let cur = ''
    for (const ch of line) {
      if (new TextEncoder().encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = '' }
      cur += ch
    }
    out.push(cur)
    return out.join('\r\n ')
  }
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Coach do Pedro//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Coach do Pedro', 'X-WR-TIMEZONE:America/New_York', VTZ.replace(/\n/g, '\r\n'), 'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D', ...ev, 'END:VCALENDAR'].join('\r\n')
  return body.split('\r\n').map(fold).join('\r\n') + '\r\n'
}
