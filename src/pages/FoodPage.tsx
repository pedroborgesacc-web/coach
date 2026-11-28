import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { categories, type DayId } from '../data/plan'
import Bar from '../components/Bar'
import Check from '../components/Check'
import DayStrip from '../components/DayStrip'
import PhotoMeal from '../components/PhotoMeal'
import { DAY_IDS, dateForDay, dayIdOf, fmtDate, fmtTime, getDay, todayISO, weekStart } from '../lib/date'
import { useRefDate } from '../lib/hooks'
import { useUi } from '../store/ui'
import { dayTargets, dayTotals, plannedMeals, type Macros } from '../lib/nutrition'
import { kcalAdjust, useStore, type FoodEntry } from '../store/store'
import { PrepTabs, Shopping } from './PrepPage'

const GREEN = categories.comida.color
const NONE: string[] = []
const NONE_FOOD: FoodEntry[] = []
const r = Math.round

export default function FoodPage() {
  const { pathname } = useLocation()
  const section = pathname.startsWith('/comida/semana') ? 'semana' : pathname.startsWith('/comida/prep') ? 'prep' : pathname.startsWith('/comida/compras') ? 'compras' : 'dia'
  const tabs = [
    { id: 'dia', label: 'Dia', to: '/comida' },
    { id: 'semana', label: 'Semana', to: '/comida/semana' },
    { id: 'prep', label: 'Meal prep', to: '/comida/prep' },
    { id: 'compras', label: 'Compras', to: '/comida/compras' },
  ]
  return (
    <div>
      <h1 className="h1">Comida</h1>
      <div className="mt-3 grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        {tabs.map((t) => (
          <Link key={t.id} to={t.to} replace className={`rounded-lg py-2 text-center text-[13px] font-semibold ${section === t.id ? 'bg-white shadow-sm dark:bg-slate-950' : 'muted'}`}>{t.label}</Link>
        ))}
      </div>
      {section === 'dia' && <DayFood />}
      {section === 'semana' && <WeekFood />}
      {section === 'prep' && <PrepTabs />}
      {section === 'compras' && <Shopping />}
    </div>
  )
}

function MacroBars({ eaten, day, date }: { eaten: Macros; day: ReturnType<typeof getDay>; date: string }) {
  const adj = useStore((s) => kcalAdjust(s.adjustments, date))
  const t = dayTargets(day, adj)
  return (
    <div className="space-y-2.5">
      <Bar label="Calorias" value={eaten.kcal} target={t.kcal} unit="kcal" color="#16a34a" />
      <Bar label="Proteína" value={eaten.p} target={t.pMin} range={`${t.pMin}–${t.pMax}`} unit="g" color={GREEN} />
      <Bar label="Hidratos" value={eaten.c} target={t.c} range={`~${t.c}`} unit="g" color="#eab308" />
      <Bar label="Gordura" value={eaten.f} target={t.f} range={`~${t.f}`} unit="g" color="#f97316" />
    </div>
  )
}

const chips = (m: { kcal: number; p: number; c?: number; f?: number }) => (
  <div className="mt-1 flex flex-wrap gap-1.5">
    <span className="chip">≈ {r(m.kcal)} kcal</span>
    <span className="chip">P {r(m.p)} g</span>
    {m.c != null && <span className="chip">H {r(m.c)} g</span>}
    {m.f != null && <span className="chip">G {r(m.f)} g</span>}
  </div>
)

function EntryCard({ e, date }: { e: FoodEntry; date: string }) {
  const remove = useStore((s) => s.removeFood)
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="flex gap-3 rounded-xl bg-green-50/70 p-2.5 dark:bg-green-950/40">
      {e.img ? <img src={e.img} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" /> : <div className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-green-100 text-xs font-semibold text-green-800 dark:bg-green-900 dark:text-green-200">{e.source === 'foto' ? 'Foto' : 'Manual'}</div>}
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold leading-snug">{e.t} · {e.name}</div>
        {e.note && <div className="text-xs muted line-clamp-2">{e.note}</div>}
        {chips(e)}
      </div>
      {confirm ? (
        <div className="flex flex-col gap-1">
          <button className="rounded-lg bg-rose-600 px-2 py-1 text-xs font-semibold text-white" onClick={() => remove(date, e.id)}>Apagar</button>
          <button className="text-xs muted" onClick={() => setConfirm(false)}>Não</button>
        </div>
      ) : (
        <button className="self-start text-xs muted" onClick={() => setConfirm(true)} aria-label="Apagar registo">✕</button>
      )}
    </div>
  )
}

function DayFood() {
  const params = useParams()
  const today = todayISO()
  const ref = useRefDate()
  const off = useUi((x) => x.weekOffset)
  const id = (params.id as DayId) ?? (off === 0 ? dayIdOf(today) : 'seg')
  const date = dateForDay(id, ref)
  const day = getDay(id, date)
  const checks = useStore((s) => s.checks[date]) ?? NONE
  const food = useStore((s) => s.food[date]) ?? NONE_FOOD
  const toggle = useStore((s) => s.toggleCheck)
  const [open, setOpen] = useState<null | 'foto' | 'manual'>(null)
  const { eaten, planned } = dayTotals(day, checks, food)
  const meals = plannedMeals(day)
  const extras = food.filter((e) => !e.replaces)

  return (
    <div className="mt-3">
      <DayStrip active={id} base="/comida/dia" today={today} />
      <section className="card mt-3">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-bold">{date === today ? 'Hoje' : `${day.name}, ${fmtDate(date)}`}</h2>
          <span className="text-xs muted">Plano ≈ {r(planned.kcal)} kcal · P {r(planned.p)} · H {r(planned.c)} · G {r(planned.f)}</span>
        </div>
        <MacroBars eaten={eaten} day={day} date={date} />
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className="btn-primary py-3" onClick={() => setOpen('foto')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="4" /></svg>
            Foto da refeição
          </button>
          <button className="btn-ghost py-3" onClick={() => setOpen('manual')}>+ Registar à mão</button>
        </div>
      </section>

      {open && <PhotoMeal key={open + date} date={date} day={day} mode={open} onClose={() => setOpen(null)} />}

      <h3 className="mb-2 mt-5 font-bold">Refeições do plano</h3>
      <ul className="space-y-2">
        {meals.map(({ key, item, meal }) => {
          const entry = food.find((e) => e.replaces === key)
          const done = !!entry || checks.includes(key)
          return (
            <li key={key} className={`rounded-2xl border p-3 ${done && !entry ? 'opacity-60' : ''}`} style={{ borderColor: GREEN + '40', background: GREEN + '10' }}>
              <div className="flex gap-3">
                <div className="w-11 shrink-0 pt-0.5 text-right text-sm font-bold tabular-nums">{item.approx ? '~' : ''}{fmtTime(item.t)}</div>
                <div className="min-w-0 flex-1">
                  <div className={`text-[15px] font-semibold leading-snug ${done && !entry ? 'line-through' : ''}`}>{item.title}</div>
                  <div className={`text-sm text-slate-600 dark:text-slate-300 ${entry ? 'line-through opacity-60' : ''}`}>{meal.desc}</div>
                  {!entry && chips(meal)}
                </div>
                {!entry && <Check checked={done} onChange={() => toggle(date, key)} color={GREEN} label={item.title} />}
              </div>
              {entry && <div className="mt-2"><div className="mb-1 text-xs font-semibold text-green-700 dark:text-green-400">Comeste em vez disto:</div><EntryCard e={entry} date={date} /></div>}
            </li>
          )
        })}
      </ul>

      {extras.length > 0 && (
        <>
          <h3 className="mb-2 mt-5 font-bold">Fora do plano</h3>
          <div className="space-y-2">{extras.map((e) => <EntryCard key={e.id} e={e} date={date} />)}</div>
        </>
      )}
      <p className="mt-4 text-xs muted">Marca as refeições do plano que comeste. Se comeste outra coisa, regista-a por foto ou à mão e escolhe que refeição substitui. Os totais usam o que registaste. Valores do plano são estimativas com pesos em cru.</p>
    </div>
  )
}

function WeekFood() {
  const today = todayISO()
  const st = useStore()
  const ref = useRefDate()
  const rows = DAY_IDS.map((id) => {
    const date = dateForDay(id, ref)
    const day = getDay(id, date)
    const tt = dayTotals(day, st.checks[date], st.food[date])
    return { id, date, day, ...tt, target: dayTargets(day, kcalAdjust(st.adjustments, date)), past: date <= today }
  })
  const pastRows = rows.filter((x) => x.past && x.eaten.kcal > 0)
  const avg = (k: keyof Macros) => (pastRows.length ? pastRows.reduce((t, x) => t + x.eaten[k], 0) / pastRows.length : 0)
  const planAvg = (k: keyof Macros) => rows.reduce((t, x) => t + x.planned[k], 0) / 7

  return (
    <div className="mt-3 space-y-3">
      <section className="card">
        <DayStrip active={dayIdOf(ref)} base="/comida/dia" today={today} />
        <h2 className="mt-3 text-lg font-bold">{ref === today ? 'Esta semana' : `Semana de ${fmtDate(weekStart(ref))}`}</h2>
        <p className="text-sm muted">Plano de cada dia e o que já registaste (marcado ou por foto).</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-left text-xs muted">
                <th className="py-1 pr-2 font-medium">Dia</th>
                <th className="py-1 pr-2 text-right font-medium">kcal</th>
                <th className="py-1 pr-2 text-right font-medium">P</th>
                <th className="py-1 pr-2 text-right font-medium">H</th>
                <th className="py-1 pr-2 text-right font-medium">G</th>
                <th className="py-1 text-right font-medium">Comido</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.id} className={`border-t border-slate-100 dark:border-slate-800 ${x.date === today ? 'font-semibold' : ''}`}>
                  <td className="py-1.5 pr-2">{x.day.short} {x.date.slice(8)}</td>
                  <td className="py-1.5 pr-2 text-right">{r(x.planned.kcal)}</td>
                  <td className="py-1.5 pr-2 text-right">{r(x.planned.p)}</td>
                  <td className="py-1.5 pr-2 text-right">{r(x.planned.c)}</td>
                  <td className="py-1.5 pr-2 text-right">{r(x.planned.f)}</td>
                  <td className="py-1.5 text-right" style={{ color: x.eaten.p >= x.target.pMin ? '#16a34a' : undefined }}>{x.past && x.eaten.kcal ? `${r(x.eaten.kcal)} · ${r(x.eaten.p)} g` : '—'}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-slate-200 text-xs dark:border-slate-700">
                <td className="py-1.5 pr-2 muted">Média</td>
                <td className="py-1.5 pr-2 text-right">{r(planAvg('kcal'))}</td>
                <td className="py-1.5 pr-2 text-right">{r(planAvg('p'))}</td>
                <td className="py-1.5 pr-2 text-right">{r(planAvg('c'))}</td>
                <td className="py-1.5 pr-2 text-right">{r(planAvg('f'))}</td>
                <td className="py-1.5 text-right">{pastRows.length ? `${r(avg('kcal'))} · ${r(avg('p'))} g` : '—'}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs muted">Alvos: 2600 kcal (2400 ao sábado) · proteína 165–180 g · hidratos ~320 g · gordura ~70 g. P = proteína, H = hidratos, G = gordura.</p>
      </section>

      {rows.map((x) => (
        <details key={x.id} className="card" open={x.date === today}>
          <summary className="flex cursor-pointer items-center justify-between font-semibold">
            <span>{x.day.name} <span className="font-normal muted">· {x.day.type}</span></span>
            <span className="text-xs font-normal muted">{r(x.planned.kcal)} kcal · {r(x.planned.p)} g</span>
          </summary>
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {plannedMeals(x.day).map(({ key, item, meal }) => (
              <li key={key} className="flex gap-3 py-2 text-sm">
                <span className="w-11 shrink-0 text-right font-bold tabular-nums">{item.approx ? '~' : ''}{fmtTime(item.t)}</span>
                <span className="min-w-0 flex-1"><span className="font-medium">{item.title}</span><br /><span className="muted">{meal.desc}</span></span>
                <span className="shrink-0 text-right text-xs tabular-nums muted">{meal.p} g<br />{meal.kcal} kcal</span>
              </li>
            ))}
          </ul>
          <Link to={`/comida/dia/${x.id}`} className="mt-1 inline-block text-sm font-semibold" style={{ color: GREEN }}>Abrir o dia →</Link>
        </details>
      ))}
    </div>
  )
}
