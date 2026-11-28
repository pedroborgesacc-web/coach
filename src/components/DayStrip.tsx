import { Link } from 'react-router-dom'
import type { DayId } from '../data/plan'
import { DAY_IDS, addDays, dateForDay, fmtDate, getDay, parseISO, todayISO, weekStart } from '../lib/date'
import { useRefDate } from '../lib/hooks'
import { useUi } from '../store/ui'
import { IconChevron } from './Icons'

/** Faixa dos 7 dias, com setas para mudar de semana */
export default function DayStrip({ active, base, today = todayISO() }: { active: DayId; base: string; today?: string }) {
  const ref = useRefDate()
  const off = useUi((s) => s.weekOffset)
  const setOff = useUi((s) => s.setWeekOffset)
  const mon = weekStart(ref)
  const label = off === 0 ? 'Esta semana' : off === 1 ? 'Próxima semana' : off === -1 ? 'Semana passada' : `Semana de ${fmtDate(mon)}`
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <button className="grid h-8 w-8 place-items-center rounded-full muted active:bg-slate-200 dark:active:bg-slate-800" onClick={() => setOff(off - 1)} aria-label="Semana anterior"><IconChevron dir="left" width={18} height={18} /></button>
        <button className="font-semibold text-slate-600 dark:text-slate-300" onClick={() => setOff(0)}>
          {label} · {fmtDate(mon)} – {fmtDate(addDays(mon, 6))}{off !== 0 && <span className="ml-1 text-blue-600 dark:text-blue-400">(voltar)</span>}
        </button>
        <button className="grid h-8 w-8 place-items-center rounded-full muted active:bg-slate-200 dark:active:bg-slate-800" onClick={() => setOff(off + 1)} aria-label="Semana seguinte"><IconChevron width={18} height={18} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {DAY_IDS.map((id) => {
          const d = dateForDay(id, ref)
          const isToday = d === today
          const isActive = id === active
          return (
            <Link
              key={id}
              to={`${base}/${id}`}
              replace
              className={`flex flex-col items-center rounded-xl py-1.5 text-xs transition ${isActive ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-600 dark:text-slate-300'}`}
            >
              <span className="font-medium">{getDay(id, d).short}</span>
              <span className={`text-base font-bold leading-tight ${isToday && !isActive ? 'text-blue-600 dark:text-blue-400' : ''}`}>{parseISO(d).getDate()}</span>
              <span className={`mt-0.5 h-1 w-1 rounded-full ${isToday ? (isActive ? 'bg-current' : 'bg-blue-600 dark:bg-blue-400') : 'bg-transparent'}`} />
            </Link>
          )
        })}
      </div>
    </div>
  )
}
