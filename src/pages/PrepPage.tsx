import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { categories, shopping, swaps, type DayId } from '../data/plan'
import Check from '../components/Check'
import { IconTimer } from '../components/Icons'
import { DAY_IDS, dateForDay, fmtDate, fmtTime, getDay, mealPrepFor, todayISO, weekStart } from '../lib/date'
import { beep, fmtClock, unlockAudio, useNow, useRefDate } from '../lib/hooks'
import { useUi } from '../store/ui'
import { IconChevron } from '../components/Icons'
import { useStore } from '../store/store'

const ORANGE = categories.prep.color
function WeekNav() {
  const off = useUi((x) => x.weekOffset)
  const setOff = useUi((x) => x.setWeekOffset)
  const mon = weekStart(useRefDate())
  return (
    <>
      <button className="grid h-8 w-8 place-items-center rounded-full muted" onClick={() => setOff(off - 1)} aria-label="Semana anterior"><IconChevron dir="left" width={18} height={18} /></button>
      <button className="font-semibold text-slate-600 dark:text-slate-300" onClick={() => setOff(0)}>{off === 0 ? 'Esta semana' : off === 1 ? 'Próxima semana' : 'Semana'} · {fmtDate(mon)}{off !== 0 && <span className="ml-1 text-blue-600 dark:text-blue-400">(voltar)</span>}</button>
      <button className="grid h-8 w-8 place-items-center rounded-full muted" onClick={() => setOff(off + 1)} aria-label="Semana seguinte"><IconChevron width={18} height={18} /></button>
    </>
  )
}

/** Separadores do meal prep da semana (dentro de Comida) */
export function PrepTabs() {
  const p = useParams()
  const today = todayISO()
  const ref = useRefDate()
  // dias com meal prep na semana que se está a ver (o horário pode mudar de semana para semana)
  const prepDays = DAY_IDS.filter((id) => mealPrepFor(id, dateForDay(id, ref)))
  const todayId = DAY_IDS.find((id) => dateForDay(id, ref) === today)
  const tab = (p.tab as DayId) ?? (todayId && prepDays.includes(todayId) ? todayId : prepDays[0])
  if (!tab) return <div className="mt-3"><div className="mb-2 flex items-center justify-between text-xs"><WeekNav /></div><p className="muted">Sem meal prep nesta semana.</p></div>
  return (
    <div className="mt-3">
      <div className="mb-2 flex items-center justify-between text-xs"><WeekNav /></div>
      <div className="grid gap-1 rounded-xl border border-slate-200 p-1 dark:border-slate-800" style={{ gridTemplateColumns: `repeat(${prepDays.length}, minmax(0, 1fr))` }}>
        {prepDays.map((id) => (
          <Link key={id} to={`/comida/prep/${id}`} replace className={`rounded-lg py-1.5 text-center text-sm font-semibold ${tab === id ? 'bg-orange-500 text-white' : 'muted'}`}>{getDay(id).name}</Link>
        ))}
      </div>
      <PrepSteps which={tab} date={dateForDay(tab, ref)} />
    </div>
  )
}

function PrepSteps({ which, date }: { which: DayId; date: string }) {
  const prep = mealPrepFor(which, date)
  const s = useStore()
  const now = useNow(1000)
  const checks = s.checks[date] ?? []
  const fired = useRef(new Set<string>())
  useEffect(() => {
    for (const [k, end] of Object.entries(s.prepTimers)) {
      if (k.startsWith(date) && end <= now && !fired.current.has(k + end)) {
        fired.current.add(k + end)
        beep(4)
      }
    }
  }, [now, s.prepTimers, date])
  if (!prep) return <p className="mt-4 muted">Sem meal prep neste dia.</p>

  return (
    <div className="mt-4 space-y-2">
      <div className="text-sm muted">{prep.title} · {fmtDate(date)} · {prep.window}</div>
      {prep.steps.map((st, i) => {
        const key = `${date}|mp${i}`
        const ck = `mealprep:${i}`
        const done = checks.includes(ck)
        const end = s.prepTimers[key]
        const left = end ? (end - now) / 1000 : null
        return (
          <div key={i} className={`card flex gap-3 p-3 ${done ? 'opacity-55' : ''}`} style={{ borderColor: ORANGE + '55' }}>
            <div className="w-11 shrink-0 pt-0.5 text-right text-sm font-bold tabular-nums">{fmtTime(st.t)}</div>
            <div className="min-w-0 flex-1">
              <div className={`text-[15px] leading-snug ${done ? 'line-through' : ''}`}>{st.text}</div>
              {st.min && (
                <div className="mt-2 flex items-center gap-2">
                  {left == null ? (
                    <button className="btn-ghost py-1.5" onClick={() => { unlockAudio(); s.startPrepTimer(key, st.min!) }}>
                      <IconTimer width={16} height={16} /> {st.min} min
                    </button>
                  ) : (
                    <>
                      <span className={`rounded-xl px-3 py-1.5 text-lg font-bold tabular-nums ${left <= 0 ? 'bg-green-600 text-white' : ''}`} style={left > 0 ? { background: ORANGE + '22', color: ORANGE } : {}}>
                        {left <= 0 ? 'Pronto!' : fmtClock(left)}
                      </span>
                      <button className="btn-ghost py-1.5" onClick={() => s.stopPrepTimer(key)}>{left <= 0 ? 'OK' : 'Parar'}</button>
                    </>
                  )}
                </div>
              )}
            </div>
            <Check checked={done} onChange={() => s.toggleCheck(date, ck)} color={ORANGE} label={st.text} />
          </div>
        )
      })}
      <p className="pt-2 text-xs muted">Os temporizadores contam com a app fechada, mas o alarme só toca com a app aberta. Para o forno, usa também o temporizador do forno ou do iPhone.</p>
    </div>
  )
}

export function Shopping() {
  const s = useStore()
  const week = weekStart(todayISO())
  const done = s.shopping[week] ?? []
  const sections = [...new Set(shopping.map((x) => x.sec))]
  const base = shopping.filter((x) => !x.extra)
  const total = base.reduce((t, x) => t + x.usd, 0)
  const inCart = shopping.filter((x) => done.includes(x.item)).reduce((t, x) => t + x.usd, 0)
  const doneBase = base.filter((x) => done.includes(x.item)).length
  return (
    <div className="mt-4 space-y-3">
      <div className="card sticky top-2 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Lista da semana</h2>
            <div className="text-xs muted">Semana de {fmtDate(week)} · reinicia à segunda</div>
          </div>
          <span className="chip">{doneBase}/{base.length}</span>
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <span>No carrinho: <b className="tabular-nums">~${inCart}</b></span>
          <span className="muted">Base da semana: ~${total}</span>
        </div>
      </div>
      {sections.map((sec) => (
        <div key={sec} className="card">
          <h3 className="mb-1 font-bold">{sec}</h3>
          {sec === 'Só se já acabou' && <p className="mb-1 text-xs muted">Duram mais de uma semana: vê em casa o que falta.</p>}
          <ul>
            {shopping.filter((x) => x.sec === sec).map(({ item, usd }) => {
              const c = done.includes(item)
              return (
                <li key={item} className="flex items-center gap-3 py-1.5" onClick={() => s.toggleShop(week, item)}>
                  <Check checked={c} onChange={() => s.toggleShop(week, item)} color={categories.comida.color} label={item} />
                  <span className={`flex-1 text-[15px] ${c ? 'line-through muted' : ''}`}>{item}</span>
                  <span className="text-xs tabular-nums muted">${usd}</span>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      {done.length > 0 && <button className="btn-ghost w-full" onClick={() => s.resetShop(week)}>Limpar marcações</button>}
      <div className="card text-sm">
        <h2 className="font-bold">Orgânico ou normal?</h2>
        <p className="mt-1 muted">Normal em quase tudo: carne, ovos, lacticínios, congelados, banana, tangerina e abacate. A diferença nutricional é mínima e o orgânico custa 1,5–2×. Se quiseres gastar em orgânico, só nos pimentos (estão na lista dos que levam mais pesticida); senão, lava-os bem.</p>
        <p className="mt-2 muted">Marca da loja (Publix, Great Value) poupa ~20%. Preços são estimativas.</p>
      </div>
      <div className="card text-sm">
        <h2 className="font-bold">Trocas permitidas</h2>
        <ul className="mt-1 list-disc pl-5 muted">{swaps.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="mt-2 text-xs muted">Pesos de arroz, aveia, carne e peixe são sempre em cru.</p>
      </div>
    </div>
  )
}
