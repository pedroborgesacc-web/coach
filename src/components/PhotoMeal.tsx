import { useEffect, useRef, useState } from 'react'
import type { Day } from '../data/plan'
import { capability, useCapability } from '../lib/claude'
import { nowMin } from '../lib/date'
import { plannedMeals, resizeImage } from '../lib/nutrition'
import { useStore, type FoodEntry } from '../store/store'
const NONE: string[] = []
const NONE_FOOD: FoodEntry[] = []

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any
type Draft = { name: string; t: string; kcal: string; p: string; c: string; f: string; replaces: string; items: string; note: string; conf: string }

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const errCopy: Record<string, string> = {
  not_granted: 'Não deste autorização ao Claude para analisar fotos nesta app.',
  sampling_disabled: 'O Claude não está disponível nesta conta.',
  rate_limited: 'Chegaste ao limite de utilização por agora. Tenta mais tarde ou regista à mão.',
  image_rejected: 'A foto não foi aceite. Tenta outra (JPEG ou PNG).',
  refused: 'O Claude não analisou esta foto. Tenta outra.',
  invalid_json: 'A resposta veio incompleta. Toca em «Analisar» outra vez.',
  session_expired: 'A sessão expirou: volta a entrar no Claude.',
}

/** Registar uma refeição: por foto (o Claude estima prato e macros) ou à mão */
export default function PhotoMeal({ date, day, mode, onClose }: { date: string; day: Day; mode: 'foto' | 'manual'; onClose: () => void }) {
  const addFood = useStore((s) => s.addFood)
  const checks = useStore((s) => s.checks[date]) ?? NONE
  const food = useStore((s) => s.food[date]) ?? NONE_FOOD
  const sample = useCapability('sample')
  const [canImages, setCanImages] = useState<boolean | null>(null)
  const [file, setFile] = useState<Blob | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [hint, setHint] = useState('')
  const [busy, setBusy] = useState(false)
  const [secs, setSecs] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(mode === 'manual' ? { name: '', t: hhmm(nowMin()), kcal: '', p: '', c: '', f: '', replaces: '', items: '', note: '', conf: '' } : null)
  const ctl = useRef<AbortController | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const meals = plannedMeals(day)
  const taken = new Set(food.map((e) => e.replaces).filter(Boolean))
  const options = meals.filter((m) => !taken.has(m.key))

  useEffect(() => {
    if (!sample) { if (sample === null) setCanImages(false); return }
    sample.limits().then((l: Any) => setCanImages(!!l?.images)).catch(() => setCanImages(false))
  }, [sample])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
  useEffect(() => {
    if (!busy) return
    const id = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [busy])

  const pick = (f: File | undefined) => {
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setDraft(null)
    setError(null)
  }

  /** refeição planeada mais próxima da hora atual, para sugerir */
  const nearest = () => {
    const now = nowMin()
    let best = ''
    let d = 1e9
    for (const m of options) {
      const [h, mm] = m.item.t.split(':').map(Number)
      const diff = Math.abs(h * 60 + mm - now)
      if (diff < d && !checks.includes(m.key)) { d = diff; best = m.key }
    }
    return d <= 120 ? best : ''
  }

  const analyse = async () => {
    if (!file || !sample) return
    setBusy(true); setSecs(0); setError(null)
    ctl.current = new AbortController()
    try {
      const img = await resizeImage(file, 1280)
      const list = meals.map((m) => `${m.key} | ${m.item.t} | ${m.item.title} | ${m.meal.desc}`).join('\n')
      const prompt = `És nutricionista e ajudas o Pedro (27 anos, 1,79 m, ~72 kg, recomposição corporal; alvo diário ${day.kcalTarget} kcal e 165–180 g de proteína).
Analisa a foto da refeição: identifica o prato, estima o peso de cada componente tal como está no prato (cozinhado) e os macros TOTAIS do que se vê.
${hint ? `O Pedro diz sobre esta refeição: "${hint}". Usa isto para acertar.\n` : ''}Refeições planeadas para hoje (chave | hora | refeição | descrição):
${list}
Se a foto corresponder a uma delas, põe a chave exata em "corresponde"; senão null.
Responde só com JSON, em português de Portugal, neste formato:
{"prato":"Frango grelhado com arroz e brócolos","itens":[{"nome":"frango grelhado","gramas":150},{"nome":"arroz branco","gramas":200}],"kcal":650,"proteina":45,"hidratos":70,"gordura":15,"confianca":"alta","corresponde":null,"nota":"Uma frase curta e útil (ex.: o que falta para bater a proteína)."}
"confianca" é "alta", "media" ou "baixa". Se a foto não mostrar comida, responde {"erro":"motivo curto"}.`
      const r: Any = await sample.json(prompt, { images: [img], signal: ctl.current.signal })
      if (!r || typeof r !== 'object' || r.erro) { setError(r?.erro ? `Não reconheci comida: ${r.erro}` : 'Não consegui ler a análise. Tenta outra vez.'); return }
      const num = (v: unknown) => (Number.isFinite(Number(v)) ? String(Math.round(Number(v))) : '')
      const items = Array.isArray(r.itens) ? r.itens.map((i: Any) => `${String(i?.nome ?? '')}${i?.gramas ? ` (${Math.round(Number(i.gramas))} g)` : ''}`).filter(Boolean).join(', ') : ''
      const match = meals.some((m) => m.key === r.corresponde) && !taken.has(r.corresponde) ? String(r.corresponde) : nearest()
      setDraft({ name: String(r.prato ?? 'Refeição'), t: hhmm(nowMin()), kcal: num(r.kcal), p: num(r.proteina), c: num(r.hidratos), f: num(r.gordura), replaces: match, items, note: String(r.nota ?? ''), conf: String(r.confianca ?? '') })
    } catch (e) {
      const code = (e as Any)?.code
      if (code !== 'cancelled') setError(errCopy[code] ?? 'Algo falhou na análise. Tenta outra vez.')
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    if (!draft) return
    const n = (v: string) => Math.max(0, Math.round(Number(v.replace(',', '.')) || 0))
    const entry: FoodEntry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      t: draft.t || hhmm(nowMin()),
      name: draft.name.trim() || 'Refeição',
      kcal: n(draft.kcal), p: n(draft.p), c: n(draft.c), f: n(draft.f),
      source: file ? 'foto' : 'manual',
      ...(draft.replaces ? { replaces: draft.replaces } : {}),
      ...(draft.items || draft.note ? { note: [draft.items, draft.note].filter(Boolean).join(' · ') } : {}),
    }
    setBusy(true)
    if (file) {
      // miniatura guardada na conta (se der); a refeição grava-se sempre
      try {
        const assets = await capability('assets')
        if (assets) {
          const thumb = await resizeImage(file, 360, 0.7)
          const up = await assets.upload(thumb)
          if (typeof up?.url === 'string') entry.img = up.url
        }
      } catch { /* sem miniatura */ }
    }
    addFood(date, entry)
    setBusy(false)
    onClose()
  }

  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setDraft((d) => (d ? { ...d, [k]: e.target.value } : d))

  return (
    <div className="card mt-3 space-y-3 border-2" style={{ borderColor: '#22c55e66' }}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">{mode === 'foto' ? 'Refeição por foto' : 'Registar refeição'}</h2>
        <button className="btn-ghost px-2.5 py-1" onClick={() => { ctl.current?.abort(); onClose() }}>Fechar</button>
      </div>

      {mode === 'foto' && (
        <>
          {canImages === false && <p className="text-sm muted">A análise de fotos só funciona dentro do Claude, com autorização para enviar imagens. Podes registar à mão.</p>}
          {canImages !== false && (
            <>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
              {preview ? (
                <img src={preview} alt="Foto da refeição" className="max-h-64 w-full rounded-xl object-cover" />
              ) : (
                <button className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-green-500/50 text-green-700 dark:text-green-400" onClick={() => fileRef.current?.click()}>
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="4" /></svg>
                  <span className="font-semibold">Tirar foto ou escolher da galeria</span>
                </button>
              )}
              {preview && !draft && (
                <>
                  <input className="input text-sm" placeholder="Opcional: o que é? (ex.: 200 g frango, arroz)" value={hint} onChange={(e) => setHint(e.target.value)} />
                  <div className="flex gap-2">
                    {busy ? (
                      <>
                        <div className="flex-1 rounded-xl bg-green-50 px-3 py-2 text-sm font-semibold text-green-800 dark:bg-green-950 dark:text-green-200">A analisar… {secs}s</div>
                        <button className="btn-ghost" onClick={() => ctl.current?.abort()}>Parar</button>
                      </>
                    ) : (
                      <>
                        <button className="btn-primary flex-1" onClick={analyse} disabled={!sample}>Analisar com o Claude</button>
                        <button className="btn-ghost" onClick={() => fileRef.current?.click()}>Outra foto</button>
                      </>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}

      {error && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">{error}</p>}

      {draft && (
        <div className="space-y-2">
          {draft.conf && <div className="text-xs muted">Estimativa do Claude · confiança {draft.conf}. Corrige o que souberes.</div>}
          <input id="food-name" className="input font-semibold" placeholder="Nome da refeição" value={draft.name} onChange={set('name')} />
          {draft.items && <p className="text-sm muted">{draft.items}</p>}
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            {([['kcal', 'kcal'], ['p', 'Proteína g'], ['c', 'Hidratos g'], ['f', 'Gordura g']] as [keyof Draft, string][]).map(([k, l]) => (
              <label key={k} className="block">
                <span className="muted">{l}</span>
                <input className="input mt-1 px-1 text-center tabular-nums" type="number" inputMode="numeric" value={draft[k]} onChange={set(k)} />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-[7.5rem_1fr] gap-2">
            <input className="input text-center" type="time" value={draft.t} onChange={set('t')} />
            <select className="input text-sm" value={draft.replaces} onChange={set('replaces')}>
              <option value="">Extra (fora do plano)</option>
              {options.map((m) => <option key={m.key} value={m.key}>{m.item.t} · {m.item.title}</option>)}
            </select>
          </div>
          {draft.note && <p className="rounded-xl bg-green-50 px-3 py-2 text-sm text-green-900 dark:bg-green-950 dark:text-green-100">{draft.note}</p>}
          <button className="btn-primary w-full" onClick={save} disabled={busy}>{busy ? 'A guardar…' : 'Guardar refeição'}</button>
        </div>
      )}
    </div>
  )
}
